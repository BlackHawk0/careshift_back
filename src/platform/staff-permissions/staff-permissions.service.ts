import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateStaffPermissionDto } from './dto/create-staff-permission.dto';
import { StaffPermission } from './entities/staff-permission.entity';
import { Repository, In } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { StaffRole } from '../staff-role/entities/staff-role.entity';

@Injectable()
export class StaffPermissionsService {
  private readonly logger = new Logger(StaffPermissionsService.name);

  constructor(
    @InjectRepository(StaffPermission)
    private readonly permRepo: Repository<StaffPermission>,
    @InjectRepository(StaffRole)
    private readonly roleRepo: Repository<StaffRole>,
  ) {}

  private normKey = (k: string) => k.trim().toLowerCase();
  private normCat = (c: string) => c.trim().toLowerCase();

  /**
   * Create one or many staff permissions
   */
  async create(
    input: CreateStaffPermissionDto | CreateStaffPermissionDto[],
  ): Promise<
    | StaffPermission
    | { created: number; skipped: string[]; data: StaffPermission[] }
  > {
    try {
      if (Array.isArray(input)) {
        if (input.length === 0) {
          throw new BadRequestException(
            'Request body must be a non-empty array',
          );
        }

        const sanitized = input.map((it) => this.validateCreateDto(it));

        const uniqueMap = new Map<string, CreateStaffPermissionDto>();
        for (const it of sanitized) {
          if (!uniqueMap.has(it.key)) uniqueMap.set(it.key, it);
        }
        const uniqueItems = Array.from(uniqueMap.values());

        const keys = uniqueItems.map((i) => i.key);
        const existing = await this.permRepo.find({
          where: { key: In(keys) },
          select: ['key'],
        });
        const existingKeys = new Set(existing.map((e) => e.key));

        const toCreate = uniqueItems.filter((i) => !existingKeys.has(i.key));
        const skipped = uniqueItems
          .filter((i) => existingKeys.has(i.key))
          .map((i) => i.key);

        if (toCreate.length === 0) {
          return { created: 0, skipped, data: [] };
        }

        const entities = toCreate.map((i) =>
          this.permRepo.create({
            ...i,
            ...(i.isSystem !== undefined ? { isSystem: i.isSystem } : {}),
          }),
        );

        const saved = await this.permRepo.save(entities);
        saved.forEach((s) => this.logger.log(`Permission created: ${s.key}`));

        return { created: saved.length, skipped, data: saved };
      }

      // single case
      const dto = this.validateCreateDto(input);
      const existing = await this.permRepo.findOne({ where: { key: dto.key } });
      if (existing) {
        throw new ConflictException(
          `Permission with key "${dto.key}" already exists`,
        );
      }

      const entity = this.permRepo.create({
        ...dto,
        ...(dto.isSystem !== undefined ? { isSystem: dto.isSystem } : {}),
      });

      const saved = await this.permRepo.save(entity);
      this.logger.log(`Permission created: ${saved.key}`);
      return saved;
    } catch (error: unknown) {
      this.handleAndRethrow(error, 'create permission(s)');
    }
  }

  /**
   * Bulk create staff permissions
   */
  async createMany(items: CreateStaffPermissionDto[]): Promise<{
    created: number;
    skipped: string[];
    data: StaffPermission[];
  }> {
    try {
      if (!Array.isArray(items) || items.length === 0) {
        throw new BadRequestException('Request body must be a non-empty array');
      }

      // Validate + sanitize each item
      const sanitized = items.map((it) => this.validateCreateDto(it));

      // De-dupe within payload by key (first wins)
      const uniqueMap = new Map<string, CreateStaffPermissionDto>();
      for (const it of sanitized) {
        if (!uniqueMap.has(it.key)) uniqueMap.set(it.key, it);
      }
      const uniqueItems = Array.from(uniqueMap.values());

      // Skip keys that already exist in DB
      const keys = uniqueItems.map((i) => i.key);
      const existing = await this.permRepo.find({
        where: { key: In(keys) },
        select: ['key'],
      });
      const existingKeys = new Set(existing.map((e) => e.key));

      const toCreate = uniqueItems.filter((i) => !existingKeys.has(i.key));
      const skipped = uniqueItems
        .filter((i) => existingKeys.has(i.key))
        .map((i) => i.key);

      if (toCreate.length === 0) {
        return { created: 0, skipped, data: [] };
      }

      const entities = toCreate.map((i) =>
        this.permRepo.create({
          ...i,
          ...(i.isSystem !== undefined ? { isSystem: i.isSystem } : {}),
        }),
      );

      const saved = await this.permRepo.save(entities);
      saved.forEach((s) => this.logger.log(`Permission created: ${s.key}`));

      return { created: saved.length, skipped, data: saved };
    } catch (error: unknown) {
      this.handleAndRethrow(error, 'bulk create permissions');
    }
  }

