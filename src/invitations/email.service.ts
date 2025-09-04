import { Injectable, Inject } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import emailConfig from 'src/config/email.config';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(
    @Inject(emailConfig.KEY)
    private readonly emailCfg: ConfigType<typeof emailConfig>,
  ) {
    const { host, port, secure, user, pass } = this.emailCfg.smtp;

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
  }

  async sendStaffInvite(params: {
    to: string;
    link: string;
    roleSlug?: string | null;
    expiresAt: Date;
  }) {
    const from = this.emailCfg.from;
    const subject = 'You’re invited to join Careshift';
    const text = [
      `You’ve been invited to join Careshift${params.roleSlug ? ` as "${params.roleSlug}"` : ''}.`,
      `Click to set your password (expires ${params.expiresAt.toUTCString()}):`,
      params.link,
      '',
      'If you did not expect this, ignore this email.',
    ].join('\n');

    await this.transporter.sendMail({
      from,
      to: params.to,
      subject,
      text,
      html: `
        <p>You’ve been invited to join <b>Careshift</b>${params.roleSlug ? ` as <b>${params.roleSlug}</b>` : ''}.</p>
        <p><a href="${params.link}">Finish setup</a> (expires ${params.expiresAt.toUTCString()})</p>
        <p>If you didn’t expect this, ignore this email.</p>
      `,
    });
  }

  async sendTenantVerificationCode(params: {
    to: string;
    companyName: string;
    code: string; // 6-digit code (plain, not stored)
    expiresAt: Date;
  }) {
    const from = this.emailCfg.from;
    const subject = `Verify your ${params.companyName} workspace`;
    const text = [
      `Your verification code for ${params.companyName}: ${params.code}`,
      `It expires on ${params.expiresAt.toUTCString()}.`,
      '',
      'If you didn’t request this, ignore this email.',
    ].join('\n');

    await this.transporter.sendMail({
      from,
      to: params.to,
      subject,
      text,
      html: `
        <p>Your verification code for <b>${params.companyName}</b>:</p>
        <p style="font-size: 22px; font-weight: 700; letter-spacing: 4px;">${params.code}</p>
        <p>It expires on ${params.expiresAt.toUTCString()}.</p>
        <p>If you didn’t request this, ignore this email.</p>
      `,
    });
  }
}
