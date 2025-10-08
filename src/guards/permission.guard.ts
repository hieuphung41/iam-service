import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthorizationService } from '../services/authorization.service';

export const PERMISSION_KEY = 'permission';

export interface PermissionMetadata {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

export const RequirePermission = (permission: PermissionMetadata) =>
  SetMetadata(PERMISSION_KEY, permission);

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private readonly authorizationService: AuthorizationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const permission = this.reflector.getAllAndOverride<PermissionMetadata>(
      PERMISSION_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!permission) {
      return true; // No permission required
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    const hasPermission = await this.authorizationService.hasPermission(
      user.id,
      permission,
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `Insufficient permissions for ${permission.action} on ${permission.resource}`,
      );
    }

    return true;
  }
}
