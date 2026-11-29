'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUpRight, Boxes, FileText, Image as ImageIcon, Inbox, LayoutDashboard, LogOut, Menu, Palette, Settings } from 'lucide-react';
import './admin.css';

const navigation = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Design Studio', href: '/admin/design-studio', icon: Palette },
  { label: 'Page & Text Editor', href: '/admin/pages', icon: FileText },
  { label: 'Projects & Ventures', href: '/admin/projects', icon: Boxes },
  { label: 'Cloud Gallery', href: '/admin/gallery', icon: ImageIcon },
  { label: 'Leads & Inquiries', href: '/admin/leads', icon: Inbox },
  { label: 'Settings & Backup', href: '/admin/settings', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const login = pathname === '/admin/login';
  const [authenticated, setAuthenticated] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (login) {
      setAuthenticated(false);
      return;
    }

    const controller = new AbortController();
    fetch('/api/admin/auth', { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? setAuthenticated(true) : router.replace('/admin/login'))
      .catch(() => {
        if (!controller.signal.aborted) router.replace('/admin/login');
      });
    return () => controller.abort();
  }, [login, router]);

  async function signOut() {
    const response = await fetch('/api/admin/auth', { method: 'DELETE' });
    if (response.ok) {
      setAuthenticated(false);
      router.replace('/admin/login');
      router.refresh();
    }
  }

  if (login) return <div className="serk-admin">{children}</div>;
  if (!authenticated) return <div className="serk-admin admin-session" role="status">Checking your session…</div>;

  return (
    <div className="serk-admin admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-heading">
          <Link href="/admin" className="admin-wordmark" onClick={() => setMenuOpen(false)}>
            <strong>SERK</strong> <span>ADMIN</span>
          </Link>
          <button type="button" className="admin-menu-toggle" aria-expanded={menuOpen} aria-controls="admin-navigation" onClick={() => setMenuOpen(!menuOpen)}>
            <Menu size={17} aria-hidden="true" /> Menu
          </button>
        </div>
        <div className="admin-sidebar-content" id="admin-navigation" data-open={menuOpen}>
          <nav aria-label="Admin navigation">
            {navigation.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setMenuOpen(false)}>
                <Icon size={17} aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>
          <button type="button" className="admin-signout" onClick={signOut}>
            <LogOut size={17} aria-hidden="true" /> Sign out
          </button>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <span>{navigation.find(item => item.href === pathname)?.label ?? 'Admin'}</span>
          <a href="/" target="_blank" rel="noreferrer">View public site <ArrowUpRight size={16} aria-hidden="true" /></a>
        </header>
        <main id="admin-main" className="admin-main">{children}</main>
      </div>
    </div>
  );
}
