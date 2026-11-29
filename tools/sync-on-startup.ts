import { getStoredProjects, getStoredSiteContent } from '../src/lib/contentStore';
import { syncProjectsToHtml, syncSiteContentToHtml, syncThemeToHtml } from '../src/lib/htmlSync';
import { prisma } from '../src/lib/prisma';
import { getThemeSettings } from '../src/lib/themeStore';

async function syncOnStartup() {
  console.log('[STARTUP-SYNC] Starting database-to-HTML synchronization...');

  try {
    // 1. Projects sync
    const projects = await getStoredProjects();
    syncProjectsToHtml(projects);
    console.log(`[STARTUP-SYNC] Synced ${projects.length} projects to products and ventures pages.`);

    // 2. Site content & headers sync
    const content = await getStoredSiteContent();
    syncSiteContentToHtml(content);
    console.log('[STARTUP-SYNC] Synced headers, contact info, and site settings to HTML pages.');

    // 3. Theme tokens for the static site export
    syncThemeToHtml(await getThemeSettings());

    console.log('[STARTUP-SYNC] Full synchronization complete. All pages reflect current database state.');
  } catch (err) {
    console.warn('[STARTUP-SYNC] Notice during sync (proceeding to start):', err);
  } finally {
    try {
      await prisma.$disconnect();
    } catch (e) {}
  }
}

syncOnStartup()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[STARTUP-SYNC] Failed:', err);
    process.exit(0); // Exit 0 so next start can always proceed
  });
