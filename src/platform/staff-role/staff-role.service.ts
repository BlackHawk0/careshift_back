import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, SelectQueryBuilder } from 'typeorm';
import { StaffPermission } from '../staff-permissions/entities/staff-permission.entity';
import { Staff } from '../staff/entities/staff.entity';
import { ListRolesQueryDto } from './dto/list-roles.query.dto';
import { StaffRole } from './entities/staff-role.entity';
import { CreateStaffRoleDto } from './dto/create-staff-role.dto';

type Paging = { limit: number; offset: number; total: number };

@Injectable()
export class StaffRoleService {
  constructor(
    @InjectRepository(StaffRole)
    private readonly roleRepo: Repository<StaffRole>,
    @InjectRepository(StaffPermission)
    private readonly permRepo: Repository<StaffPermission>,
    @InjectRepository(Staff)
    private readonly staffRepo: Repository<Staff>,
  ) {}

  /**
   * Normalize pagination parameters with safe defaults.
   * Ensures limit is clamped between 1–100 and offset is >= 0.
   */
  private sanitizePaging(q?: { limit?: number; offset?: number }) {
    const limit = Math.min(Math.max(q?.limit ?? 20, 1), 100);
    const offset = Math.max(q?.offset ?? 0, 0);
    return { limit, offset };
  }

