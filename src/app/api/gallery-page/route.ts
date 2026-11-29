import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { NextRequest } from 'next/server';
import archive from '../../../../data/gallery-defaults.json';
import { injectGallery, renderGallery } from '@/lib/galleryMarkup';
import { listGallery } from '@/lib/galleryStore';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const template = await readFile(path.join(process.cwd(), 'public', 'gallery', 'index.html'), 'utf8');
  const category = request.nextUrl.searchParams.get('category') || '';
  let gallery: string;

  try {
    const items = process.env.DATABASE_URL ? await listGallery(true) : archive;
    gallery = renderGallery(items, category);
  } catch (error) {
    console.error('Gallery read failed:', error);
    gallery = renderGallery([], '', true);
  }

  return new Response(injectGallery(template, gallery), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
