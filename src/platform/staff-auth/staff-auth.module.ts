import { Module } from '@nestjs/common';
import { StaffAuthService } from './staff-auth.service';
import { StaffAuthController } from './staff-auth.controller';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Staff } from '../staff/entities/staff.entity';
import { JwtStrategy } from './jwt.strategy';

@Module({
  controllers: [StaffAuthController],

  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET!,
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
    }),
    TypeOrmModule.forFeature([Staff]),
  ],
  providers: [StaffAuthService, JwtStrategy],
  exports: [JwtModule, StaffAuthService],
})
export class StaffAuthModule {}
