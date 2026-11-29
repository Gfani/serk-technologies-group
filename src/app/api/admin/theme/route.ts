import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';
import { isThemeColor, normalizeTheme, THEME_COLOR_KEYS } from '@/lib/theme';
import { getThemeSettings, saveThemeSettings } from '@/lib/themeStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json(await getThemeSettings(), {
    headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
  });
}

export async function PUT(req: NextRequest) {
  if (!await getSession()) {
    return NextResponse.json({ error: 'Sign in again to save changes.' }, { status: 401 });
  }

  const data = await req.json().catch(() => null);
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      THEME_COLOR_KEYS.some(key => key in data && !isThemeColor(data[key]))) {
    return NextResponse.json({ error: 'Enter a valid hex color for every color field.' }, { status: 400 });
  }

  const theme = normalizeTheme(data);
  try {
    await saveThemeSettings(theme);
    revalidatePath('/', 'layout');
    return NextResponse.json({ success: true, theme });
  } catch (error) {
    console.error('Theme save failed:', error);
    return NextResponse.json({ error: 'The theme could not be saved. Try again.' }, { status: 500 });
  }
}
