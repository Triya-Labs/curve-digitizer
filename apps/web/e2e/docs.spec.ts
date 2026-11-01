import { type Page } from '@playwright/test';
import { animationsSettled, axe, expect, test } from './fixtures';

// The /docs pages with their visual hints: screenshots of the app (pnpm docs:screenshots), callouts, numbered
// steps, the four-step cards and the tools card.

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const article = (page: Page) => page.getByRole('main').locator('article');

/** Scrolls each screenshot into view (they load lazily) and checks it decoded at its declared size. */
async function expectImagesLoaded(page: Page): Promise<number> {
  const images = await article(page).getByRole('figure').getByRole('img').all();
  for (const image of images) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate((img: HTMLImageElement) =>
          img.complete && String(img.naturalWidth) === img.getAttribute('width')
            ? 'loaded'
            : `${String(img.naturalWidth)} px`,
        ),
      )
      .toBe('loaded');
  }
  return images.length;
}

/** The page never scrolls sideways: only the docs' own panels scroll. */
async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    const main = document.querySelector('main');
    return {
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      main: main ? main.scrollWidth - main.clientWidth : 0,
    };
  });
  expect(overflow).toEqual({ page: 0, main: 0 });
}

test.describe('docs pages', () => {
  test('every page shows its screenshots, loaded from the app itself', async ({ page, baseURL }) => {
    const self = new URL(baseURL ?? '').origin;
    const offSite: string[] = [];
    page.on('request', (request) => {
      if (new URL(request.url()).origin !== self) offSite.push(request.url());
    });
    await page.goto('/docs');
    const links = page.getByRole('navigation', { name: 'Documentation' }).getByRole('link');
    await expect(links).toHaveCount(12);
    const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
    let total = 0;
    for (const href of hrefs) {
      await page.goto(href);
      await expect(page.locator('article h1')).toBeVisible();
      total += await expectImagesLoaded(page);
    }
    expect(total).toBeGreaterThanOrEqual(14);
    expect(offSite).toEqual([]);
  });

  test('Getting started: four step cards, an annotated workspace and callouts, accessible', async ({
    page,
  }) => {
    await page.goto('/docs/getting-started');
    const steps = page.getByRole('list', { name: 'The four steps' }).getByRole('link');
    await expect(steps).toHaveCount(4);
    await expect(page.getByRole('note', { name: 'Note' })).toContainText('Chromium');
    await expect(page.getByRole('note', { name: 'Tip' })).toContainText('Ctrl+Z');
    await expect(page.getByRole('img', { name: /six numbered badges/ })).toBeVisible();
    // The current page's link keeps its contrast under the pointer too.
    await page
      .getByRole('navigation', { name: 'Documentation' })
      .getByRole('link', { name: 'Getting started' })
      .hover();
    expect((await axe(page).withTags(WCAG_AA).analyze()).violations).toEqual([]);

    await steps.filter({ hasText: 'Calibrate' }).click();
    await expect(page).toHaveURL(/\/docs\/calibration$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Calibration' })).toBeVisible();
  });

  test('a screenshot opens full size and closes with Escape', async ({ page }) => {
    await page.goto('/docs/calibration');
    const figure = page.getByRole('figure').first();
    const small = await figure.getByRole('img').boundingBox();
    await figure.getByRole('button', { name: /^Enlarge: / }).click();
    const dialog = page.getByRole('dialog', { name: /calibration clicks/ });
    await expect(dialog).toBeVisible();
    await animationsSettled(page);
    const large = await dialog.getByRole('img').boundingBox();
    expect(large?.width ?? 0).toBeGreaterThan(small?.width ?? Infinity);
    expect((await axe(page).withTags(WCAG_AA).analyze()).violations).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(figure.getByRole('button', { name: /^Enlarge: / })).toBeFocused();
  });

  test('Digitizing points shows each tool with its key; previous and next link the pages in order', async ({
    page,
  }) => {
    await page.goto('/docs/digitizing');
    const tools = page.getByRole('list', { name: 'Tools' }).getByRole('listitem');
    await expect(tools).toHaveCount(7);
    await expect(tools.first()).toContainText('SelectV');
    expect((await axe(page).withTags(WCAG_AA).analyze()).violations).toEqual([]);

    const pager = page.getByRole('navigation', { name: 'Previous and next page' });
    await pager.getByRole('link', { name: /Next/ }).click();
    await expect(page).toHaveURL(/\/docs\/preprocessing$/);
    await page
      .getByRole('navigation', { name: 'Previous and next page' })
      .getByRole('link', { name: /Previous/ })
      .click();
    await expect(page).toHaveURL(/\/docs\/digitizing$/);
  });

  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 768, height: 1024 },
  ]) {
    // "x", not "×": the title names the WebKit profile folder, and WebKit cannot parse a non-ASCII path.
    test(`fits a ${String(viewport.width)}x${String(viewport.height)} window`, async ({ page }) => {
      await page.setViewportSize(viewport);
      for (const slug of ['getting-started', 'digitizing', 'fitting']) {
        await page.goto(`/docs/${slug}`);
        await expect(page.locator('article h1')).toBeVisible();
        await expectNoSidewaysScroll(page);
        // Pictures shrink to the column; none is wider than the text.
        const articleBox = await article(page).boundingBox();
        for (const image of await article(page).getByRole('figure').getByRole('img').all()) {
          const box = await image.boundingBox();
          expect(box?.width ?? 0).toBeLessThanOrEqual((articleBox?.width ?? 0) + 0.5);
        }
      }
    });
  }
});
