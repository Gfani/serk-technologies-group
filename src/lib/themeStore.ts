import { randomUUID } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { prisma } from './prisma';
import { DEFAULT_THEME, normalizeTheme } from './theme';
import type { ThemeConfig } from './types';

const themeKey = 'theme-settings';
const localFile = path.join(process.cwd(), 'data', 'theme-settings.local.json');

export async function getThemeSettings(): Promise<ThemeConfig> {
  try {
    if (!process.env.DATABASE_URL) {
      return normalizeTheme(JSON.parse(await readFile(localFile, 'utf8')));
    }

    const record = await prisma.siteSetting.findUnique({ where: { key: themeKey } });
    let stored: unknown;
    try {
      stored = record ? JSON.parse(record.value) : null;
    } catch {
      // Fall through to the legacy theme row if the stored copy is unreadable.
    }
    if (stored && typeof stored === 'object' && 'shellColor' in stored) return normalizeTheme(stored);

    const legacy = await prisma.themeSettings.findUnique({ where: { id: 'default' } });
    return normalizeTheme(legacy ?? stored);
  } catch {
    return DEFAULT_THEME;
  }
}

export async function saveThemeSettings(theme: ThemeConfig) {
  const value = JSON.stringify(theme, null, 2);
  if (process.env.DATABASE_URL) {
    await prisma.siteSetting.upsert({
      where: { key: themeKey },
      update: { value },
      create: { key: themeKey, value },
    });
    return;
  }

  const temporaryFile = localFile + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporaryFile, value, 'utf8');
    await rename(temporaryFile, localFile);
  } finally {
    await rm(temporaryFile, { force: true });
  }
}
