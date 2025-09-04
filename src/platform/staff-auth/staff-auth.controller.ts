import { Controller, Post, Body } from '@nestjs/common';
import { LoginDto } from './dto/login.dto';
import { StaffAuthService } from './staff-auth.service';

@Controller('staff-auth')
export class StaffAuthController {
  constructor(private readonly staffAuthService: StaffAuthService) {}
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.staffAuthService.login(
      dto.email.trim().toLowerCase(),
      dto.password,
    );
  }
}
