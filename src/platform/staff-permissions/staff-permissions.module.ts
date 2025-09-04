import { Module } from '@nestjs/common';
import { StaffPermissionsService } from './staff-permissions.service';
import { StaffPermissionsController } from './staff-permissions.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaffPermission } from './entities/staff-permission.entity';
import { StaffRole } from '../staff-role/entities/staff-role.entity';

@Module({
  imports: [TypeOrmModule.forFeature([StaffPermission, StaffRole])],
  controllers: [StaffPermissionsController],
  providers: [StaffPermissionsService],
  exports: [TypeOrmModule], // Exporting the service for use in other modules
})
export class StaffPermissionsModule {}
