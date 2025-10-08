import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { Account, AccountStatus } from '../entities/account.entity';
import { RefreshToken } from '../entities/refresh-token.entity';
import { AuditLog, AuditAction } from '../entities/audit-log.entity';
import {
  hashPassword,
  verifyPassword,
} from '../common/utils/password.util';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import * as crypto from 'crypto';

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  account: {
    id: number;
    email: string;
    role: string;
    accountType: string;
    fullName?: string;
    departmentName?: string;
    positionName?: string;
  };
}

@Injectable()
export class AuthenticationService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
    private readonly jwtService: JwtService,
  ) {}

  async login(
    loginDto: LoginDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<LoginResult> {
    const {
      email,
      password,
      deviceId,
      deviceName,
      deviceOs,
      deviceFingerprint,
    } = loginDto;

    // Find account
    const account = await this.accountRepo.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!account) {
      await this.logAudit(
        null,
        AuditAction.LOGIN_FAILED,
        ipAddress,
        userAgent,
        false,
        'Account not found',
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check account status
    if (account.status === AccountStatus.LOCKED) {
      await this.logAudit(
        account.id,
        AuditAction.LOGIN_FAILED,
        ipAddress,
        userAgent,
        false,
        'Account is locked',
      );
      throw new ForbiddenException('Account is locked');
    }

    if (account.status === AccountStatus.SUSPENDED) {
      await this.logAudit(
        account.id,
        AuditAction.LOGIN_FAILED,
        ipAddress,
        userAgent,
        false,
        'Account is suspended',
      );
      throw new ForbiddenException('Account is suspended');
    }

    // Check if account is locked due to failed attempts
    if (account.lockedUntil && account.lockedUntil > new Date()) {
      await this.logAudit(
        account.id,
        AuditAction.LOGIN_FAILED,
        ipAddress,
        userAgent,
        false,
        'Account temporarily locked',
      );
      throw new ForbiddenException(
        'Account is temporarily locked due to too many failed attempts',
      );
    }

    // Verify password
    const isPasswordValid = await verifyPassword(
      password,
      account.passwordHash,
    );

    if (!isPasswordValid) {
      // Increment failed login attempts
      account.failedLoginAttempts += 1;

      // Lock account after 5 failed attempts for 30 minutes
      if (account.failedLoginAttempts >= 5) {
        account.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
        account.status = AccountStatus.LOCKED;
      }

      await this.accountRepo.save(account);
      await this.logAudit(
        account.id,
        AuditAction.LOGIN_FAILED,
        ipAddress,
        userAgent,
        false,
        'Invalid password',
      );
      throw new UnauthorizedException('Invalid credentials');
    }

    // Reset failed login attempts on successful login
    account.failedLoginAttempts = 0;
    account.lockedUntil = undefined;
    account.lastLoginAt = new Date();
    account.lastLoginIp = ipAddress;
    account.status = AccountStatus.ACTIVE;

    await this.accountRepo.save(account);

    // Generate tokens
    const accessToken = this.generateAccessToken(account);
    const refreshToken = await this.generateRefreshToken(account, {
      deviceId,
      deviceName,
      deviceOs,
      deviceFingerprint,
    });

    await this.logAudit(
      account.id,
      AuditAction.LOGIN,
      ipAddress,
      userAgent,
      true,
    );

    return {
      accessToken,
      refreshToken,
      account: {
        id: account.id,
        email: account.email,
        role: account.role,
        accountType: account.accountType,
        fullName: account.fullName,
        departmentName: account.departmentName,
        positionName: account.positionName,
      },
    };
  }

  async refreshToken(
    refreshTokenDto: RefreshTokenDto,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const { refreshToken } = refreshTokenDto;

    // Find refresh token
    const tokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const tokenRecord = await this.refreshTokenRepo.findOne({
      where: { tokenHash },
      relations: ['account'],
    });

    if (
      !tokenRecord ||
      tokenRecord.revokedAt ||
      tokenRecord.expiresAt < new Date()
    ) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const account = tokenRecord.account;

    // Check account status
    if (account.status !== AccountStatus.ACTIVE) {
      throw new ForbiddenException('Account is not active');
    }

    // Update token usage
    tokenRecord.lastUsedAt = new Date();
    await this.refreshTokenRepo.save(tokenRecord);

    // Generate new tokens
    const newAccessToken = this.generateAccessToken(account);
    const newRefreshToken = await this.generateRefreshToken(account, {
      deviceId: tokenRecord.deviceId,
      deviceName: tokenRecord.deviceName,
      deviceOs: tokenRecord.deviceOs,
      deviceFingerprint: tokenRecord.deviceFingerprint,
    });

    // Revoke old refresh token
    tokenRecord.revokedAt = new Date();
    await this.refreshTokenRepo.save(tokenRecord);

    await this.logAudit(
      account.id,
      AuditAction.TOKEN_REFRESH,
      ipAddress,
      userAgent,
      true,
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(refreshToken: string, accountId: number): Promise<void> {
    const tokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const tokenRecord = await this.refreshTokenRepo.findOne({
      where: { tokenHash, accountId },
    });

    if (tokenRecord) {
      tokenRecord.revokedAt = new Date();
      await this.refreshTokenRepo.save(tokenRecord);
    }

    await this.logAudit(accountId, AuditAction.LOGOUT, undefined, undefined, true);
  }

  async revokeAllTokens(accountId: number): Promise<void> {
    await this.refreshTokenRepo.update(
      { accountId },
      { revokedAt: new Date() },
    );

    await this.logAudit(accountId, AuditAction.TOKEN_REVOKE, undefined, undefined, true);
  }

  private generateAccessToken(account: Account): string {
    const payload = {
      sub: account.id,
      email: account.email,
      role: account.role,
      accountType: account.accountType,
    };

    return this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    });
  }

  private async generateRefreshToken(
    account: Account,
    deviceInfo?: {
      deviceId?: string;
      deviceName?: string;
      deviceOs?: string;
      deviceFingerprint?: string;
    },
  ): Promise<string> {
    const refreshToken = crypto.randomBytes(64).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const tokenRecord = this.refreshTokenRepo.create({
      accountId: account.id,
      tokenHash,
      deviceId: deviceInfo?.deviceId,
      deviceName: deviceInfo?.deviceName,
      deviceOs: deviceInfo?.deviceOs,
      deviceFingerprint: deviceInfo?.deviceFingerprint,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });

    await this.refreshTokenRepo.save(tokenRecord);

    return refreshToken;
  }

  private async logAudit(
    accountId: number | null,
    action: AuditAction,
    ipAddress?: string,
    userAgent?: string,
    success: boolean = true,
    errorMessage?: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    const auditLog = this.auditLogRepo.create({
      accountId: accountId || undefined,
      action,
      ipAddress,
      userAgent,
      success,
      errorMessage,
      metadata,
    });

    await this.auditLogRepo.save(auditLog);
  }
}
