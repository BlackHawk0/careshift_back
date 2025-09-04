import { Module } from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { InvitationsController } from './invitations.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaffModule } from 'src/platform/staff/staff.module';
import { Invitation } from './entities/invitation.entity';
import { EmailService } from './email.service';
import { StaffAuthModule } from 'src/platform/staff-auth/staff-auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Invitation]),
    StaffModule,
    StaffAuthModule,
  ],
  controllers: [InvitationsController],
  providers: [InvitationsService, EmailService],
})
export class InvitationsModule {}
