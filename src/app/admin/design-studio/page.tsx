'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { DEFAULT_THEME, isThemeColor, normalizeTheme, THEME_COLOR_KEYS, THEME_FONTS, THEME_PRESETS } from '@/lib/theme';
import type { ThemeConfig } from '@/lib/types';

type ColorKey = typeof THEME_COLOR_KEYS[number];

const colorGroups: { name: string; fields: [ColorKey, string][] }[] = [
  {
    name: 'Header and hero',
    fields: [['shellColor', 'Header and footer'], ['heroColor', 'Hero and page banners'], ['onShellColor', 'Text on header and hero'], ['shellActionColor', 'Header and hero buttons']],
  },
  {
    name: 'Page surfaces',
    fields: [['surfaceColor', 'Page background'], ['surfaceAltColor', 'Card and form surfaces'], ['borderColor', 'Borders'], ['textColor', 'Main text'], ['textMutedColor', 'Supporting text']],
  },
  {
    name: 'Actions and focus',
    fields: [['primaryColor', 'Primary buttons'], ['secondaryColor', 'Button hover'], ['accentColor', 'Focus and accents']],
  },
];

function sameTheme(a: ThemeConfig, b: ThemeConfig) {
  return (Object.keys(DEFAULT_THEME) as (keyof ThemeConfig)[]).every(key => a[key] === b[key]);
}

