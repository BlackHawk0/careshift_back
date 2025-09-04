import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { AcceptInviteDto } from './dto/accept-invitation.dto';
import { Roles } from 'src/platform/staff-auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/platform/staff-auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/platform/staff-auth/guards/roles.guard';

@Controller('invitations')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InvitationsController {
  constructor(private readonly service: InvitationsService) {}

  /** Admin-only */
  @Roles('admin', 'super_admin')
  @Post()
  create(@Body() dto: CreateInvitationDto) {
    return this.service.create(dto);
  }

  /** Public (no auth): override at method level if you want it public */
  @UseGuards()
  @Get('verify')
  verify(@Query('token') token: string) {
    return this.service.verify(token);
  }

  /** Public (no auth) */
  @UseGuards()
  @Post('accept')
  accept(@Body() dto: AcceptInviteDto) {
    return this.service.accept(dto.token, dto.password);
  }
}
