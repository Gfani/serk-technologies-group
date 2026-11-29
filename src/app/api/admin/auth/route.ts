import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { adminIdentity, authenticateAdmin, bootstrapEmail, BOOTSTRAP_MARKER, createSession, destroySession, getSession, hashPassword } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function username(value: unknown) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = username(body?.email);
  const password = body?.password;
  if (!email || typeof password !== 'string' || Buffer.byteLength(password) > 72) {
    return NextResponse.json({ error: 'Enter a sign-in email and password.' }, { status: 400 });
  }

  try {
    const user = await authenticateAdmin(email, password);
    if (!user) return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    await createSession(user);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Sign-in is temporarily unavailable.' }, { status: 503 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Sign in again to change credentials.' }, { status: 401 });
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: 'Connect the site database to save credentials.' }, { status: 503 });

  const body = await req.json().catch(() => null);
  const email = username(body?.email);
  const currentPassword = body?.currentPassword;
  const newPassword = body?.newPassword ?? '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || typeof currentPassword !== 'string' || !currentPassword || Buffer.byteLength(currentPassword) > 72) {
    return NextResponse.json({ error: 'Enter a valid sign-in email and your current password.' }, { status: 400 });
  }
  if (typeof newPassword !== 'string' || (newPassword && (newPassword.length < 12 || Buffer.byteLength(newPassword) > 72))) {
    return NextResponse.json({ error: 'The new password must have at least 12 characters and at most 72 bytes.' }, { status: 400 });
  }
  if (email === session.email.toLowerCase() && (!newPassword || currentPassword === newPassword)) {
    return NextResponse.json({ error: 'Enter a different email or password.' }, { status: 400 });
  }

  try {
    const user = await authenticateAdmin(session.email.toLowerCase(), currentPassword);
    if (!user || user.accountId !== session.accountId || user.revision !== session.revision) {
      return NextResponse.json({ error: 'The current password is incorrect or your credentials changed.' }, { status: 403 });
    }

    const duplicate = await prisma.adminUser.findFirst({
      where: { id: { not: user.accountId }, email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicate) return NextResponse.json({ error: 'That email is already in use.' }, { status: 409 });

    // An email-only change preserves the verified password.
    const passwordHash = await hashPassword(newPassword || currentPassword);
    const updated = await prisma.$transaction(async tx => {
      if (user.accountId === 'bootstrap') {
        await tx.siteSetting.create({ data: { key: BOOTSTRAP_MARKER, value: 'true' } });
        return tx.adminUser.create({ data: { email, passwordHash, name: user.name, role: user.role } });
      }
      const result = await tx.adminUser.updateMany({
        where: { id: user.accountId, updatedAt: new Date(user.revision) },
        data: { email, passwordHash },
      });
      if (!result.count) return null;
      if (user.email.toLowerCase() === bootstrapEmail()) {
        await tx.siteSetting.upsert({ where: { key: BOOTSTRAP_MARKER }, update: {}, create: { key: BOOTSTRAP_MARKER, value: 'true' } });
      }
      return tx.adminUser.findUniqueOrThrow({ where: { id: user.accountId } });
    });

    if (!updated) return NextResponse.json({ error: 'The account changed. Sign in again and retry.' }, { status: 409 });
    await createSession(adminIdentity(updated));
    return NextResponse.json({ success: true, email: updated.email });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'That email is already in use or the account just changed.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Credentials could not be saved. Try again.' }, { status: 500 });
  }
}

export async function DELETE() {
  await destroySession();
  return NextResponse.json({ success: true });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ authenticated: false }, { status: 401 });
  const { email, name, role } = session;
  return NextResponse.json({ authenticated: true, user: { email, name, role } });
}
