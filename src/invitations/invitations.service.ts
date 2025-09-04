// src/invitations/invitations.service.ts
import {
  Injectable,
  ConflictException,
  GoneException,
  NotFoundException,
  UnauthorizedException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { EmailService } from './email.service';
import { randomBytes, createHash } from 'crypto';
import * as argon2 from 'argon2';
import type { ConfigType } from '@nestjs/config';
import emailConfig from 'src/config/email.config';
import { Invitation } from './entities/invitation.entity';
import * as userProvisioner from './user-provisioner';

type VerifyResult = {
  email: string;
  roleSlug: string | null;
  expiresAt: Date;
};

type CreateResult = {
  id: string;
  email: string;
  roleSlug: string | null;
  expiresAt: Date;
};

type AcceptResult = {
  userId: string;
};

@Injectable()
export class InvitationsService {
  constructor(
    @InjectRepository(Invitation)
    private readonly repo: Repository<Invitation>,

    private readonly emailer: EmailService,

    @Inject(userProvisioner.USER_PROVISIONER)
    private readonly userProv: userProvisioner.UserProvisioner,

    @Inject(emailConfig.KEY)
    private readonly emailCfg: ConfigType<typeof emailConfig>,
  ) {}

  // --- Internal helpers ------------------------------------------------------

  private inviteTtlDays(): number {
    // Keep the TTL outside config for minimalism; env is fine here.
    return Number(process.env.INVITE_TTL_DAYS ?? 7);
  }

  private defaultRoleSlug(): string {
    return String(process.env.DEFAULT_STAFF_ROLE_SLUG ?? 'staff');
  }

  private buildSignupLink(rawToken: string): string {
    // e.g. https://app.example.com/signup?invite=<token>
    const base = this.emailCfg.staffInviteUrl;
    const url = new URL(base);
    url.searchParams.set('invite', rawToken);
    return url.toString();
  }

  private sha256Hex(input: string): string {
    return createHash('sha256').update(input).digest('hex');
  }

  private async findValidByToken(rawToken: string): Promise<Invitation> {
    const tokenSha = this.sha256Hex(rawToken);
    const inv = await this.repo.findOne({ where: { tokenSha } });
    if (!inv) throw new NotFoundException('Invitation not found');

    if (inv.consumed) throw new GoneException('Invitation already used');
    if (inv.expiresAt.getTime() < Date.now())
      throw new GoneException('Invitation expired');

    const ok = await argon2.verify(inv.tokenHash, rawToken);
    if (!ok) throw new UnauthorizedException('Invalid invitation token');

    return inv;
  }

  // --- Public API ------------------------------------------------------------

  /**
   * Admin: create & email an invitation.
   */
  async create(dto: CreateInvitationDto): Promise<CreateResult> {
    const email = dto.email.trim().toLowerCase();

    // If an account already exists, don't invite.
    if (await this.userProv.existsByEmail(email)) {
      throw new ConflictException('Account already exists for this email');
    }

    // Optional policy: invalidate any previous, unconsumed invites for this email.
    await this.repo.update(
      { email, consumed: false },
      { consumed: true, consumedAt: new Date() },
    );

    const rawToken = randomBytes(32).toString('hex');
    const tokenSha = this.sha256Hex(rawToken);
    const tokenHash = await argon2.hash(rawToken);

    const ttlMs = this.inviteTtlDays() * 86_400_000; // 24*60*60*1000
    const expiresAt = new Date(Date.now() + ttlMs);

    const roleSlug =
      dto.roleSlug && dto.roleSlug.trim().length > 0
        ? dto.roleSlug.trim()
        : this.defaultRoleSlug();

    const inv = this.repo.create({
      email,
      tokenSha,
      tokenHash,
      expiresAt,
      roleSlug,
    });
    await this.repo.save(inv);

    const link = this.buildSignupLink(rawToken);

    // For testing: print invite link to console
    console.log(`📩 Staff invite link for ${email}: ${link}`);

    await this.emailer.sendStaffInvite({
      to: email,
      link,
      roleSlug,
      expiresAt,
    });

    return { id: inv.id, email: inv.email, roleSlug: inv.roleSlug, expiresAt };
  }

  /**
   * Public (no auth): verify token to prefill signup UI.
   */
  async verify(rawToken: string): Promise<VerifyResult> {
    const inv = await this.findValidByToken(rawToken);
    return {
      email: inv.email,
      roleSlug: inv.roleSlug,
      expiresAt: inv.expiresAt,
    };
  }

  /**
   * Public (no auth): accept invitation and create the account.
   * Delegates to UserProvisioner to keep this module reusable.
   */
  async accept(rawToken: string, password: string): Promise<AcceptResult> {
    const inv = await this.findValidByToken(rawToken);

    // Guard against race: check again before creating.
    if (await this.userProv.existsByEmail(inv.email)) {
      throw new ConflictException('Account already exists for this email');
    }

    console.log(
      'userProv methods:',
      Object.keys(Object.getPrototypeOf(this.userProv) as object),
    );

    const user = await this.userProv.createUserFromInvite({
      email: inv.email,
      password,
      roleSlug: inv.roleSlug ?? undefined,
      inviteId: inv.id,
    });

    inv.consumed = true;
    inv.consumedAt = new Date();
    await this.repo.save(inv);

    return { userId: user.id };
  }

  // --- Optional convenience methods (enable if you need them) ----------------

  /**
   * Admin: revoke an active invite (soft-consume).
   */
  async revokeByEmail(email: string): Promise<number> {
    const result = await this.repo.update(
      { email: email.trim().toLowerCase(), consumed: false },
      { consumed: true, consumedAt: new Date() },
    );
    return result.affected ?? 0;
  }

  /**
   * Admin: resend using the *same* token (if still valid).
   * If you prefer generating a new token, simply create a new invite instead.
   */
  async resend(rawToken: string): Promise<void> {
    const inv = await this.findValidByToken(rawToken);
    const link = this.buildSignupLink(rawToken);
    await this.emailer.sendStaffInvite({
      to: inv.email,
      link,
      roleSlug: inv.roleSlug,
      expiresAt: inv.expiresAt,
    });
  }
}
