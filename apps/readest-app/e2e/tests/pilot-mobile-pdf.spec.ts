import { writeFile } from 'node:fs/promises';
import { expect, test } from '../fixtures/base';

// Synthetic PDF fixture: no personal or copyrighted books are used.
function makePilotPdf(): Buffer {
  const stream = 'BT /F1 24 Tf 72 720 Td (AI eBook Reader Pilot) Tj ET\n';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [3 0 R] >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}endstream`,
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, 'ascii');
}

test.describe('AI eBook Reader mobile pilot', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('imports and renders EPUB in a phone-sized guest session', async ({ openBook, page }) => {
    const reader = await openBook();
    await expect(reader.viewer).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(391);
    const bounds = await reader.viewer.boundingBox();
    expect(bounds).not.toBeNull();
    expect(bounds!.width).toBeLessThanOrEqual(391);
    // Core phone navigation is reachable without a gesture to reveal chrome.
    const toc = page.getByRole('button', { name: 'Table of Contents', exact: true });
    await expect(toc).toBeInViewport();
    await expect(
      reader.footerBar.getByRole('slider', { name: 'Jump to Location' }),
    ).toBeInViewport();
    await page.getByRole('button', { name: 'AI Assistant', exact: true }).tap();
    const assistant = page.getByRole('dialog', { name: 'AI Assistant' });
    await expect(assistant.getByText('Assistant is not connected.')).toBeVisible();
    await assistant.getByRole('button', { name: 'Close' }).tap();
    await toc.tap();
    await expect(reader.sidebar).toBeVisible();
    await reader.tocItems.nth(6).click();
    await expect.poll(() => reader.locationFraction()).toBeGreaterThan(0);
    await expect(reader.viewer).toBeVisible();

    const chapterPosition = await reader.locationFraction();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 328, y: 390 }],
    });
    for (const x of [302, 275, 239, 195, 147, 89, 54]) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: 390 }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => reader.locationFraction()).toBeGreaterThan(chapterPosition);
  });
});

test('imports and opens a synthetic PDF in a guest session', async ({ openBook }, testInfo) => {
  const path = testInfo.outputPath('pilot-sample.pdf');
  await writeFile(path, makePilotPdf());
  const reader = await openBook(path);
  await expect(reader.viewer).toBeVisible();
  await expect
    .poll(
      () =>
        reader.foliateView.evaluate((element) => {
          const view = element as HTMLElement & {
            renderer?: { getContents?: () => { doc?: Document }[] };
          };
          const contents = view.renderer?.getContents?.() ?? [];
          return contents.some(({ doc }) => !!doc?.querySelector('canvas, svg, img'));
        }),
      { timeout: 30_000 },
    )
    .toBe(true);
});

test('hands selected book text to the disconnected assistant and clears it on close', async ({
  page,
  openBook,
}) => {
  const reader = await openBook();
  await reader.selectText();
  await reader.popupTool('AI Assistant').click();

  const assistant = page.getByRole('dialog', { name: 'AI Assistant' });
  await expect(assistant.locator('blockquote')).not.toBeEmpty();
  await expect(assistant.getByRole('status')).toHaveText('Assistant is not connected.');
  await assistant.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: 'AI Assistant', exact: true }).click();
  await expect(assistant.locator('blockquote')).toHaveCount(0);
});
