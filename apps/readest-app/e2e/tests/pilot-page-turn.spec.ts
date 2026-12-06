import { expect, test } from '../fixtures/base';

for (const style of ['slide', 'curl']) {
  test(`renders the ${style} effect when a page turns`, async ({ openBook, page }) => {
    const reader = await openBook();
    await reader.openTocChapter(6);
    await expect.poll(() => reader.locationFraction()).toBeGreaterThan(0);
    await reader.openSettings();
    await page.locator('[data-tab="Control"]').click();
    const animation = page.getByRole('combobox', { name: 'Animation Style' });
    const drawingToggle = page.getByRole('checkbox', { name: 'Paging Animation' });
    if (!(await drawingToggle.isChecked())) await drawingToggle.check();
    await animation.selectOption(style);
    await page.keyboard.press('Escape');
    await expect(animation).toBeHidden();

    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        const effect = ['slide', 'curl'].find((style) =>
          document.documentElement.classList.contains(`foliate-vt-${style}`),
        );
        const transition = start(update);
        if (effect) {
          void transition.ready
            .then(() => {
              document.documentElement.dataset['testedTurnEffect'] = effect;
            })
            .catch(() => {});
        }
        return transition;
      };
    });

    const before = await reader.locationFraction();
    if (style === 'slide') {
      await reader.nextPage();
    } else {
      await reader.footerBar.getByRole('button', { name: 'Next Page', exact: true }).click();
    }
    await expect(page.locator('html')).toHaveAttribute('data-tested-turn-effect', style);
    await expect.poll(() => reader.locationFraction()).toBeGreaterThan(before);
  });
}
