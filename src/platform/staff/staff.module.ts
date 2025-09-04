import { Module } from '@nestjs/common';
import { StaffService } from './staff.service';
import { StaffController } from './staff.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Staff } from './entities/staff.entity';
import { StaffRole } from '../staff-role/entities/staff-role.entity';
import { USER_PROVISIONER } from 'src/invitations/user-provisioner';

@Module({
  imports: [TypeOrmModule.forFeature([Staff, StaffRole])],
  controllers: [StaffController],
  providers: [
    StaffService,
    { provide: USER_PROVISIONER, useExisting: StaffService },
  ],
  exports: [StaffService, USER_PROVISIONER],
})
export class StaffModule {}
