import { StaffRole } from 'src/platform/staff-role/entities/staff-role.entity';
import { Staff } from '../entities/staff.entity';

export class StaffListItemDto {
  id!: string;
  firstName!: string;
  lastName!: string;
  email!: string;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;

  rolesCount!: number;
  roles?: Array<Pick<StaffRole, 'id' | 'name' | 'slug'>>;

  /** Flattened permission keys from all roles (optional expand) */
  permissions?: string[];

  private static countOrLength<T>(
    count: number | undefined,
    arr?: T[],
  ): number {
    return typeof count === 'number'
      ? count
      : Array.isArray(arr)
        ? arr.length
        : 0;
  }

  static fromEntity(
    staff: Staff & Partial<{ rolesCount: number }>,
    opts?: { includeRoles?: boolean; includePermissions?: boolean },
  ): StaffListItemDto {
    const dto = new StaffListItemDto();
    dto.id = staff.id;
    dto.firstName = staff.firstName;
    dto.lastName = staff.lastName;
    dto.email = staff.email;
    dto.isActive = staff.isActive;
    dto.createdAt = staff.createdAt;
    dto.updatedAt = staff.updatedAt;

    dto.rolesCount = this.countOrLength(staff.rolesCount, staff.roles);

    if (opts?.includeRoles && Array.isArray(staff.roles)) {
      dto.roles = staff.roles.map((r) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
      }));
    }

    if (opts?.includePermissions && Array.isArray(staff.roles)) {
      const keys = new Set<string>();
      for (const r of staff.roles) {
        // r.permissions may be undefined unless expanded by QB
        (r as any).permissions?.forEach((p: { key: string }) =>
          keys.add(p.key),
        );
      }
      dto.permissions = Array.from(keys);
    }

    return dto;
  }

  static many(
    items: Array<Staff & Partial<{ rolesCount: number }>>,
    opts?: { includeRoles?: boolean; includePermissions?: boolean },
  ): StaffListItemDto[] {
    return items.map((i) => this.fromEntity(i, opts));
  }
}
