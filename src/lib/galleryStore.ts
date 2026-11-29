import type { PrismaClient } from '@prisma/client';
import archive from '../../data/gallery-defaults.json';
import { prisma } from './prisma';

const migrationKey = 'gallery-archive-imported';
const imagePath = (url: string) => url.split(/[?#]/, 1)[0];

export async function ensureGallery(db: PrismaClient = prisma) {
  if (await db.siteSetting.findUnique({ where: { key: migrationKey } })) return;
  await db.$transaction(async tx => {
    const initialized = await tx.siteSetting.createMany({
      data: { key: migrationKey, value: 'true' },
      skipDuplicates: true,
    });
    if (!initialized.count) return;
    const existing = await tx.galleryItem.findMany({ select: { imageUrl: true } });
    const known = new Set(existing.map(item => imagePath(item.imageUrl)));
    const additions = archive.filter(item => !known.has(imagePath(item.imageUrl)));
    if (additions.length) await tx.galleryItem.createMany({ data: additions, skipDuplicates: true });
  });
}

export async function listGallery(visibleOnly = false) {
  await ensureGallery();
  return prisma.galleryItem.findMany({
    where: visibleOnly ? { isVisible: true } : undefined,
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });
}
