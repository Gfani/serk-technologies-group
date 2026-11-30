type GalleryPhoto = {
  title: string;
  caption?: string | null;
  altText: string;
  category: string;
  imageUrl: string;
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]!);
}

export function galleryImageUrl(url: string) {
  const path = url.split(/[?#]/, 1)[0];
  if (path === '/wp-content/uploads/serk/serk-photo-warehouse.jpg') return '/images/cursor-motion/a0aed.png';
  if (path === '/images/pill_lobby.jpg') return '/images/cursor-motion/97e24.png';

  const webUrl = /^(?:\/(?![\/\\])|https:\/\/)/i.test(url);
  const raster = /^data:image\/(?:jpeg|png|webp|gif|avif);base64,[\w+/]+={0,2}$/i.test(url);
  return webUrl || raster ? url : '/images/serk-photo-engineering.jpg';
}

function categoryKey(category: string) {
  return category.trim().toLowerCase();
}

export function renderGallery(items: GalleryPhoto[], requestedCategory = '', unavailable = false) {
  const categories = new Map<string, string>();
  for (const item of items) {
    const key = categoryKey(item.category);
    if (key && key !== 'all' && !categories.has(key)) categories.set(key, item.category);
  }
  const requested = categoryKey(requestedCategory);
  const active = categories.has(requested) ? requested : '';
  const links = [['', 'All'], ...categories].map(([key, label]) => {
    const href = key ? '/gallery?category=' + encodeURIComponent(key) : '/gallery';
    return `<a href="${href}" data-gallery-category="${escapeHtml(key)}"${key === active ? ' aria-current="true"' : ''}>${escapeHtml(label)}</a>`;
  });
  let visibleImages = 0;
  const panels = items.map((item, index) => {
    const key = categoryKey(item.category);
    const visible = !active || active === key;
    const eager = visible && visibleImages++ < 3;
    const title = escapeHtml(item.title);
    const caption = escapeHtml(item.caption || '');
    const alt = escapeHtml(item.altText || item.title);
    const label = title || alt || `photo ${index + 1}`;
    return `<figure class="serk-photo-panel" data-photo-category="${escapeHtml(key)}"${visible ? '' : ' hidden'}>
      <button type="button" class="serk-photo-trigger" data-photo-title="${title}" data-photo-caption="${caption}" aria-label="View ${label}">
        <span class="serk-photo-frame">
          <img src="${escapeHtml(galleryImageUrl(item.imageUrl))}" alt="${alt}"${eager ? '' : ' loading="lazy"'} decoding="async">
        </span>
      </button>
    </figure>`;
  });

  return `<main id="main-content" class="serk-photo-gallery">
    ${items.length ? `<section class="serk-photo-track" data-gallery-track tabindex="0" aria-label="Gallery photographs">
      ${panels.join('\n      ')}
    </section>` : ''}
    <div class="serk-photo-toolbar">
      <h1>Gallery</h1>
      ${items.length ? `<nav class="serk-photo-categories" data-gallery-categories aria-label="Photo categories">
        ${links.join('\n        ')}
      </nav>
      <div class="serk-photo-controls" role="group" aria-label="Scroll gallery">
        <button type="button" data-gallery-scroll="-1" aria-label="Scroll to previous photos" disabled>&larr;</button>
        <button type="button" data-gallery-scroll="1" aria-label="Scroll to next photos">&rarr;</button>
      </div>` : ''}
    </div>
    ${items.length ? `<p class="serk-photo-sr" data-gallery-status aria-live="polite"></p>
    <dialog class="serk-photo-viewer" aria-label="Photo viewer">
      <div class="serk-photo-viewer-inner">
        <button type="button" class="serk-photo-close" data-gallery-close aria-label="Close photo" autofocus>&times;</button>
        <div class="serk-photo-viewer-media"><img alt=""></div>
        <div class="serk-photo-viewer-bar">
          <div data-gallery-notes hidden><h2 id="serk-photo-viewer-title" hidden></h2><p data-gallery-caption hidden></p></div>
          <div class="serk-photo-controls">
            <button type="button" data-gallery-step="-1" aria-label="Previous photo">&larr;</button>
            <button type="button" data-gallery-step="1" aria-label="Next photo">&rarr;</button>
          </div>
        </div>
      </div>
    </dialog>` : `<p class="serk-photo-empty">${unavailable ? 'The gallery is temporarily unavailable.' : 'The gallery is currently empty.'}</p>`}
  </main>`;
}

export function injectGallery(template: string, gallery: string) {
  return template.replace(/<!-- SERK_GALLERY_START -->[\s\S]*?<!-- SERK_GALLERY_END -->/, () =>
    '<!-- SERK_GALLERY_START -->\n' + gallery + '\n<!-- SERK_GALLERY_END -->'
  );
}
