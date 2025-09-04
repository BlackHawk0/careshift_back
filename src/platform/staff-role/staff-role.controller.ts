import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
} from '@nestjs/common';
import { StaffRoleService } from './staff-role.service';
import { CreateStaffRoleDto } from './dto/create-staff-role.dto';
import { UpdateStaffRoleDto } from './dto/update-staff-role.dto';
import { AddPermissionsDto } from './dto/add-permissions.dto';
import { ListRolesQueryDto } from './dto/list-roles.query.dto';
import { RoleListItemDto } from './dto/role-list-item.dto';

@Controller('staff-role')
export class StaffRoleController {
  constructor(private readonly roles: StaffRoleService) {}

  /**
   * Create a new staff role
   */
  @Post()
  async create(@Body() dto: CreateStaffRoleDto) {
    const created = await this.roles.create(dto);
    return RoleListItemDto.fromEntity(created);
  }

  /**
   * List all staff roles with pagination
   * Use `?expand=permissions,members` to include relations
   */
  @Get()
  async list(@Query() q: ListRolesQueryDto) {
    const { data, paging } = await this.roles.findAll(q);
    const includePermissions = !!q.expand?.includes('permissions');
    const includeMembers = !!q.expand?.includes('members');

    return {
      data: RoleListItemDto.many(data, { includePermissions, includeMembers }),
      paging,
    };
  }

  /**
   * Get a single staff role by slug (always includes permissions)
   * Example: GET /staff-role/admin?expand=members
   */
  @Get(':slug')
  async getOne(@Param('slug') slug: string, @Query() q: ListRolesQueryDto) {
    const role = await this.roles.findOne(slug, q);
    const includeMembers = !!q.expand?.includes('members');
    return RoleListItemDto.fromEntity(role, {
      includePermissions: true,
      includeMembers,
    });
  }

  /**
   * Update a staff role by slug (name, slug, description)
   */
  @Patch(':slug')
  async update(@Param('slug') slug: string, @Body() dto: UpdateStaffRoleDto) {
    const updated = await this.roles.update(slug, dto);
    return RoleListItemDto.fromEntity(updated);
  }

  /**
   * Delete a staff role by slug
   */
  @Delete(':slug')
  remove(@Param('slug') slug: string) {
    return this.roles.remove(slug);
  }

  /**
   * Add permissions to a staff role
   */
  @Post(':slug/permissions')
  async addPermissions(
    @Param('slug') slug: string,
    @Body() dto: AddPermissionsDto,
  ) {
    const role = await this.roles.addPermissions(slug, dto.permKeys);
    return RoleListItemDto.fromEntity(role, { includePermissions: true });
  }

  /**
   * Revoke a permission from a staff role
   */
  @Delete(':slug/permissions/:permKey')
  async revokePermission(
    @Param('slug') slug: string,
    @Param('permKey') permKey: string,
  ) {
    const role = await this.roles.removePermission(slug, permKey);
    return RoleListItemDto.fromEntity(role, { includePermissions: true });
  }

  /**
   * Assign a role to a staff member
   */
  @Post(':slug/members/:staffId')
  async assignToStaff(
    @Param('slug') slug: string,
    @Param('staffId') staffId: string,
  ) {
    await this.roles.assignToStaff(slug, staffId);
    return { ok: true, message: 'Role assigned to staff' };
  }

  /**
   * Remove a role from a staff member
   */
  @Delete(':slug/members/:staffId')
  async removeFromStaff(
    @Param('slug') slug: string,
    @Param('staffId') staffId: string,
  ) {
    await this.roles.removeFromStaff(slug, staffId);
    return { ok: true, message: 'Role removed from staff' };
  }
}
