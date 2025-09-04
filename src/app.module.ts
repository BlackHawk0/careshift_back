import { Module } from '@nestjs/common';
import { CoreConfigModule } from './config/core-config.module';
import { DatabaseModule } from './database/database.module';
import { StaffPermissionsModule } from './platform/staff-permissions/staff-permissions.module';
import { StaffRoleModule } from './platform/staff-role/staff-role.module';
import { StaffModule } from './platform/staff/staff.module';
import { InvitationsModule } from './invitations/invitations.module';
import { StaffAuthModule } from './platform/staff-auth/staff-auth.module';

@Module({
  imports: [
    CoreConfigModule,
    DatabaseModule,
    StaffPermissionsModule,
    StaffRoleModule,
    StaffModule,
    InvitationsModule,
    StaffAuthModule,
  ],
  controllers: [],
})
export class AppModule {}
