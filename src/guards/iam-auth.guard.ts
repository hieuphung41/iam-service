import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account, AccountStatus } from '../entities/account.entity';
import { IS_PUBLIC_KEY } from '../common/decorators/public.decorator';

@Injectable()
export class IamAuthGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private jwtService: JwtService,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization as string | undefined;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid authorization header',
      );
    }

    const token = authHeader.split(' ')[1];

    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET,
      });

      // Verify account still exists and is active
      const account = await this.accountRepo.findOne({
        where: { id: payload.sub },
      });

      if (!account) {
        throw new UnauthorizedException('Account not found');
      }

      if (account.status !== AccountStatus.ACTIVE) {
        throw new UnauthorizedException('Account is not active');
      }

      // Attach account to request
      request.user = {
        id: account.id,
        email: account.email,
        role: account.role,
        accountType: account.accountType,
        fullName: account.fullName,
        departmentId: account.departmentId,
        departmentName: account.departmentName,
        positionId: account.positionId,
        positionName: account.positionName,
      };

      return true;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
