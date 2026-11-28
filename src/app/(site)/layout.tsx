import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ThemeInjector from '@/components/ThemeInjector';
import { getThemeSettings } from '@/lib/db';

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = await getThemeSettings();

  return (
    <div
      className="flex flex-col min-h-screen transition-colors duration-200"
      style={{
        backgroundColor: theme.surfaceColor || '#FFFFFF',
        color: theme.textColor || '#101513',
      }}
    >
      <ThemeInjector theme={theme} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[9999] focus:px-4 focus:py-2 focus:rounded-md focus:bg-[#0D4634] focus:text-white focus:text-xs focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <Header theme={theme} />
      <main id="main-content" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
