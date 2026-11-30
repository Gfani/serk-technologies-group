import { Prisma } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { uploadImageToCloudinary } from '@/lib/cloudinary';
import { listGallery } from '@/lib/galleryStore';

export const dynamic = 'force-dynamic';

function respondError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  if (!await getSession()) return respondError('Sign in to manage the gallery.', 401);
  try {
    return NextResponse.json(await listGallery(), { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return respondError('The gallery could not be loaded. Check the site’s database connection.', 503);
  }
}

async function save(req: NextRequest, editing: boolean) {
  if (!await getSession()) return respondError('Sign in to manage the gallery.', 401);
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === 'string' ? body.id.trim() : '';
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  const caption = typeof body?.caption === 'string' ? body.caption.trim() : '';
  const altText = typeof body?.altText === 'string' ? body.altText.trim() : '';
  const category = typeof body?.category === 'string' ? body.category.trim() : '';
  const imageFit = body?.imageFit ?? 'contain';
  const sortOrder = body?.sortOrder ?? 0;
  const isVisible = body?.isVisible ?? true;
  const image = body?.base64Image;

  if ((editing && !id) || category.toLowerCase() === 'all' || title.length > 160 || category.length > 60 ||
      caption.length > 1000 || altText.length > 250 || !Number.isInteger(sortOrder) ||
      sortOrder < 0 || sortOrder > 2147483647 || typeof isVisible !== 'boolean' || !['contain', 'cover'].includes(imageFit)) {
    return respondError('Check the title, category, display options, and sort order.', 400);
  }
  if (image && (typeof image !== 'string' || !/^data:image\/(?:jpeg|png|webp|gif|avif);base64,/i.test(image) || image.length > 14_000_000)) {
    return respondError('Choose a JPEG, PNG, WebP, GIF, or AVIF image under 10 MB.', 400);
  }

  try {
    if (editing && !await prisma.galleryItem.findUnique({ where: { id }, select: { id: true } })) {
      return respondError('This gallery item no longer exists.', 404);
    }

    const data = { title, caption: caption || null, altText, category, imageFit, sortOrder, isVisible };
    const uploaded = image ? await uploadImageToCloudinary(image, 'serk-gallery') : null;
    const asset = uploaded ? { imageUrl: uploaded.secure_url, cloudinaryPublicId: uploaded.public_id } : undefined;
    if (editing) {
      const item = await prisma.galleryItem.update({ where: { id }, data: { ...data, ...asset } });
      return NextResponse.json({ success: true, item });
    }
    if (!asset) return respondError('Choose an image to upload.', 400);
    const item = await prisma.galleryItem.create({ data: { ...data, ...asset } });
    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      return respondError('This gallery item no longer exists.', 404);
    }
    console.error('Gallery save failed:', error);
    return respondError('The gallery item could not be saved. Try again.', 500);
  }
}

export const POST = (req: NextRequest) => save(req, false);
export const PUT = (req: NextRequest) => save(req, true);

export async function DELETE(req: NextRequest) {
  if (!await getSession()) return respondError('Sign in to manage the gallery.', 401);
  const id = req.nextUrl.searchParams.get('id')?.trim();
  if (!id) return respondError('Choose a gallery item to delete.', 400);

  try {
    await prisma.galleryItem.deleteMany({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return respondError('The gallery item could not be deleted. Try again.', 500);
  }
}
