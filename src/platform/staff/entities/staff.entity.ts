import { StaffRole } from 'src/platform/staff-role/entities/staff-role.entity';
import {
  Column,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('staff')
export class Staff {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column()
  firstName: string;

  @Index()
  @Column()
  lastName: string;

  @Index()
  @Column({ unique: true, type: 'citext' })
  email: string;

  @Column()
  passwordHash: string;

  //   @Column({ type: 'enum', enum: ['ADMIN', 'STAFF'], default: 'STAFF' })
  //   role: 'ADMIN' | 'STAFF';

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
  })
  updatedAt: Date;

  @ManyToMany(() => StaffRole, (role) => role.members, { cascade: false })
  @JoinTable({ name: 'staff_role_map' })
  roles: StaffRole[];
}