export default function DesignStudioPage() {
  const [draft, setDraft] = useState<ThemeConfig>(DEFAULT_THEME);
  const [saved, setSaved] = useState<ThemeConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'error' | 'success'; message: string }>();
  const [previewPage, setPreviewPage] = useState('/');
  const [attempt, setAttempt] = useState(0);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [previewWidth, setPreviewWidth] = useState(390);
  const frame = useRef<HTMLIFrameElement>(null);
  const viewport = useRef<HTMLDivElement>(null);

  const hasSavedTheme = saved !== null;

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setPreviewWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasSavedTheme]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/theme', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const loaded = normalizeTheme(await response.json());
        setDraft(loaded);
        setSaved(loaded);
      })
      .catch(() => {
        if (!controller.signal.aborted) setNotice({ type: 'error', message: 'The theme could not be loaded.' });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  function update<K extends keyof ThemeConfig>(key: K, value: ThemeConfig[K]) {
    setDraft(previous => ({ ...previous, [key]: value }));
    setNotice(undefined);
  }

  function setPreset(theme: ThemeConfig) {
    setDraft(theme);
    setNotice(undefined);
  }

  function sendPreview(theme: ThemeConfig) {
    frame.current?.contentWindow?.postMessage({ type: 'serk:theme-preview', theme }, window.location.origin);
  }

  useEffect(() => {
    sendPreview(normalizeTheme(draft));
  }, [draft]);

  const previewTheme = normalizeTheme(draft);
  const frameWidth = previewViewport === 'desktop' ? 1200 : 390;
  const frameHeight = previewViewport === 'desktop' ? 860 : 700;
  const frameScale = Math.min(1, previewWidth / frameWidth);
  const invalidColor = THEME_COLOR_KEYS.some(key => !isThemeColor(draft[key]));
  const dirty = saved !== null && (invalidColor || !sameTheme(previewTheme, saved));

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty || invalidColor || saving) return;
    setSaving(true);
    setNotice(undefined);
    try {
      const response = await fetch('/api/admin/theme', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(normalizeTheme(draft)),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'The theme could not be saved.');
      const published = normalizeTheme(data.theme);
      setSaved(published);
      setDraft(published);
      try {
        localStorage.setItem('serk_active_theme', JSON.stringify(published));
      } catch {
        // Saved settings are still read from the server on the next page load.
      }
      setNotice({ type: 'success', message: 'Theme published.' });
    } catch (error) {
      setNotice({ type: 'error', message: error instanceof Error ? error.message : 'The theme could not be saved.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="studio" onSubmit={save} noValidate>
      <header className="studio-heading">
        <div>
          <h1>Design Studio</h1>
          <p>Edit the public site’s theme and review your changes before publishing.</p>
        </div>
        {saved && (
          <div className="studio-actions">
            <button type="button" className="studio-button" disabled={!dirty || saving} onClick={() => setPreset(saved)}>
              <RotateCcw size={15} aria-hidden="true" /> Discard changes
            </button>
            <button type="submit" className="studio-button studio-button-primary" disabled={!dirty || invalidColor || saving}>
              {saving ? 'Publishing…' : 'Publish theme'}
            </button>
          </div>
        )}
      </header>

      <div className="studio-status" aria-live="polite">
        {notice ? <p className={notice.type === 'error' ? 'studio-error' : ''}>{notice.message}</p> : dirty ? <p>Unsaved changes</p> : null}
      </div>

      {loading ? <p role="status">Loading theme…</p> : !saved ? (
        <button type="button" className="studio-button" onClick={() => { setLoading(true); setNotice(undefined); setAttempt(attempt + 1); }}>Try again</button>
      ) : (
        <div className="studio-grid">
          <div className="studio-settings">
            <fieldset className="studio-section" disabled={saving}>
              <legend>Theme presets</legend>
              <div className="studio-presets">
                {THEME_PRESETS.map(({ id, name, description, theme }) => {
                  const selected = !invalidColor && sameTheme(previewTheme, theme);
                  return (
                    <button key={id} type="button" aria-pressed={selected} className="studio-preset" onClick={() => setPreset(theme)}>
                      <span className="studio-preset-title">{name}{selected && <Check size={16} aria-hidden="true" />}</span>
                      <span>{description}</span>
                      <span className="studio-swatches" aria-hidden="true">
                        {[theme.heroColor, theme.surfaceColor, theme.surfaceAltColor, theme.primaryColor].map((color, index) => (
                          <span key={index} style={{ backgroundColor: color }} />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {colorGroups.map(group => (
              <fieldset key={group.name} className="studio-section" disabled={saving}>
                <legend>{group.name}</legend>
                <div className="studio-fields">
                  {group.fields.map(([key, label]) => {
                    const valid = isThemeColor(draft[key]);
                    return (
                      <div key={key} className="studio-field">
                        <label htmlFor={key}>{label}</label>
                        <div className="studio-color">
                          <input type="color" aria-label={label + ' color picker'} value={previewTheme[key]} onChange={event => update(key, event.target.value.toUpperCase())} />
                          <input id={key} type="text" value={draft[key]} maxLength={7} spellCheck={false} aria-invalid={!valid} aria-describedby={!valid ? key + '-error' : undefined} onChange={event => update(key, event.target.value)} />
                        </div>
                        {!valid && <span id={key + '-error'} className="studio-error">Enter a hex color, such as #111111.</span>}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <fieldset className="studio-section" disabled={saving}>
              <legend>Typography and layout</legend>
              <div className="studio-fields">
                {([['fontHeading', 'Heading font'], ['fontBody', 'Body font']] as const).map(([key, label]) => (
                  <label key={key} className="studio-field">
                    {label}
                    <select value={draft[key]} onChange={event => update(key, event.target.value)}>
                      {THEME_FONTS.map(font => <option key={font}>{font}</option>)}
                    </select>
                  </label>
                ))}
                <label className="studio-field">
                  Desktop header
                  <select value={draft.headerLayout} onChange={event => update('headerLayout', event.target.value === 'ONE_ROW' ? 'ONE_ROW' : 'TWO_ROW')}>
                    <option value="TWO_ROW">Utility links and navigation</option>
                    <option value="ONE_ROW">Navigation only</option>
                  </select>
                </label>
                <label className="studio-field">
                  Corner radius · {draft.borderRadius}
                  <input type="range" min="0" max="24" value={parseInt(draft.borderRadius, 10)} onChange={event => update('borderRadius', event.target.value + 'px')} />
                </label>
              </div>
            </fieldset>
          </div>

          <section className="studio-preview" aria-label="Public site preview">
            <div className="studio-preview-header">
              <h2>Draft preview</h2>
              <div className="studio-preview-controls">
                <label>
                  <span className="sr-only">Preview page</span>
                  <select value={previewPage} onChange={event => setPreviewPage(event.target.value)}>
                    <option value="/">Home</option>
                    <option value="/products">Products</option>
                  </select>
                </label>
                <label>
                  <span className="sr-only">Preview viewport</span>
                  <select value={previewViewport} onChange={event => setPreviewViewport(event.target.value === 'mobile' ? 'mobile' : 'desktop')}>
                    <option value="desktop">Desktop</option>
                    <option value="mobile">Mobile</option>
                  </select>
                </label>
              </div>
            </div>
            <div ref={viewport} className="studio-preview-viewport" style={{ height: frameHeight * frameScale }}>
              <iframe ref={frame} title="Public site theme preview" src={previewPage + '?theme-preview=1'}
                style={{ width: frameWidth, height: frameHeight, transform: 'scale(' + frameScale + ')' }}
                onLoad={() => sendPreview(previewTheme)} />
            </div>
          </section>
        </div>
      )}
    </form>
  );
}
