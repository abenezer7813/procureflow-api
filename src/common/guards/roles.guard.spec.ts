import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../enums/role.enum.js';
import { RolesGuard } from './roles.guard.js';

function mockContext(user?: { role: Role }) {
  return {
    getHandler: () => vi.fn(),
    getClass: () => vi.fn(),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no roles are required', () => {
    const reflector = { getAllAndOverride: () => undefined } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(mockContext())).toBe(true);
  });

  it('denies when the user role is not in the required list', () => {
    const reflector = { getAllAndOverride: () => [Role.ADMIN] } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(mockContext({ role: Role.EMPLOYEE }))).toBe(false);
  });

  it('allows when the user role matches', () => {
    const reflector = { getAllAndOverride: () => [Role.ADMIN] } as unknown as Reflector;
    expect(new RolesGuard(reflector).canActivate(mockContext({ role: Role.ADMIN }))).toBe(true);
  });
});