  /**
   * Find all staff permissions with filtering, search, and pagination
   */
  async findAll(query: {
    search?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }): Promise<{
    data: StaffPermission[];
    paging: { limit: number; offset: number; total: number };
  }> {
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 100); // Clamp between 1-100
    const offset = Math.max(query.offset ?? 0, 0);

    const queryBuilder = this.permRepo
      .createQueryBuilder('permission')
      .orderBy('permission.createdAt', 'DESC')
      .take(limit)
      .skip(offset);

    // Filter by category (case-insensitive exact match)
    if (query.category?.trim()) {
      const category = this.normCat(query.category);
      queryBuilder.andWhere('LOWER(permission.category) = :category', {
        category,
      });
    }

    // Full-text search across multiple fields with token matching
    if (query.search?.trim()) {
      const searchTokens = query.search
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .map((token) => token.replace(/[%_]/g, '\\$&')); // Escape SQL wildcards

      searchTokens.forEach((token, index) => {
        queryBuilder.andWhere(
          `(LOWER(permission.key) LIKE :token${index} 
          OR LOWER(permission.displayName) LIKE :token${index} 
          OR LOWER(permission.description) LIKE :token${index})`,
          { [`token${index}`]: `%${token}%` },
        );
      });
    }

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      paging: {
        limit,
        offset,
        total,
      },
    };
  }

  /**
   * Get a single staff permission by key
   */
  async findOne(key: string) {
    const perm = await this.permRepo.findOne({
      where: { key: this.normKey(key) },
    });
    if (!perm) throw new NotFoundException('Permission not found');
    return perm;
  }

  /**
   * Get a single staff permission by ID (UUID)
   */
  async findById(id: string) {
    const perm = await this.permRepo.findOne({ where: { id } });
    if (!perm) throw new NotFoundException('Permission not found');
    return perm;
  }

  /**
   * Update a staff permission
   */
  async update(key: string, dto: Partial<StaffPermission>) {
    const perm = await this.permRepo.findOne({
      where: { key: this.normKey(key) },
    });
    if (!perm) throw new NotFoundException('Permission not found');

    if (dto.key && this.normKey(dto.key) !== perm.key) {
      const dupe = await this.permRepo.findOne({
        where: { key: this.normKey(dto.key) },
      });
      if (dupe) throw new ConflictException('Permission key already exists');
      dto.key = this.normKey(dto.key);
    }

    // Optional: prevent changing key/category/displayName on system perms
    if (perm.isSystem && (dto.key || dto.category || dto.displayName)) {
      throw new ConflictException(
        'System permission cannot change key/category/displayName',
      );
    }

    if (dto.category) dto.category = this.normCat(dto.category);
    if (dto.displayName) dto.displayName = dto.displayName.trim();
    if (typeof dto.description === 'string')
      dto.description = dto.description.trim();

    Object.assign(perm, dto);
    return this.permRepo.save(perm);
  }

  /**
   * Delete a staff permission
   */
  async remove(key: string) {
    const perm = await this.permRepo.findOne({
      where: { key: this.normKey(key) },
    });
    if (!perm) throw new NotFoundException('Permission not found');
    if (perm.isSystem)
      throw new ConflictException('Cannot delete a system permission');

    await this.permRepo.remove(perm); // join rows auto-cleaned by FK
    return { ok: true };
  }

  /**
   * Append permissions to a role
   */
  async appendToRole(slug: string, permKeys: string[]) {
    try {
      const role = await this.roleRepo.findOne({
        where: { slug },
        relations: ['permissions'],
      });
      if (!role) throw new NotFoundException('Role not found');

      const keys = (permKeys ?? []).map(this.normKey).filter(Boolean);
      if (!keys.length) throw new BadRequestException('permKeys is required');

      const perms = await this.permRepo.find({ where: { key: In(keys) } });
      const found = new Set(perms.map((p) => p.key));
      const missing = keys.filter((k) => !found.has(k));
      if (missing.length)
        throw new NotFoundException(
          `Permissions not found: ${missing.join(', ')}`,
        );

      const map = new Map<string, StaffPermission>();
      for (const p of role.permissions ?? []) map.set(p.key, p);
      for (const p of perms) map.set(p.key, p);

      role.permissions = Array.from(map.values());
      await this.roleRepo.save(role);

      return { ok: true, role: role.slug, total: role.permissions.length };
    } catch (error: unknown) {
      this.handleAndRethrow(error, 'append permissions to role');
    }
  }

  /**
   * Remove permissions from a role
   */
  async removeFromRole(slug: string, permKeys: string[]) {
    try {
      const role = await this.roleRepo.findOne({
        where: { slug },
        relations: ['permissions'],
      });
      if (!role) throw new NotFoundException('Role not found');

      const keys = (permKeys ?? []).map(this.normKey).filter(Boolean);
      if (!keys.length) throw new BadRequestException('permKeys is required');

      const map = new Map<string, StaffPermission>();
      for (const p of role.permissions ?? []) map.set(p.key, p);
      let removedCount = 0;
      for (const key of keys) {
        if (map.delete(key)) removedCount++;
      }

      if (removedCount === 0) {
        throw new NotFoundException('No matching permissions found on role');
      }

      role.permissions = Array.from(map.values());
      await this.roleRepo.save(role);

      return { ok: true, role: role.slug, total: role.permissions.length };
    } catch (error: unknown) {
      this.handleAndRethrow(error, 'remove permissions from role');
    }
  }

  /**
   * Validate and sanitize CreateStaffPermissionDto
   */
  private validateCreateDto(input: unknown): CreateStaffPermissionDto {
    if (input == null || typeof input !== 'object') {
      throw new BadRequestException('Invalid request body');
    }

    const instance = plainToInstance(CreateStaffPermissionDto, input, {
      enableImplicitConversion: true,
      exposeDefaultValues: true,
    });

    const errors = validateSync(instance, {
      whitelist: true,
      forbidNonWhitelisted: true,
      skipMissingProperties: false,
    });

    if (errors.length > 0) {
      const messages = errors
        .flatMap((e) => Object.values(e.constraints ?? {}))
        .filter(Boolean);

      throw new BadRequestException(messages.join('; '));
    }

    // Sanitize fields
    instance.key = this.normKey(instance.key);
    instance.category = this.normCat(instance.category);
    instance.displayName = instance.displayName.trim();

    if (typeof instance.description === 'string') {
      instance.description = instance.description.trim();
    }

    return instance;
  }

  /**
   * Handle errors consistently with proper logging
   */
  private handleAndRethrow(error: unknown, action: string): never {
    // Re-throw known HTTP exceptions
    if (
      error instanceof ConflictException ||
      error instanceof NotFoundException ||
      error instanceof BadRequestException
    ) {
      this.logger.warn(`${action} failed: ${error.message}`);
      throw error;
    }

    // Log and rethrow unexpected errors
    if (error instanceof Error) {
      this.logger.error(`Failed to ${action}: ${error.message}`, error.stack);
    } else {
      this.logger.error(`Failed to ${action}: ${JSON.stringify(error)}`);
    }

    throw error;
  }
}
