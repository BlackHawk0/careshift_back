import {
  BeforeInsert,
  BeforeUpdate,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('inivitations')
export class Invitation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('invitation_email_idx')
  @Column({ type: 'citext' })
  email: string;

  // fast lookup (sha256 of raw token)
  @Index('invitation_token_sha_idx', { unique: true })
  @Column({ type: 'char', length: 64 })
  tokenSha: string;

  // slow hash for verification (argon2)
  @Column({ type: 'text' })
  tokenHash: string;

  @Column({ type: 'timestamptz' })
  expiresAt: Date;

  @Column({ type: 'boolean', default: false })
  consumed: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  consumedAt: Date | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  roleSlug: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @BeforeInsert()
  @BeforeUpdate()
  normalizeEmail() {
    this.email = this.email?.trim().toLowerCase();
  }
}
