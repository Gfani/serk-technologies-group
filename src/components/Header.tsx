'use client';

import { usePathname } from 'next/navigation';
import type { ThemeConfig } from '@/lib/types';
import SmartContactLink from './SmartContactLink';

const company = [
  ['/about', 'About Us'],
  ['/partners', 'Partners'],
  ['/gallery', 'Gallery'],
  ['/insights', 'Insights'],
] as const;

const primary = [
  ['/', 'Home'],
  ['/products', 'Products'],
  ['/industries', 'Industries'],
  ['/services', 'Services'],
  ['/ventures', 'Ventures'],
] as const;

const productCategories = [
  ['sector-intelligence', 'Sector Intelligence'],
  ['ai-security', 'AI & Security'],
  ['enterprise-operations', 'Enterprise & Operations'],
  ['solutions', 'Core Solutions'],
  ['ventures', 'Digital Ventures'],
  ['affiliated', 'Affiliated Businesses'],
  ['future-innovation', 'Future Innovation'],
] as const;

function ContactLinks() {
  return (
    <>
      <SmartContactLink type="mailto" value="serktechgroup@gmail.com">serktechgroup@gmail.com</SmartContactLink>
      <SmartContactLink type="tel" value="+251999911192">+251 999 911 192</SmartContactLink>
    </>
  );
}

export default function Header({ theme }: { theme?: ThemeConfig }) {
  const pathname = usePathname();
  const current = (href: string) => pathname === href ? 'page' as const : undefined;
  const categories = (className?: string) => (
    <ul className={className}>
      {productCategories.map(([id, label]) => (
        <li key={id}><a href={'/products#' + id}>{label}</a></li>
      ))}
    </ul>
  );

  return (
    <header className="serk-header" id="serk-global-header">
      {theme?.headerLayout !== 'ONE_ROW' && (
        <div className="serk-top-bar">
          <div className="serk-header-container serk-top-bar-inner">
            <nav className="serk-top-bar-left" aria-label="Company">
              {company.map(([href, label]) => <a key={href} href={href} aria-current={current(href)}>{label}</a>)}
            </nav>
            <div className="serk-top-bar-right"><ContactLinks /></div>
          </div>
        </div>
      )}
      <div className="serk-main-nav">
        <div className="serk-header-container serk-main-nav-inner">
          <a href="/" className="serk-brand-link" aria-label="SERK Technologies Group Home">
            <span className="serk-brand-wordmark">SERK <small>TECHNOLOGIES GROUP</small></span>
          </a>
          <nav className="serk-nav-desktop" aria-label="Main navigation">
            <ul className="serk-menu">
              {primary.map(([href, label]) => (
                <li key={href} className={href === '/products' ? 'serk-menu-item-has-children' : undefined}>
                  <a href={href} className="serk-nav-link" aria-current={current(href)}>{label}</a>
                  {href === '/products' && categories('serk-sub-menu')}
                </li>
              ))}
            </ul>
          </nav>
          <div className="serk-header-cta-wrap">
            <a href="/contact" className="serk-btn-primary serk-header-project">
              Discuss your project <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
      <details className="serk-mobile-menu" onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}>
        <summary>Menu</summary>
        <nav className="serk-mobile-drawer" aria-label="Mobile navigation">
          <div>
            <p className="serk-mobile-title">Explore</p>
            <ul className="serk-mobile-list">
              {primary.map(([href, label]) => (
                <li key={href}>
                  <a href={href} aria-current={current(href)}>{label}</a>
                  {href === '/products' && categories()}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="serk-mobile-title">Company</p>
            <ul className="serk-mobile-list">
              {company.map(([href, label]) => <li key={href}><a href={href} aria-current={current(href)}>{label}</a></li>)}
              <li><a href="/contact">Contact Us</a></li>
            </ul>
            <div className="serk-mobile-contact"><ContactLinks /></div>
          </div>
        </nav>
      </details>
    </header>
  );
}
