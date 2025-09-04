import { StaffPermission } from 'src/platform/staff-permissions/entities/staff-permission.entity';
import { Staff } from 'src/platform/staff/entities/staff.entity';
import { StaffRole } from '../entities/staff-role.entity';

export class RoleListItemDto {
  id!: string;
  name!: string;
  slug!: string;
  description?: string | null;
  isSystem!: boolean;
  createdAt!: Date;
  updatedAt!: Date;

  permissionsCount!: number;
  membersCount!: number;

  permissions?: Array<
    Pick<StaffPermission, 'id' | 'key' | 'category' | 'displayName'>
  >;
  members?: Array<Pick<Staff, 'id' | 'firstName' | 'lastName' | 'email'>>;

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
    role: StaffRole &
      Partial<{ permissionsCount: number; membersCount: number }>,
    opts?: { includePermissions?: boolean; includeMembers?: boolean },
  ): RoleListItemDto {
    const dto = new RoleListItemDto();

    dto.id = role.id;
    dto.name = role.name;
    dto.slug = role.slug;
    dto.description = role.description ?? null;
    dto.isSystem = role.isSystem;
    dto.createdAt = role.createdAt;
    dto.updatedAt = role.updatedAt;

    dto.permissionsCount = this.countOrLength(
      role.permissionsCount,
      role.permissions,
    );
    dto.membersCount = this.countOrLength(role.membersCount, role.members);

    if (opts?.includePermissions && Array.isArray(role.permissions)) {
      dto.permissions = role.permissions.map(
        ({ id, key, category, displayName }) => ({
          id,
          key,
          category,
          displayName,
        }),
      );
    }

    if (opts?.includeMembers && Array.isArray(role.members)) {
      dto.members = role.members.map(({ id, firstName, lastName, email }) => ({
        id,
        firstName,
        lastName,
        email,
      }));
    }

    return dto;
  }

  static many(
    roles: Array<
      StaffRole & Partial<{ permissionsCount: number; membersCount: number }>
    >,
    opts?: { includePermissions?: boolean; includeMembers?: boolean },
  ): RoleListItemDto[] {
    return roles.map((r) => this.fromEntity(r, opts));
  }
}
