import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { RefreshToken } from './refresh-token.entity';
import { TemporaryPassword } from './temporary-password.entity';
import { AuditLog } from './audit-log.entity';

export enum AccountType {
  EMPLOYEE = 'EMPLOYEE',
  ADMIN = 'ADMIN',
  SYSTEM = 'SYSTEM',
}

export enum AccountRole {
  EMPLOYEE = 'EMPLOYEE',
  MANAGER = 'MANAGER',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export enum AccountStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  LOCKED = 'LOCKED',
  SUSPENDED = 'SUSPENDED',
}

@Entity('accounts')
export class Account {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true, length: 255 })
  email!: string;

  @Column({ name: 'password_hash', length: 255 })
  passwordHash!: string;

  @Column({ name: 'account_type', type: 'varchar', length: 50, default: AccountType.EMPLOYEE })
  accountType!: AccountType;

  @Column({ type: 'varchar', length: 50, default: AccountRole.EMPLOYEE })
  role!: AccountRole;

  // Denormalized from Employee Service
  @Column({ name: 'employee_id', type: 'bigint', nullable: true })
  employeeId?: number;

  @Column({ name: 'employee_code', length: 50, nullable: true })
  employeeCode?: string;

  @Column({ name: 'full_name', length: 255, nullable: true })
  fullName?: string;

  @Column({ name: 'department_id', type: 'int', nullable: true })
  departmentId?: number;

  @Column({ name: 'department_name', length: 255, nullable: true })
  departmentName?: string;

  @Column({ name: 'position_id', type: 'int', nullable: true })
  positionId?: number;

  @Column({ name: 'position_name', length: 255, nullable: true })
  positionName?: string;

  // External IDs mapping
  @Column({ name: 'external_ids', type: 'jsonb', default: '{}' })
  externalIds!: Record<string, any>;

  @Column({ type: 'jsonb', default: '{}' })
  metadata!: Record<string, any>;

  // Sync tracking
  @Column({ name: 'data_synced_at', type: 'timestamp', nullable: true })
  dataSyncedAt?: Date;

  @Column({ name: 'sync_version', type: 'int', default: 1 })
  syncVersion!: number;

  // Account status
  @Column({ type: 'varchar', length: 20, default: AccountStatus.ACTIVE })
  status!: AccountStatus;

  @Column({ name: 'failed_login_attempts', type: 'int', default: 0 })
  failedLoginAttempts!: number;

  @Column({ name: 'locked_until', type: 'timestamp', nullable: true })
  lockedUntil?: Date;

  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true })
  lastLoginAt?: Date;

  @Column({ name: 'last_login_ip', length: 45, nullable: true })
  lastLoginIp?: string;

  // Audit
  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;

  @Column({ name: 'created_by', type: 'bigint', nullable: true })
  createdBy?: number;

  @Column({ name: 'updated_by', type: 'bigint', nullable: true })
  updatedBy?: number;

  // Relations
  @OneToMany(() => RefreshToken, refreshToken => refreshToken.account)
  refreshTokens!: RefreshToken[];

  @OneToMany(() => TemporaryPassword, tempPassword => tempPassword.account)
  temporaryPasswords!: TemporaryPassword[];

  @OneToMany(() => AuditLog, auditLog => auditLog.account)
  auditLogs!: AuditLog[];
}
