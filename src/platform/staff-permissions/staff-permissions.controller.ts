import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { StaffPermissionsService } from './staff-permissions.service';
import { CreateStaffPermissionDto } from './dto/create-staff-permission.dto';
import { StaffPermission } from './entities/staff-permission.entity';
import { ListPermissionsQueryDto } from './dto/list-permissions.query';
import { ApiBody, ApiTags, getSchemaPath } from '@nestjs/swagger';
import { UpdateStaffPermissionDto } from './dto/update-staff-permission.dto';
import { BulkCreateStaffPermissionsDto } from './dto/bulk-create-staff-permissions.dto';
import { UpdateRolePermissionsDto } from './dto/update-role-permission.dto';

@ApiTags('staff-permissions')
@Controller('staff-permissions')
export class StaffPermissionsController {
  constructor(private readonly service: StaffPermissionsService) {}

  /**
   * Create one or many staff permissions
   * Accepts either CreateStaffPermissionDto OR { items: CreateStaffPermissionDto[] }
   */
  @Post()
  @ApiBody({
    schema: {
      oneOf: [
        // { $ref: getSchemaPath(CreateStaffPermissionDto) },
        { $ref: getSchemaPath(BulkCreateStaffPermissionsDto) },
      ],
    },
  })
  async create(
    @Body() body: CreateStaffPermissionDto | BulkCreateStaffPermissionsDto,
  ) {
    if ((body as BulkCreateStaffPermissionsDto).permissions) {
      return this.service.create(
        (body as BulkCreateStaffPermissionsDto).permissions,
      );
    }
    return this.service.create(body as CreateStaffPermissionDto);
  }

  /**
   * Get all staff permissions with optional filtering, search, and pagination
   */
  @Get()
  async findAll(@Query() q: ListPermissionsQueryDto) {
    return this.service.findAll(q);
  }

  /**
   * Get a single staff permission by key (e.g. tenant:view)
   */
  @Get(':key')
  async findOne(@Param('key') key: string): Promise<StaffPermission> {
    return this.service.findOne(key);
  }

  /**
   * Get a single staff permission by id (UUID)
   */
  @Get('id/:id')
  async findOneById(@Param('id') id: string): Promise<StaffPermission> {
    return this.service.findById(id);
  }

  /**
   * Update a staff permission (by key)
   */
  @Put(':key')
  @ApiBody({ type: UpdateStaffPermissionDto })
  async update(
    @Param('key') key: string,
    @Body() dto: Partial<StaffPermission>,
  ): Promise<StaffPermission> {
    return this.service.update(key, dto);
  }

  /**
   * Delete a staff permission (by key)
   */
  @Delete(':key')
  async remove(@Param('key') key: string) {
    return this.service.remove(key);
  }

  /**
   * Append permissions to a role
   */
  @Post('roles/:slug')
  @ApiBody({ type: UpdateRolePermissionsDto })
  async appendToRole(
    @Param('slug') slug: string,
    @Body() body: UpdateRolePermissionsDto,
  ) {
    return this.service.appendToRole(slug, body.permKeys);
  }

  /**
   * Remove permissions from a role
   */
  @Delete('roles/:slug')
  @ApiBody({ type: UpdateRolePermissionsDto })
  async removeFromRole(
    @Param('slug') slug: string,
    @Body() body: UpdateRolePermissionsDto,
  ) {
    return this.service.removeFromRole(slug, body.permKeys);
  }
}
