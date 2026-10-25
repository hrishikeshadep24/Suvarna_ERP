import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  signSession,
  verifySession,
  getSessionSecret,
  createTestSessionCookie,
  SESSION_MAX_AGE_MS,
} from './session.util';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@jewellery-erp/shared';

describe('Phase B — Authentication & Session Security Suite', () => {
  let mockPrismaService: any;
  let authGuard: AuthGuard;
  let rolesGuard: RolesGuard;
  let reflector: Reflector;
  const originalEnv = process.env;

  const validUser = {
    id: 'user-sec-01',
    email: 'admin@suvarna.com',
    name: 'Security Admin',
    role: UserRole.ADMIN,
    isActive: true,
  };

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.SESSION_SECRET = 'a-super-secure-production-ready-32char-secret!';
    mockPrismaService = {
      user: {
        findUnique: vi.fn(),
      },
    };
    reflector = new Reflector();
    authGuard = new AuthGuard(mockPrismaService);
    rolesGuard = new RolesGuard(reflector);
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  function createMockContext(cookieValue?: string, handlerRole?: UserRole): {
    context: ExecutionContext;
    request: any;
  } {
    const request: any = {
      cookies: cookieValue ? { session_id: cookieValue } : {},
      user: undefined,
    };
    const context: any = {
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: () => ({}),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    };
    if (handlerRole) {
      vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([handlerRole]);
    }
    return { context, request };
  }

  // 1. Valid login and valid authenticated requests
  it('1. accepts valid signed session and attaches active user to request', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue(validUser);
    const token = signSession({
      userId: validUser.id,
      role: validUser.role,
      createdAt: new Date().toISOString(),
    });

    const { context, request } = createMockContext(token);
    const result = await authGuard.canActivate(context);

    expect(result).toBe(true);
    expect(request.user).toEqual(validUser);
  });

  // 2. Tampered session payload
  it('2. rejects session when payload is tampered with', async () => {
    const token = signSession({
      userId: validUser.id,
      role: UserRole.STAFF,
      createdAt: new Date().toISOString(),
    });
    const [payloadBase64, sig] = token.split('.');

    // Tamper payload to elevate privilege to ADMIN
    const tamperedPayload = Buffer.from(
      JSON.stringify({ userId: 'attacker-id', role: UserRole.ADMIN, createdAt: new Date().toISOString() }),
    ).toString('base64url');

    const tamperedToken = `${tamperedPayload}.${sig}`;
    const { context } = createMockContext(tamperedToken);

    await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    await expect(authGuard.canActivate(context)).rejects.toThrow(/invalid session signature|tampered/i);
  });

  // 3. Tampered signature
  it('3. rejects session when signature is tampered with', async () => {
    const token = signSession({
      userId: validUser.id,
      createdAt: new Date().toISOString(),
    });
    const [payloadBase64] = token.split('.');
    const fakeSignature = '0000111122223333444455556666777788889999aaaabbbbccccddddeeeeffff';
    const tamperedToken = `${payloadBase64}.${fakeSignature}`;

    const { context } = createMockContext(tamperedToken);
    await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    await expect(authGuard.canActivate(context)).rejects.toThrow(/tampered/i);
  });

  // 4. Missing session
  it('4. rejects request with missing session cookie', async () => {
    const { context } = createMockContext(undefined);
    await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    await expect(authGuard.canActivate(context)).rejects.toThrow(/session required/i);
  });

  // 5. Malformed session
  it('5. rejects malformed session strings (raw strings, incomplete parts)', async () => {
    const malformedTokens = [
      'not-a-token',
      'part1.part2.part3',
      '.signature-only',
      'payload-only.',
      '',
    ];

    for (const badToken of malformedTokens) {
      const { context } = createMockContext(badToken);
      await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    }
  });

  // 6. Expired session
  it('6. rejects expired session (> 7 days old)', async () => {
    const eightDaysAgo = new Date(Date.now() - (SESSION_MAX_AGE_MS + 24 * 60 * 60 * 1000)).toISOString();
    const expiredToken = signSession({
      userId: validUser.id,
      createdAt: eightDaysAgo,
    });

    const { context } = createMockContext(expiredToken);
    await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    await expect(authGuard.canActivate(context)).rejects.toThrow(/expired/i);
  });

  // 7. Unknown or deleted user
  it('7. rejects valid signature if user does not exist in database', async () => {
    mockPrismaService.user.findUnique.mockResolvedValue(null);
    const token = signSession({
      userId: 'deleted-user-id',
      createdAt: new Date().toISOString(),
    });

    const { context } = createMockContext(token);
    await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    await expect(authGuard.canActivate(context)).rejects.toThrow(/inactive or deleted/i);
  });

  // 8. Unauthorized access to protected operations (Role check)
  it('8. denies access when authenticated user does not have required role', () => {
    const staffUser = { ...validUser, role: UserRole.STAFF };
    const { context, request } = createMockContext(undefined, UserRole.ADMIN);
    request.user = staffUser; // authenticated as STAFF, but endpoint requires ADMIN

    expect(() => rolesGuard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('8b. grants access when authenticated user satisfies required role', () => {
    const { context, request } = createMockContext(undefined, UserRole.ADMIN);
    request.user = validUser; // ADMIN

    expect(rolesGuard.canActivate(context)).toBe(true);
  });

  // 9. Logout behavior (Clearing cookie and subsequent rejection)
  it('9. subsequent request after cookie clearing is rejected', async () => {
    // Simulated logout clears session_id cookie
    const { context } = createMockContext(undefined);
    await expect(authGuard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  // 10. Missing production session secret enforcement
  it('10. throws fatal error in production mode if SESSION_SECRET is missing or weak', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.SESSION_SECRET;

    expect(() => getSessionSecret()).toThrow(/SESSION_SECRET environment variable is required in production/i);

    process.env.SESSION_SECRET = 'too-short';
    expect(() => getSessionSecret()).toThrow(/must be at least 32 characters long in production/i);
  });
});
