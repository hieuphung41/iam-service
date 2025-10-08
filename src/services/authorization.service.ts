import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account, AccountRole, AccountType } from '../entities/account.entity';

export interface Permission {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
}

@Injectable()
export class AuthorizationService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
  ) {}

  async hasPermission(
    accountId: number,
    permission: Permission,
  ): Promise<boolean> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
    });

    if (!account) {
      return false;
    }

    // Super admin has all permissions
    if (account.role === AccountRole.SUPER_ADMIN) {
      return true;
    }

    // Check role-based permissions
    const rolePermissions = this.getRolePermissions(account.role);
    const hasPermission = rolePermissions.some(
      (p) =>
        p.resource === permission.resource && p.action === permission.action,
    );

    if (!hasPermission) {
      return false;
    }

    // Check additional conditions if any
    if (permission.conditions) {
      return this.checkConditions(account, permission.conditions);
    }

    return true;
  }

  async canAccessResource(
    accountId: number,
    resource: string,
    action: string,
  ): Promise<boolean> {
    return this.hasPermission(accountId, { resource, action });
  }

  async canAccessDepartment(
    accountId: number,
    departmentId: number,
  ): Promise<boolean> {
    const account = await this.accountRepo.findOne({
      where: { id: accountId },
    });

    if (!account) {
      return false;
    }

    // Super admin can access all departments
    if (account.role === AccountRole.SUPER_ADMIN) {
      return true;
    }

    // Admin can access all departments
    if (account.role === AccountRole.ADMIN) {
      return true;
    }

    // Manager can access their own department
    if (account.role === AccountRole.MANAGER) {
      return account.departmentId === departmentId;
    }

    // Employee can only access their own department
    return account.departmentId === departmentId;
  }

  async canManageUser(
    accountId: number,
    targetUserId: number,
  ): Promise<boolean> {
    const [account, targetAccount] = await Promise.all([
      this.accountRepo.findOne({ where: { id: accountId } }),
      this.accountRepo.findOne({ where: { id: targetUserId } }),
    ]);

    if (!account || !targetAccount) {
      return false;
    }

    // Super admin can manage everyone
    if (account.role === AccountRole.SUPER_ADMIN) {
      return true;
    }

    // Admin can manage non-admin users
    if (account.role === AccountRole.ADMIN) {
      return targetAccount.role !== AccountRole.SUPER_ADMIN;
    }

    // Manager can manage employees in their department
    if (account.role === AccountRole.MANAGER) {
      return (
        targetAccount.role === AccountRole.EMPLOYEE &&
        targetAccount.departmentId === account.departmentId
      );
    }

    // Employee cannot manage anyone
    return false;
  }

  private getRolePermissions(role: AccountRole): Permission[] {
    const permissions: Record<AccountRole, Permission[]> = {
      [AccountRole.SUPER_ADMIN]: [{ resource: '*', action: '*' }],
      [AccountRole.ADMIN]: [
        { resource: 'users', action: 'read' },
        { resource: 'users', action: 'create' },
        { resource: 'users', action: 'update' },
        { resource: 'users', action: 'delete' },
        { resource: 'departments', action: 'read' },
        { resource: 'departments', action: 'create' },
        { resource: 'departments', action: 'update' },
        { resource: 'departments', action: 'delete' },
        { resource: 'reports', action: 'read' },
        { resource: 'reports', action: 'create' },
        { resource: 'audit', action: 'read' },
      ],
      [AccountRole.MANAGER]: [
        { resource: 'users', action: 'read' },
        { resource: 'users', action: 'update' },
        { resource: 'departments', action: 'read' },
        { resource: 'reports', action: 'read' },
        { resource: 'reports', action: 'create' },
      ],
      [AccountRole.EMPLOYEE]: [
        { resource: 'profile', action: 'read' },
        { resource: 'profile', action: 'update' },
        { resource: 'departments', action: 'read' },
      ],
    };

    return permissions[role] || [];
  }

  private checkConditions(
    account: Account,
    conditions: Record<string, any>,
  ): boolean {
    // Check department condition
    if (
      conditions.departmentId &&
      account.departmentId !== conditions.departmentId
    ) {
      return false;
    }

    // Check position condition
    if (conditions.positionId && account.positionId !== conditions.positionId) {
      return false;
    }

    // Check account type condition
    if (
      conditions.accountType &&
      account.accountType !== conditions.accountType
    ) {
      return false;
    }

    return true;
  }
}