  /**
   * Parse the `expand` query param into booleans
   * (e.g. "permissions,members" → { perms: true, members: true }).
   */
  private parseExpand(expand?: string) {
    const set = new Set(
      (expand ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );
    return { perms: set.has('permissions'), members: set.has('members') };
  }

  /**
   * Create a base query builder for StaffRole with
   * ordering and automatic counts for relations.
   */
  private baseQB(): SelectQueryBuilder<StaffRole> {
    const qb = this.roleRepo
      .createQueryBuilder('r')
      .orderBy('r.createdAt', 'DESC');
    qb.loadRelationCountAndMap('r.permissionsCount', 'r.permissions');
    qb.loadRelationCountAndMap('r.membersCount', 'r.members');
    return qb;
  }

  /**
   * Apply expansions (permissions, members) to a query builder.
   */
  private applyExpansions(
    qb: SelectQueryBuilder<StaffRole>,
    expand: { perms: boolean; members: boolean },
  ) {
    if (expand.perms) qb.leftJoinAndSelect('r.permissions', 'perm');
    if (expand.members) qb.leftJoinAndSelect('r.members', 'm');
    return qb;
  }

  /**
   * Create a new staff role.
   * - Validates name/slug are present and unique.
   * - Automatically lowercases slug.
   */
  async create(dto: CreateStaffRoleDto | null | undefined): Promise<StaffRole> {
    if (!dto || !dto.name || !dto.slug) {
      throw new BadRequestException('name and slug are required');
    }
    const name = dto.name.trim();
    const slug = dto.slug.trim().toLowerCase();
    const description = dto.description?.trim() || undefined;
    const dupe = await this.roleRepo.findOne({ where: [{ name }, { slug }] });
    if (dupe)
      throw new ConflictException('Role with same name or slug already exists');
    const role = this.roleRepo.create({
      name,
      slug,
      description,
      isSystem: false,
    } as Partial<StaffRole>);
    return this.roleRepo.save(role);
  }

  /**
   * Find all staff roles with pagination and optional expansion.
   * Supports ?expand=permissions,members.
   */
  async findAll(
    q: ListRolesQueryDto,
  ): Promise<{ data: StaffRole[]; paging: Paging }> {
    const { limit, offset } = this.sanitizePaging(q);
    const expand = this.parseExpand(q.expand);
    let qb = this.baseQB();
    qb = this.applyExpansions(qb, expand);
    qb = qb.take(limit).skip(offset);
    const [data, total] = await qb.getManyAndCount();
    return { data, paging: { limit, offset, total } };
  }

  /**
   * Find a single staff role by slug.
   * Always expands permissions, members expansion is optional.
   */
  async findOne(slug: string, q?: ListRolesQueryDto): Promise<StaffRole> {
    const requested = this.parseExpand(q?.expand);
    const expand = { perms: true, members: requested.members };
    let qb = this.baseQB();
    qb = this.applyExpansions(qb, expand);
    qb = qb.where('r.slug = :slug', { slug });
    const role = await qb.getOne();
    if (!role) throw new NotFoundException('Role not found');
    return role;
  }

  /**
   * Update an existing staff role.
   * Validates slug and name uniqueness.
   */
  async update(
    slug: string,
    dto: Partial<Pick<StaffRole, 'name' | 'slug' | 'description'>>,
  ): Promise<StaffRole> {
    const role = await this.roleRepo.findOne({ where: { slug } });
    if (!role) throw new NotFoundException('Role not found');
    if (dto.slug && dto.slug !== role.slug) {
      const newSlug = dto.slug.trim().toLowerCase();
      const exists = await this.roleRepo.findOne({ where: { slug: newSlug } });
      if (exists) throw new ConflictException('Role slug already exists');
      role.slug = newSlug;
    }
    if (dto.name && dto.name !== role.name) {
      const newName = dto.name.trim();
      const exists = await this.roleRepo.findOne({ where: { name: newName } });
      if (exists) throw new ConflictException('Role name already exists');
      role.name = newName;
    }
    if ('description' in dto) {
      const desc = dto.description?.toString().trim();
      role.description = desc && desc.length > 0 ? desc : undefined;
    }
    return this.roleRepo.save(role);
  }

  /**
   * Delete a staff role by slug.
   * - Cannot delete system roles.
   * - Cannot delete roles with active members.
   */
  async remove(slug: string): Promise<{ ok: true }> {
    const role = await this.roleRepo.findOne({
      where: { slug },
      relations: { members: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    if (role.isSystem)
      throw new ConflictException('Cannot delete a system role');
    if ((role.members?.length ?? 0) > 0) {
      throw new ConflictException(
        'Cannot delete a role that still has members',
      );
    }
    await this.roleRepo.remove(role);
    return { ok: true };
  }

  /**
   * Add one or more permissions to a staff role.
   * - Ignores already attached permissions.
   * - Throws if any permission key is missing.
   */
  async addPermissions(slug: string, permKeys: string[]): Promise<StaffRole> {
    if (!Array.isArray(permKeys) || permKeys.length === 0) {
      throw new BadRequestException('permKeys cannot be empty');
    }
    const role = await this.roleRepo.findOne({
      where: { slug },
      relations: { permissions: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    const perms = await this.permRepo.find({ where: { key: In(permKeys) } });
    const foundKeys = new Set(perms.map((p) => p.key));
    const missing = permKeys.filter((k) => !foundKeys.has(k));
    if (missing.length)
      throw new NotFoundException(
        `Permissions not found: ${missing.join(', ')}`,
      );
    const existingIds = new Set((role.permissions ?? []).map((p) => p.id));
    const toAdd = perms.filter((p) => !existingIds.has(p.id));
    if (toAdd.length === 0) return role;
    role.permissions = [...(role.permissions ?? []), ...toAdd];
    return this.roleRepo.save(role);
  }

  /**
   * Remove a specific permission from a staff role.
   * Throws if the permission is not attached.
   */
  async removePermission(slug: string, permKey: string): Promise<StaffRole> {
    const role = await this.roleRepo.findOne({
      where: { slug },
      relations: { permissions: true },
    });
    if (!role) throw new NotFoundException('Role not found');
    const before = role.permissions?.length ?? 0;
    role.permissions = (role.permissions ?? []).filter(
      (p) => p.key !== permKey,
    );
    if ((role.permissions?.length ?? 0) === before) {
      throw new NotFoundException('Permission not attached to this role');
    }
    return this.roleRepo.save(role);
  }

  /**
   * Assign a role to a staff member by ID.
   * Safely checks for duplicates.
   */
  async assignToStaff(slug: string, staffId: string): Promise<Staff> {
    const [role, staff] = await Promise.all([
      this.roleRepo.findOne({ where: { slug } }),
      this.staffRepo.findOne({
        where: { id: staffId },
        relations: { roles: true },
      }),
    ]);
    if (!role) throw new NotFoundException('Role not found');
    if (!staff) throw new NotFoundException('Staff not found');
    const has = (staff.roles ?? []).some((r) => r.id === role.id);
    if (!has) {
      staff.roles = [...(staff.roles ?? []), role];
      await this.staffRepo.save(staff);
    }
    return staff;
  }

  /**
   * Remove a role from a staff member.
   * Throws if the role is not currently attached.
   */
  async removeFromStaff(slug: string, staffId: string): Promise<Staff> {
    const staff = await this.staffRepo.findOne({
      where: { id: staffId },
      relations: { roles: true },
    });
    if (!staff) throw new NotFoundException('Staff not found');
    const before = staff.roles?.length ?? 0;
    staff.roles = (staff.roles ?? []).filter((r) => r.slug !== slug);
    if ((staff.roles?.length ?? 0) === before) {
      throw new NotFoundException('Role not attached to this staff member');
    }
    await this.staffRepo.save(staff);
    return staff;
  }
}
