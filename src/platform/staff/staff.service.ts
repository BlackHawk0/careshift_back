import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository, SelectQueryBuilder, DataSource } from 'typeorm';
import * as argon2 from 'argon2';
import { StaffRole } from '../staff-role/entities/staff-role.entity';
import { AddRolesDto } from './dto/add-roles.dto';
import { CreateStaffDto } from './dto/create-staff.dto';
import { ListStaffQueryDto } from './dto/list-staff.query.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { Staff } from './entities/staff.entity';
import { isEmail } from 'class-validator';
import { UserProvisioner } from 'src/invitations/user-provisioner';

type Paging = { limit: number; offset: number; total: number };

const DEFAULT_ROLE_SLUG = 'staff';

@Injectable()
export class StaffService implements UserProvisioner {
  constructor(
    @InjectRepository(Staff) private readonly staffRepo: Repository<Staff>,
    @InjectRepository(StaffRole)
    private readonly roleRepo: Repository<StaffRole>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Normalize paging parameters with safe defaults.
   */
  private sanitizePaging(q?: { limit?: number; offset?: number }) {
    const limit = Math.min(Math.max(q?.limit ?? 20, 1), 100);
    const offset = Math.max(q?.offset ?? 0, 0);
    return { limit, offset };
  }

  /**
   * Parse expand CSV into booleans.
   * Supported values: "roles", "permissions", or "roles,permissions".
   */
  private parseExpand(expand?: string) {
    const set = new Set(
      (expand ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    );
    return { roles: set.has('roles'), permissions: set.has('permissions') };
  }

  /**
   * Base query for staff with relation counts.
   * Always maps rolesCount so lists and details are consistent.
   */
  private baseQB(): SelectQueryBuilder<Staff> {
    return this.staffRepo
      .createQueryBuilder('s')
      .orderBy('s.createdAt', 'DESC')
      .loadRelationCountAndMap('s.rolesCount', 's.roles');
  }

  /**
   * Apply expansions for roles and permissions.
   * If permissions are requested, roles are joined automatically.
   */
  private applyExpansions(
    qb: SelectQueryBuilder<Staff>,
    expand: { roles: boolean; permissions: boolean },
  ) {
    if (expand.roles || expand.permissions) {
      qb.leftJoinAndSelect('s.roles', 'r');
    }
    if (expand.permissions) {
      qb.leftJoinAndSelect('r.permissions', 'rp');
    }
    return qb;
  }

  /**
   * Check if a staff account exists by email.
   */
  async existsByEmail(email: string): Promise<boolean> {
    const existing = await this.staffRepo.findOne({
      where: { email: email.trim() },
      select: { id: true },
    });
    return !!existing;
  }

  /**
   * Create a staff user (with default or provided roles).
   */
  async create(dto: CreateStaffDto): Promise<Staff> {
    if (!dto?.firstName || !dto?.lastName || !dto?.email || !dto?.password) {
      throw new BadRequestException(
        'firstName, lastName, email, password are required',
      );
    }
    if (dto.email && !isEmail(dto.email.trim())) {
      throw new BadRequestException('Invalid email format');
    }

    const existing = await this.staffRepo.findOne({
      where: { email: dto.email.trim() },
    });
    if (existing) throw new ConflictException('Email already in use');

    return this.dataSource.transaction(async (em) => {
      const passwordHash = await argon2.hash(dto.password);

      const requestedSlugs = (
        dto.roleSlugs?.length ? dto.roleSlugs : [DEFAULT_ROLE_SLUG]
      ).map((s) => s.trim().toLowerCase());

      const roles = await em.find(StaffRole, {
        where: { slug: In(requestedSlugs) },
      });
      const foundSlugs = new Set(roles.map((r) => r.slug));
      const missing = requestedSlugs.filter((s) => !foundSlugs.has(s));
      if (missing.length) {
        throw new NotFoundException(`Role(s) not found: ${missing.join(', ')}`);
      }

      const staff = em.create(Staff, {
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        email: dto.email.trim(),
        passwordHash,
        isActive: true,
        roles,
      });

      return em.save(staff);
    });
  }

  /**
   * Create user from an accepted invitation.
   * Used by InvitationsService via USER_PROVISIONER.
   */
  async createUserFromInvite(input: {
    email: string;
    password: string;
    roleSlug?: string | null;
    inviteId: string;
    firstName?: string;
    lastName?: string;
  }): Promise<{ id: string }> {
    const firstName = (input.firstName ?? 'New').trim();
    const lastName = (input.lastName ?? 'User').trim();

    const staff = await this.create({
      firstName,
      lastName,
      email: input.email,
      password: input.password,
      roleSlugs: input.roleSlug ? [input.roleSlug] : undefined,
    });

    return { id: staff.id };
  }

  /**
   * List staff with pagination, optional search and expansions.
   * Always returns rolesCount; expand roles and/or permissions via query.
   */
  async findAll(
    q: ListStaffQueryDto,
  ): Promise<{ data: Staff[]; paging: Paging }> {
    const { limit, offset } = this.sanitizePaging(q);
    const expand = this.parseExpand(q.expand);

    let qb = this.baseQB();

    if (q.search && q.search.trim()) {
      const search = `%${q.search.trim()}%`;
      qb.andWhere(
        '(s.firstName ILIKE :search OR s.lastName ILIKE :search OR s.email ILIKE :search)',
        {
          search,
        },
      );
    }

    if (typeof q.isActive !== 'undefined') {
      qb.andWhere('s.isActive = :isActive', {
        isActive: q.isActive === 'true',
      });
    }

    qb = this.applyExpansions(qb, expand).take(limit).skip(offset);

    const [data, total] = await qb.getManyAndCount();
    return { data, paging: { limit, offset, total } };
  }

  /**
   * Get a single staff member by ID.
   * Always returns rolesCount; use expand to include roles/permissions.
   */
  async findOne(id: string, q?: ListStaffQueryDto): Promise<Staff> {
    const expand = this.parseExpand(q?.expand);

    let qb = this.baseQB();
    qb.andWhere('s.id = :id', { id });
    qb = this.applyExpansions(qb, expand);

    const staff = await qb.getOne();
    if (!staff) throw new NotFoundException('Staff not found');
    return staff;
  }

  /**
   * Update staff profile and status.
   */
  async update(id: string, dto: UpdateStaffDto): Promise<Staff> {
    const staff = await this.staffRepo.findOne({
      where: { id },
      relations: { roles: true },
    });
    if (!staff) throw new NotFoundException('Staff not found');

    if (dto.email && dto.email !== staff.email) {
      const dupe = await this.staffRepo.findOne({
        where: { email: dto.email.trim() },
      });
      if (dupe) throw new ConflictException('Email already in use');
      staff.email = dto.email.trim();
    }

    if (dto.firstName) staff.firstName = dto.firstName.trim();
    if (dto.lastName) staff.lastName = dto.lastName.trim();

    if (typeof dto.password === 'string' && dto.password.length > 0) {
      staff.passwordHash = await argon2.hash(dto.password);
    }

    if (typeof dto.isActive === 'boolean') {
      staff.isActive = dto.isActive;
    }

    return this.staffRepo.save(staff);
  }

  /**
   * Soft deactivate a staff account.
   */
  async deactivate(id: string): Promise<{ ok: true }> {
    const result = await this.staffRepo.update(id, { isActive: false });
    if (result.affected === 0) throw new NotFoundException('Staff not found');
    return { ok: true };
  }

  /**
   * Add one or more roles to a staff member.
   */
  async addRoles(id: string, dto: AddRolesDto): Promise<Staff> {
    const staff = await this.staffRepo.findOne({
      where: { id },
      relations: { roles: true },
    });
    if (!staff) throw new NotFoundException('Staff not found');

    const slugs = dto.roleSlugs.map((s) => s.trim().toLowerCase());
    const roles = await this.roleRepo.find({ where: { slug: In(slugs) } });

    const found = new Set(roles.map((r) => r.slug));
    const missing = slugs.filter((s) => !found.has(s));
    if (missing.length) {
      throw new NotFoundException(`Role(s) not found: ${missing.join(', ')}`);
    }

    const existingIds = new Set((staff.roles ?? []).map((r) => r.id));
    const toAdd = roles.filter((r) => !existingIds.has(r.id));
    if (toAdd.length === 0) return staff;

    staff.roles = [...(staff.roles ?? []), ...toAdd];
    return this.staffRepo.save(staff);
  }

  /**
   * Remove a role from a staff member.
   */
  async removeRole(id: string, roleSlug: string): Promise<Staff> {
    const staff = await this.staffRepo.findOne({
      where: { id },
      relations: { roles: true },
    });
    if (!staff) throw new NotFoundException('Staff not found');

    const before = staff.roles?.length ?? 0;
    staff.roles = (staff.roles ?? []).filter((r) => r.slug !== roleSlug);
    if ((staff.roles?.length ?? 0) === before) {
      throw new NotFoundException('Role not attached to this staff member');
    }
    return this.staffRepo.save(staff);
  }

  /**
   * Find a staff member by email (with roles).
   */
  async findByEmail(email: string): Promise<Staff | null> {
    return this.staffRepo.findOne({
      where: { email: email.trim() },
      relations: { roles: true },
    });
  }

  /**
   * Count active staff.
   */
  async countActiveStaff(): Promise<number> {
    return this.staffRepo.count({ where: { isActive: true } });
  }

  /**
   * Check existence by ID.
   */
  async exists(id: string): Promise<boolean> {
    return this.staffRepo.exist({ where: { id } });
  }
}
