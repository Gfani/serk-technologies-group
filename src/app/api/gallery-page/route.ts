import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { listGallery } from '@/lib/galleryStore';

export const dynamic = 'force-dynamic';

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

function safeImageUrl(url: string) {
  const webUrl = /^(?:\/(?![\/\\])|https:\/\/)/i.test(url);
  const raster = /^data:image\/(?:jpeg|png|webp|gif|avif);base64,[\w+/]+={0,2}$/i.test(url);
  return webUrl || raster ? escapeHtml(url) : '/images/serk-photo-engineering.jpg';
}

export async function GET() {
  const template = await readFile(path.join(process.cwd(), 'public', 'gallery', 'index.html'), 'utf8');
  let html = template;
  if (process.env.DATABASE_URL) {
    try {
      const items = await listGallery(true);
      const cards = items.map((item, index) => {
        const title = escapeHtml(item.title);
        const caption = escapeHtml(item.caption || '');
        const category = escapeHtml(item.category);
        const url = safeImageUrl(item.imageUrl);
        return `<article class="serk-ov-card" data-item-cat="${category}">
          <button type="button" class="serk-ov-media${item.imageFit === 'cover' ? ' is-cover' : ''}" data-serk-lightbox="${url}" data-serk-title="${title}" data-serk-caption="${caption}" aria-label="View ${title} full size">
            <img src="${url}" alt="${escapeHtml(item.altText || item.title)}" loading="lazy">
          </button>
          <div class="serk-ov-body">
            <div class="serk-ov-top-meta"><span class="serk-ov-idx">${String(index + 1).padStart(2, '0')}</span><span class="serk-badge serk-badge-production"><span>${category}</span></span></div>
            <h4 class="serk-ov-title">${title}</h4>
            <p class="serk-ov-desc">${caption}</p>
          </div>
        </article>`;
      });
      const categories = [...new Set(items.map(item => item.category))];
      html = template.replace(/<!-- SERK_GALLERY_START -->[\s\S]*?<!-- SERK_GALLERY_END -->/, () => items.length ? `
        <div id="serk-gallery-overview-wrap">
          <div class="serk-overview-bar">
            <div class="serk-overview-meta"><span class="serk-overview-count">${items.length} media ${items.length === 1 ? 'item' : 'items'}</span></div>
            <div class="serk-view-toggle" data-serk-view-toggle="#serk-gallery-grid" role="group" aria-label="Gallery layout view">
              <button type="button" class="serk-view-btn is-active" data-view-mode="grid" aria-pressed="true">Grid</button>
              <button type="button" class="serk-view-btn" data-view-mode="list" aria-pressed="false">List</button>
            </div>
          </div>
          <div class="serk-filter-row" data-serk-filter-bar="#serk-gallery-grid" role="group" aria-label="Filter gallery by category">
            <button type="button" class="serk-cat-pill active" data-filter-cat="all" aria-pressed="true">All</button>
            ${categories.map(category => `<button type="button" class="serk-cat-pill" data-filter-cat="${escapeHtml(category)}" aria-pressed="false">${escapeHtml(category)}</button>`).join('')}
          </div>
          <div id="serk-gallery-grid" class="serk-view-grid" style="margin-bottom:60px">${cards.join('')}</div>
        </div>` : '<p>The gallery is currently empty.</p>');
    } catch (error) {
      console.error('Gallery read failed:', error);
      html = template.replace(/<!-- SERK_GALLERY_START -->[\s\S]*?<!-- SERK_GALLERY_END -->/, '<p>The gallery is temporarily unavailable.</p>');
    }
  }
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
