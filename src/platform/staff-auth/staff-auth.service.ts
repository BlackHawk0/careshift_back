import { Injectable, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Staff } from '../staff/entities/staff.entity';

@Injectable()
export class StaffAuthService {
  // constructor(
  //   private readonly jwt: JwtService,
  //   private readonly staff: StaffService,
  // ) {}

  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(Staff) private readonly staffRepo: Repository<Staff>,
  ) {}

  async login(email: string, password: string) {
    const user = await this.staffRepo.findOne({
      where: { email: email.trim().toLowerCase() },
      relations: { roles: true },
    });
    if (!user || !user.isActive)
      throw new UnauthorizedException('Invalid credentials');

    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    const roles = (user.roles ?? []).map((r) => r.slug); // <-- ['staff','admin']
    const payload = { id: user.id, email: user.email, roles };
    const accessToken = await this.jwt.signAsync(payload);

    return { accessToken, user: payload };
  }
}
