import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../entities/account.entity';
import { TemporaryPassword } from '../entities/temporary-password.entity';
import { AuditLog, AuditAction } from '../entities/audit-log.entity';
import {
  hashPassword,
  verifyPassword,
} from '../common/utils/password.util';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { ConfirmResetPasswordDto } from '../dto/confirm-reset-password.dto';
import * as crypto from 'crypto';

@Injectable()
export class PasswordService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(TemporaryPassword)
    private readonly tempPasswordRepo: Repository<TemporaryPassword>,
    @InjectRepository(AuditLog)
    private readonly auditLogRepo: Repository<AuditLog>,
  ) {}

  async changePassword(
    accountId: number,
    changePasswordDto: ChangePasswordDto,
    ipAddress?: string,
  ): Promise<void> {
    const { currentPassword, newPassword } = changePasswordDto;

    const account = await this.accountRepo.findOne({
      where: { id: accountId },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Verify current password
    const isCurrentPasswordValid = await verifyPassword(
      currentPassword,
      account.passwordHash,
    );
    if (!isCurrentPasswordValid) {
      await this.logAudit(
        accountId,
        AuditAction.PASSWORD_CHANGE,
        ipAddress,
        null,
        false,
        'Current password is incorrect',
      );
      throw new BadRequestException('Current password is incorrect');
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);

    // Update password
    account.passwordHash = newPasswordHash;
    await this.accountRepo.save(account);

    // Revoke all existing temporary passwords
    await this.tempPasswordRepo.update({ accountId }, { usedAt: new Date() });

    await this.logAudit(
      accountId,
      AuditAction.PASSWORD_CHANGE,
      ipAddress,
      null,
      true,
    );
  }

  async requestPasswordReset(
    email: string,
    ipAddress?: string,
  ): Promise<{ message: string }> {
    const account = await this.accountRepo.findOne({
      where: { email: email.toLowerCase() },
    });

    if (!account) {
      // Don't reveal if account exists or not for security
      return {
        message:
          'If the account exists, a password reset link has been sent to your email',
      };
    }

    // Generate temporary password
    const tempPassword = crypto.randomBytes(32).toString('hex');
    const tempPasswordHash = await hashPassword(tempPassword);

    // Create temporary password record
    const tempPasswordRecord = this.tempPasswordRepo.create({
      accountId: account.id,
      tempPasswordHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      mustChangePassword: true,
    });

    await this.tempPasswordRepo.save(tempPasswordRecord);

    // TODO: Send email with reset link containing tempPassword
    // For now, we'll just log it (in production, send via email service)
    console.log(Password reset token for : );

    await this.logAudit(
      account.id,
      AuditAction.PASSWORD_RESET,
      ipAddress,
      null,
      true,
    );

    return {
      message:
        'If the account exists, a password reset link has been sent to your email',
    };
  }

  async confirmPasswordReset(
    confirmResetDto: ConfirmResetPasswordDto,
    ipAddress?: string,
  ): Promise<void> {
    const { token, newPassword } = confirmResetDto;

    // Find temporary password
    const tempPasswordHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');
    const tempPasswordRecord = await this.tempPasswordRepo.findOne({
      where: { tempPasswordHash },
      relations: ['account'],
    });

    if (
      !tempPasswordRecord ||
      tempPasswordRecord.usedAt ||
      tempPasswordRecord.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const account = tempPasswordRecord.account;

    // Update account password
    const newPasswordHash = await hashPassword(newPassword);
    account.passwordHash = newPasswordHash;
    account.mustChangePassword = tempPasswordRecord.mustChangePassword;

    await this.accountRepo.save(account);

    // Mark temporary password as used
    tempPasswordRecord.usedAt = new Date();
    await this.tempPasswordRepo.save(tempPasswordRecord);

    await this.logAudit(
      account.id,
      AuditAction.PASSWORD_RESET,
      ipAddress,
      null,
      true,
    );
  }

  async createTemporaryPassword(
    accountId: number,
    expiresInHours: number = 24,
  ): Promise<string> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
    });

    if (!account) {
      throw new NotFoundException('Account not found');
    }

    // Generate temporary password
    const tempPassword = crypto.randomBytes(32).toString('hex');
    const tempPasswordHash = await hashPassword(tempPassword);

    // Create temporary password record
    const tempPasswordRecord = this.tempPasswordRepo.create({
      accountId,
      tempPasswordHash,
      expiresAt: new Date(Date.now() + expiresInHours * 60 * 60 * 1000),
      mustChangePassword: true,
    });

    await this.tempPasswordRepo.save(tempPasswordRecord);

    return tempPassword;
  }

  async validateTemporaryPassword(
    accountId: number,
    tempPassword: string,
  ): Promise<boolean> {
    const tempPasswordHash = crypto
      .createHash('sha256')
      .update(tempPassword)
      .digest('hex');
    const tempPasswordRecord = await this.tempPasswordRepo.findOne({
      where: {
        accountId,
        tempPasswordHash,
      },
    });

    if (
      !tempPasswordRecord ||
      tempPasswordRecord.usedAt ||
      tempPasswordRecord.expiresAt < new Date()
    ) {
      return false;
    }

    return true;
  }

  async useTemporaryPassword(
    accountId: number,
    tempPassword: string,
  ): Promise<void> {
    const tempPasswordHash = crypto
      .createHash('sha256')
      .update(tempPassword)
      .digest('hex');
    const tempPasswordRecord = await this.tempPasswordRepo.findOne({
      where: {
        accountId,
        tempPasswordHash,
      },
    });

    if (
      !tempPasswordRecord ||
      tempPasswordRecord.usedAt ||
      tempPasswordRecord.expiresAt < new Date()
    ) {
      throw new BadRequestException('Invalid or expired temporary password');
    }

    // Mark as used
    tempPasswordRecord.usedAt = new Date();
    await this.tempPasswordRepo.save(tempPasswordRecord);
  }

  private async logAudit(
    accountId: number,
    action: AuditAction,
    ipAddress?: string,
    userAgent?: string,
    success: boolean = true,
    errorMessage?: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    const auditLog = this.auditLogRepo.create({
      accountId,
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
