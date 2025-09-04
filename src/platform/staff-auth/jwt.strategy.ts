// src/auth/jwt.strategy.ts
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Staff } from '../staff/entities/staff.entity';
export type JwtUser = {
  id: string;
  email: string;
  roles: string[];
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    @InjectRepository(Staff)
    private readonly staffRepo: Repository<Staff>,
  ) {
    super({
      secretOrKey: process.env.JWT_SECRET!,
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
    });
  }

  async validate(payload: JwtUser): Promise<JwtUser> {
    // 1. Load fresh user from DB
    const staff = await this.staffRepo.findOne({
      where: { id: payload.id },
      relations: { roles: true },
    });

    if (!staff || !staff.isActive) {
      throw new UnauthorizedException('User inactive or not found');
    }

    // 2. Build fresh roles from DB
    const roles = (staff.roles ?? []).map((r) => r.slug);

    // 3. Return a normalized user object
    return { id: staff.id, email: staff.email, roles };
  }
}
