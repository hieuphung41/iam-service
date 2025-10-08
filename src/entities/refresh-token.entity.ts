import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Account } from './account.entity';

@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'account_id', type: 'bigint' })
  accountId!: number;

  @Column({ name: 'token_hash', length: 255 })
  tokenHash!: string;

  // Device info
  @Column({ name: 'device_id', length: 255, nullable: true })
  deviceId?: string;

  @Column({ name: 'device_name', length: 255, nullable: true })
  deviceName?: string;

  @Column({ name: 'device_os', length: 50, nullable: true })
  deviceOs?: string;

  @Column({ name: 'device_fingerprint', type: 'text', nullable: true })
  deviceFingerprint?: string;

  // Token lifecycle
  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt!: Date;

  @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
  revokedAt?: Date;

  @Column({ name: 'last_used_at', type: 'timestamp', nullable: true })
  lastUsedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  // Relations
  @ManyToOne(() => Account, account => account.refreshTokens)
  @JoinColumn({ name: 'account_id' })
  account!: Account;
}
