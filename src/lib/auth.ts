import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'serk-default-secret-key-32-chars-long-minimum!'
);

const COOKIE_NAME = 'serk_admin_session';
export const BOOTSTRAP_MARKER = 'admin-bootstrap-managed';
const BOOTSTRAP_ID = 'bootstrap';

type AdminIdentity = {
  accountId: string;
  revision: string;
  email: string;
  name: string;
  role: string;
};

export function bootstrapEmail() {
  return (process.env.ADMIN_EMAIL || 'admin@serkgroup.com').trim().toLowerCase();
}

export function adminIdentity(user: { id: string; email: string; name: string; role: string; updatedAt: Date }): AdminIdentity {
  return { accountId: user.id, revision: user.updatedAt.toISOString(), email: user.email, name: user.name, role: user.role };
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

async function getBootstrapIdentity(): Promise<AdminIdentity | null> {
  if (process.env.DATABASE_URL && await prisma.siteSetting.findUnique({ where: { key: BOOTSTRAP_MARKER } })) return null;
  return { accountId: BOOTSTRAP_ID, revision: BOOTSTRAP_ID, email: bootstrapEmail(), name: 'SERK Administrator', role: 'SUPER_ADMIN' };
}

export async function authenticateAdmin(email: string, password: string): Promise<AdminIdentity | null> {
  const user = process.env.DATABASE_URL
    ? await prisma.adminUser.findFirst({ where: { email: { equals: email, mode: 'insensitive' } } })
    : null;
  if (user && await verifyPassword(password, user.passwordHash)) return adminIdentity(user);

  const bootstrapPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'SerkAdmin2026!' : undefined);
  if (email === bootstrapEmail() && bootstrapPassword && password === bootstrapPassword) {
    const bootstrap = await getBootstrapIdentity();
    return bootstrap && user ? adminIdentity(user) : bootstrap;
  }
  return null;
}

export async function createSession(payload: AdminIdentity) {
  const jwt = await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SESSION_SECRET);

  cookies().set(COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && (process.env.RENDER === 'true' || process.env.VERCEL === '1' || process.env.COOKIE_SECURE === 'true'),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return jwt;
}

export async function getSession(): Promise<AdminIdentity | null> {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET);
    if (typeof payload.accountId !== 'string') return null;
    if (payload.accountId === BOOTSTRAP_ID) {
      const identity = await getBootstrapIdentity();
      return identity?.email === payload.email ? identity : null;
    }
    if (!process.env.DATABASE_URL) return null;
    const user = await prisma.adminUser.findUnique({ where: { id: payload.accountId } });
    const identity = user && adminIdentity(user);
    return identity?.revision === payload.revision && identity?.email === payload.email ? identity : null;
  } catch {
    return null;
  }
}

export async function destroySession() {
  cookies().delete(COOKIE_NAME);
}
