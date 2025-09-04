import { StaffPermission } from 'src/platform/staff-permissions/entities/staff-permission.entity';
import { Staff } from 'src/platform/staff/entities/staff.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('staff_roles')
export class StaffRole {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 60 })
  name: string; // "Admin", "Staff"

  @Index({ unique: true })
  @Column({ length: 60 })
  slug: string; // "admin", "staff"

  @Column({ type: 'text', nullable: true }) description?: string;
  @Column({ default: false }) isSystem: boolean;

  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;

  @ManyToMany(() => StaffPermission, (perm) => perm.roles, { cascade: false })
  @JoinTable({ name: 'role_permissions' })
  permissions: StaffPermission[];

  @ManyToMany(() => Staff, (staff) => staff.roles)
  members: Staff[];
}
