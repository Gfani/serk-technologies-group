'use client';

import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { galleryImageUrl } from '@/lib/galleryMarkup';
import type { GalleryMediaItem } from '@/lib/types';

const suggestedCategories = ['Office', 'Engineers', 'Managers', 'Working Environment', 'Family'];
const customCategory = '__custom__';
const imageTypes = 'image/jpeg,image/png,image/webp,image/gif,image/avif';

function readImage(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('The selected image could not be read.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export default function AdminGalleryPage() {
  const [items, setItems] = useState<GalleryMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editor, setEditor] = useState<{ item?: GalleryMediaItem } | null>(null);
  const [pending, setPending] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const imageInput = useRef<HTMLInputElement>(null);
  const categories = [...new Set([...suggestedCategories, ...items.map(item => item.category).filter(Boolean)])];

  async function load() {
    setLoading(true);
    setLoadError('');
    try {
      const response = await fetch('/api/admin/gallery', { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The gallery could not be loaded.');
      setItems(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'The gallery could not be loaded.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);
  useEffect(() => { if (editor) imageInput.current?.focus(); }, [editor]);

  function openEditor(item?: GalleryMediaItem) {
    setError('');
    setMessage('');
    setSelectedCategory(item?.category ?? '');
    setEditor({ item });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || pending) return;
    const fields = new FormData(event.currentTarget);
    const file = fields.get('image');
    const item = editor.item;
    setPending(true);
    setError('');
    try {
      let base64Image: string | undefined;
      if (file instanceof File && file.size) {
        if (file.size > 10_000_000) throw new Error('Choose an image under 10 MB.');
        base64Image = await readImage(file);
      }
      const response = await fetch('/api/admin/gallery', {
        method: item ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item?.id,
          title: fields.get('title'),
          caption: fields.get('caption'),
          altText: fields.get('altText'),
          category: selectedCategory === customCategory ? fields.get('customCategory') : selectedCategory,
          imageFit: item?.imageFit ?? 'contain',
          sortOrder: Number(fields.get('sortOrder')),
          isVisible: fields.get('isVisible') === 'on',
          base64Image,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The gallery item could not be saved.');
      setEditor(null);
      setMessage(item ? 'Gallery item updated.' : 'Image added to the gallery.');
      await load();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The gallery item could not be saved.');
    } finally {
      setPending(false);
    }
  }

  async function remove(item: GalleryMediaItem) {
    const name = item.title ? '“' + item.title + '”' : 'this photo';
    if (pending || !window.confirm('Remove ' + name + ' from the public gallery?')) return;
    setPending(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/admin/gallery?id=' + encodeURIComponent(item.id), { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The gallery item could not be deleted.');
      if (editor?.item?.id === item.id) setEditor(null);
      setItems(previous => previous.filter(entry => entry.id !== item.id));
      setMessage('Gallery item removed.');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The gallery item could not be deleted.');
    } finally {
      setPending(false);
    }
  }

  const item = editor?.item;

  return (
    <div className="max-w-6xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D8D8D8] pb-5">
        <div>
          <h1>Gallery</h1>
          <p className="mt-2 text-sm text-[#595959]">Manage the images displayed in the public gallery.</p>
        </div>
        <button type="button" className="studio-button studio-button-primary" disabled={loading || !!loadError || pending} onClick={() => openEditor()}>
          <Plus size={16} aria-hidden="true" /> Add image
        </button>
      </header>
      {message && <p role="status" className="text-sm">{message}</p>}
      {error && <p role="alert" className="studio-error">{error}</p>}
      {editor && (
        <form key={item?.id ?? 'new'} className="space-y-4 border border-[#D8D8D8] bg-white p-5" onSubmit={save}>
          <h2 className="text-lg font-semibold">{item ? 'Edit gallery item' : 'Add image'}</h2>
          <fieldset className="grid min-w-0 gap-4 sm:grid-cols-2" disabled={pending}>
            <label className="studio-field sm:col-span-2">
              {item ? 'Replacement image (optional)' : 'Image file'}
              <input ref={imageInput} className="admin-field-input text-sm" type="file" name="image" accept={imageTypes} required={!item} />
            </label>
            <label className="studio-field">
              Title (optional)
              <input className="admin-field-input" name="title" defaultValue={item?.title} maxLength={160} />
            </label>
            <div className="studio-field">
              <label htmlFor="gallery-category">Category (optional)</label>
              <select id="gallery-category" className="admin-field-input" value={selectedCategory} onChange={event => setSelectedCategory(event.target.value)}>
                <option value="">No category</option>
                {categories.map(category => <option key={category} value={category}>{category}</option>)}
                <option value={customCategory}>Other category…</option>
              </select>
            </div>
            {selectedCategory === customCategory && (
              <label className="studio-field sm:col-span-2">
                Category name
                <input className="admin-field-input" name="customCategory" required maxLength={60} />
              </label>
            )}
            <label className="studio-field sm:col-span-2">
              Caption (optional)
              <textarea className="admin-field-input" name="caption" defaultValue={item?.caption ?? ''} maxLength={1000} rows={2} />
            </label>
            <label className="studio-field">
              Alternative text (optional)
              <input className="admin-field-input" name="altText" defaultValue={item?.altText} maxLength={250} />
            </label>
            <label className="studio-field">
              Sort order
              <input className="admin-field-input" name="sortOrder" type="number" min={0} max={2147483647} step={1} defaultValue={item?.sortOrder ?? (items.length ? items[items.length - 1].sortOrder + 1 : 0)} required />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isVisible" defaultChecked={item?.isVisible ?? true} /> Show in public gallery
            </label>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="studio-button studio-button-primary" disabled={pending}>{pending ? 'Saving…' : item ? 'Save changes' : 'Upload image'}</button>
            <button type="button" className="studio-button" disabled={pending} onClick={() => { setEditor(null); setError(''); }}>Cancel</button>
          </div>
        </form>
      )}
      {loading && <p role="status" className="text-sm">Loading gallery…</p>}
      {loadError && (
        <div className="space-y-3">
          <p role="alert" className="studio-error">{loadError}</p>
          <button type="button" className="studio-button" onClick={load}>Try again</button>
        </div>
      )}
      {!loading && !loadError && !items.length && <p className="text-sm">The gallery is empty. Add an image to get started.</p>}
      {!loading && !loadError && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item, index) => (
            <article key={item.id} className="min-w-0 border border-[#D8D8D8] bg-white">
              <img src={galleryImageUrl(item.imageUrl)} alt={item.altText} loading="lazy"
                className="h-40 w-full bg-[#F5F5F5] object-contain" />
              <div className="space-y-3 p-4">
                <div>
                  {item.title && <h2 className="break-words text-sm font-semibold">{item.title}</h2>}
                  <p className="break-words text-xs text-[#595959]">{[item.category, item.isVisible ? 'Published' : 'Hidden'].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="studio-button" disabled={pending} aria-label={'Edit ' + (item.title || `photo ${index + 1}`)} onClick={() => openEditor(item)}>
                    <Pencil size={14} aria-hidden="true" /> Edit
                  </button>
                  <button type="button" className="studio-button" disabled={pending} aria-label={'Delete ' + (item.title || `photo ${index + 1}`)} onClick={() => remove(item)}>
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
