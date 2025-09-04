import { registerAs } from '@nestjs/config';
export type EmailProvider =
  | 'smtp'
  | 'sendgrid'
  | 'mailgun'
  | 'ses'
  | 'postmark'
  | 'resend';

export default registerAs('email', () => ({
  provider: (process.env.EMAIL_PROVIDER || 'smtp') as EmailProvider,

  // Common
  from: process.env.EMAIL_FROM || '"Careshift" <no-reply@careshift.io>',
  staffInviteUrl: process.env.STAFF_INVITE_URL || 'https://app.example.com',

  // SMTP (Gmail for now)
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE ?? 'true') === 'true', // 465=true, 587=false
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },

  // placeholders for future providers
  resend: {
    apiKey: process.env.RESEND_API_KEY || '',
  },
  postmark: {
    serverToken: process.env.POSTMARK_TOKEN || '',
  },
}));
