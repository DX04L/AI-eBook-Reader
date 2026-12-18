import { expect, test } from '../fixtures/base';
import { LibraryPage } from '../pages/LibraryPage';
import { SAMPLE_EPUB } from '../fixtures/books';

// Browser isolation test only; does not claim that all server-side egress is audited.
test.use({ serviceWorkers: 'block' });

test('guest EPUB import and reading work without external browser requests', async ({
  page,
  openBook,
  baseURL,
}, testInfo) => {
  if (!baseURL) throw new Error('Missing baseURL');
  const origin = new URL(baseURL).origin;
  const blocked = new Set<string>();
  const writes = new Set<string>();
  await page.context().route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      if (url.origin !== origin) {
        blocked.add(url.origin);
        await route.abort('blockedbyclient');
        return;
      }
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) {
        writes.add(request.method() + ' ' + url.pathname);
        await route.abort('blockedbyclient');
        return;
      }
    }
    await route.continue();
  });
  try {
    const reader = await openBook(SAMPLE_EPUB);
    await expect(reader.viewer).toBeVisible();
    const before = await reader.readingProgress();
    await reader.openTocChapter(6);
    await expect.poll(() => reader.readingProgress()).toBeGreaterThan(before);
    const library = new LibraryPage(page);
    await library.goto();
    await expect(library.bookCards()).toHaveCount(1);
    await page.reload();
    await expect(library.bookCards()).toHaveCount(1);
    await library.openFirstBook();
    await reader.waitForReady();
    await expect(reader.viewer).toBeVisible();
  } finally {
    await testInfo.attach('blocked-network-attempts.json', {
      body: JSON.stringify(
        { externalOrigins: [...blocked].sort(), sameOriginWrites: [...writes].sort() },
        null,
        2,
      ),
      contentType: 'application/json',
    });
  }
});
