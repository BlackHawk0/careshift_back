import { StaffRole } from 'src/platform/staff-role/entities/staff-role.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('staff_permissions')
export class StaffPermission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index({ unique: true })
  @Column({ length: 100 })
  key: string;

  @Column({ length: 60 })
  category: string;

  @Column({ length: 60 })
  displayName: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isSystem: boolean;

  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;

  @ManyToMany(() => StaffRole, (role) => role.permissions)
  roles: StaffRole[];
}
