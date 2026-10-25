import * as crypto from 'crypto';

export interface SessionPayload {
  userId: string;
  email?: string;
  role?: string;
  createdAt: string;
}

const DEFAULT_DEV_SECRET = 'jewellery-erp-super-secret-key-2026-change-in-production';
export const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/**
 * Retrieves the cryptographic session secret.
 * Enforces that in production (NODE_ENV === 'production'), SESSION_SECRET must be set and sufficiently secure.
 */
export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  const isProd = process.env.NODE_ENV === 'production';

  if (!secret) {
    if (isProd) {
      throw new Error('FATAL SECURITY ERROR: SESSION_SECRET environment variable is required in production.');
    }
    return DEFAULT_DEV_SECRET;
  }

  if (isProd && secret.length < 32) {
    throw new Error('FATAL SECURITY ERROR: SESSION_SECRET must be at least 32 characters long in production.');
  }

  return secret;
}

/**
 * Creates an HMAC-SHA-256 signed session token string: <base64Payload>.<hexSignature>
 */
export function signSession(payload: SessionPayload, secret?: string): string {
  const signingKey = secret || getSessionSecret();
  const payloadJson = JSON.stringify(payload);
  const payloadBase64 = Buffer.from(payloadJson, 'utf-8').toString('base64url');

  const signature = crypto
    .createHmac('sha256', signingKey)
    .update(payloadBase64)
    .digest('hex');

  return `${payloadBase64}.${signature}`;
}

/**
 * Verifies and decodes an HMAC-SHA-256 signed session token.
 * Uses crypto.timingSafeEqual to prevent timing attacks.
 * Validates token structure, signature authenticity, and session expiration.
 */
export function verifySession(
  token: string,
  secret?: string,
  maxAgeMs: number = SESSION_MAX_AGE_MS,
): SessionPayload {
  if (!token || typeof token !== 'string') {
    throw new Error('Missing session token');
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    throw new Error('Malformed session token format');
  }

  const [payloadBase64, providedSigHex] = parts;
  if (!payloadBase64 || !providedSigHex) {
    throw new Error('Incomplete session token components');
  }

  const signingKey = secret || getSessionSecret();
  const expectedSigHex = crypto
    .createHmac('sha256', signingKey)
    .update(payloadBase64)
    .digest('hex');

  const providedBuf = Buffer.from(providedSigHex, 'hex');
  const expectedBuf = Buffer.from(expectedSigHex, 'hex');

  if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    throw new Error('Invalid session signature: token has been tampered with');
  }

  let payload: SessionPayload;
  try {
    const jsonStr = Buffer.from(payloadBase64, 'base64url').toString('utf-8');
    payload = JSON.parse(jsonStr);
  } catch {
    throw new Error('Malformed session payload JSON');
  }

  if (!payload || !payload.userId || !payload.createdAt) {
    throw new Error('Incomplete session payload fields');
  }

  const sessionTime = new Date(payload.createdAt).getTime();
  if (isNaN(sessionTime)) {
    throw new Error('Invalid session timestamp');
  }

  if (Date.now() - sessionTime > maxAgeMs) {
    throw new Error('Session has expired');
  }

  return payload;
}

/**
 * Test helper: Generates a signed session cookie string for test suites
 */
export function createTestSessionCookie(userId: string, role: string = 'ADMIN'): string {
  const token = signSession({
    userId,
    role,
    createdAt: new Date().toISOString(),
  });
  return `session_id=${token}`;
}
