import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { AddRolesDto } from './dto/add-roles.dto';
import { CreateStaffDto } from './dto/create-staff.dto';
import { ListStaffQueryDto } from './dto/list-staff.query.dto';
import { StaffListItemDto } from './dto/staff-list-item.dto';
import { UpdateStaffDto } from './dto/update-staff.dto';
import { StaffService } from './staff.service';

@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Post()
  async create(@Body() dto: CreateStaffDto) {
    const created = await this.staff.create(dto);

    const expandRoles = new ListStaffQueryDto();
    expandRoles.expand = 'roles';

    const full = await this.staff.findOne(created.id, expandRoles);
    return StaffListItemDto.fromEntity(full, { includeRoles: true });
  }

  @Get()
  async list(@Query() q: ListStaffQueryDto) {
    const { data, paging } = await this.staff.findAll(q);
    const includeRoles = !!q.expand?.includes('roles');
    const includePerms = !!q.expand?.includes('permissions');
    return {
      data: StaffListItemDto.many(data, {
        includeRoles,
        includePermissions: includePerms,
      }),
      paging,
    };
  }

  @Get(':id')
  async getOne(@Param('id') id: string, @Query() q: ListStaffQueryDto) {
    const s = await this.staff.findOne(id, q);
    const includeRoles = !!q.expand?.includes('roles');
    const includePerms = !!q.expand?.includes('permissions');
    return StaffListItemDto.fromEntity(s, {
      includeRoles,
      includePermissions: includePerms,
    });
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateStaffDto) {
    const updated = await this.staff.update(id, dto);
    return StaffListItemDto.fromEntity(updated, { includeRoles: true });
  }

  /** Soft delete = deactivate */
  @Delete(':id')
  deactivate(@Param('id') id: string) {
    return this.staff.deactivate(id);
  }

  /* ---- roles ---- */

  @Post(':id/roles')
  async addRoles(@Param('id') id: string, @Body() dto: AddRolesDto) {
    const s = await this.staff.addRoles(id, dto);
    return StaffListItemDto.fromEntity(s, { includeRoles: true });
  }

  @Delete(':id/roles/:slug')
  async removeRole(@Param('id') id: string, @Param('slug') slug: string) {
    const s = await this.staff.removeRole(id, slug);
    return StaffListItemDto.fromEntity(s, { includeRoles: true });
  }
}
