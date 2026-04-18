import { SignJWT, jwtVerify, type JWTPayload } from 'jose';

export const AUTH_COOKIE_NAME = 'auth_token';
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;

export type SessionPayload = JWTPayload & {
  userId: string;
  email: string;
};

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error('Missing AUTH_SECRET');
  }

  return new TextEncoder().encode(secret);
}

export async function createSessionToken(payload: { userId: string; email: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getAuthSecret());
}

export async function verifySessionToken(token: string) {
  const { payload } = await jwtVerify<SessionPayload>(token, getAuthSecret());
  return payload;
}
