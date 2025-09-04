import { Module } from '@nestjs/common';
import { StaffRoleService } from './staff-role.service';
import { StaffRoleController } from './staff-role.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaffRole } from './entities/staff-role.entity';
import { Staff } from '../staff/entities/staff.entity';
import { StaffPermissionsModule } from '../staff-permissions/staff-permissions.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([StaffRole, Staff]),
    StaffPermissionsModule,
  ],
  controllers: [StaffRoleController],
  providers: [StaffRoleService],
})
export class StaffRoleModule {}
