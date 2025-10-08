import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Account } from './entities/account.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { TemporaryPassword } from './entities/temporary-password.entity';
import { AuditLog } from './entities/audit-log.entity';
import { AuthenticationService } from './services/authentication.service';
import { AuthorizationService } from './services/authorization.service';
import { PasswordService } from './services/password.service';
import { AuthController } from './controllers/auth.controller';
import { IamAuthGuard } from './guards/iam-auth.guard';
import { PermissionGuard } from './guards/permission.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Account,
      RefreshToken,
      TemporaryPassword,
      AuditLog,
    ]),
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '15m' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthenticationService,
    AuthorizationService,
    PasswordService,
    IamAuthGuard,
    PermissionGuard,
  ],
  exports: [
    AuthenticationService,
    AuthorizationService,
    PasswordService,
    IamAuthGuard,
    PermissionGuard,
  ],
})
export class IamModule {}
