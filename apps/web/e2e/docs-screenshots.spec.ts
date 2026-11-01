import { readFileSync, writeFileSync } from 'node:fs';
import { type Locator, type Page } from '@playwright/test';
import { animationsSettled, expect, pageXY, SAMPLES, test } from './fixtures';

// Generates the screenshots of the /docs pages (docs/content/images) from the real app, so the pictures show
// exactly what ships. It is not a test: it runs only when asked, with
//   pnpm docs:screenshots
// which builds the app first. Re-run it after a UI change that the pictures show, and commit the images and
// images.json together. Each picture is encoded as WebP by Chromium itself, so no image tool is needed.

test.skip(
  ({ browserName }) => browserName !== 'chromium' || process.env.DOCS_SCREENSHOTS !== '1',
  'generator: run with pnpm docs:screenshots',
);
test.describe.configure({ mode: 'serial' });

const OUT = new URL('../../../docs/content/images/', import.meta.url);
const MANIFEST = new URL('images.json', OUT);
/** WebP quality: UI text stays sharp at 0.85 while a laptop-window picture stays well under 100 kB. */
const QUALITY = 0.85;
const VIEWPORT = { width: 1366, height: 768 } as const;

type Vec2 = readonly [number, number];
interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

test.use({
  viewport: VIEWPORT,
  deviceScaleFactor: 1,
  // Same as the visual tests: text rasterises the same on every machine, so a re-run changes only what changed.
  launchOptions: { args: ['--font-render-hinting=none', '--disable-font-subpixel-positioning'] },
  // Annotation badges are inline-styled elements the app's CSP would refuse.
  bypassCSP: true,
});

type Dock = 'closed' | 'open' | 'tall';

/** Sets the Data dock before the app starts: closed for canvas pictures, tall for table, fit and calculator. */
async function withDock(page: Page, dock: Dock): Promise<void> {
  const prefs = { open: dock !== 'closed', height: dock === 'tall' ? 360 : 220 };
  await page.addInitScript((value) => {
    localStorage.setItem('curve-digitizer:dock', value);
  }, JSON.stringify(prefs));
}

function ops(sample: string): { id: string; start?: Vec2; end?: Vec2; pick?: Vec2 }[] {
  const json = JSON.parse(readFileSync(new URL(`${sample}/ops.json`, SAMPLES), 'utf8')) as {
    ops: { id: string; start?: Vec2; end?: Vec2; pick?: Vec2 }[];
  };
  return json.ops;
}

function op(sample: string, id: string) {
  const found = ops(sample).find((o) => o.id === id);
  if (!found) throw new Error(`${sample} has no op ${id}`);
  return found;
}

const graphCanvas = (page: Page) => page.getByRole('application', { name: /^Graph image:/ });
const dock = (page: Page) => page.getByRole('region', { name: 'Data dock' });
const inspector = (page: Page) => page.getByRole('complementary', { name: 'Inspector' });

async function clickImage(page: Page, px: Vec2): Promise<void> {
  const [x, y] = await pageXY(page, px);
  await page.mouse.click(x, y);
}

async function openSample(page: Page, title: string, dock: Dock = 'closed'): Promise<void> {
  await withDock(page, dock);
  await page.goto('/');
  await page.getByRole('button', { name: `Open the ${title} sample` }).click();
  await expect(graphCanvas(page)).toHaveAttribute('data-state', 'ready');
}

/** Traces Pump A of the pump sample and adds the points, as a user would with T. */
async function tracePumpA(page: Page): Promise<void> {
  const trace = op('vector-clean', 'trace-d1');
  await page.keyboard.press('t');
  await clickImage(page, trace.start ?? [0, 0]);
  await clickImage(page, trace.end ?? [0, 0]);
  const panel = page.getByRole('region', { name: 'Guided trace' });
  await expect(panel.getByText(/^Traced\./)).toBeVisible({ timeout: 15_000 });
}

/** Adds the traced points of Pump A, spaced out so each point (and each table row) is easy to see. */
async function addTracedPoints(page: Page): Promise<void> {
  const panel = page.getByRole('region', { name: 'Guided trace' });
  await panel.getByRole('spinbutton', { name: 'Point spacing (px)' }).fill('40');
  await panel.getByRole('spinbutton', { name: 'Point spacing (px)' }).press('Tab');
  await panel.getByRole('button', { name: /^Add \d+ points to Pump A$/ }).click();
}

/** Scrolls the inspector so a panel starts at its top. */
async function inspectorAt(panel: Locator): Promise<void> {
  await panel.evaluate((el) => {
    el.scrollIntoView({ block: 'start' });
  });
}

/** The canvas and the inspector beside it, as tall as the canvas. */
async function canvasAndInspector(page: Page): Promise<Box> {
  const canvas = await boxOf(page.getByRole('main', { name: 'Canvas' }));
  const side = await boxOf(inspector(page));
  return { x: canvas.x, y: canvas.y, width: side.x + side.width - canvas.x, height: canvas.height };
}

function union(boxes: readonly Box[], pad = 0): Box {
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const right = Math.min(VIEWPORT.width, Math.max(...boxes.map((b) => b.x + b.width)) + pad);
  const bottom = Math.min(VIEWPORT.height, Math.max(...boxes.map((b) => b.y + b.height)) + pad);
  return { x, y, width: right - x, height: bottom - y };
}

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error(`${String(locator)} is not laid out`);
  return box;
}

/** Numbered badges over parts of the window, explained by a list under the picture in the docs page. */
async function annotate(page: Page, marks: readonly { readonly at: Vec2 }[]): Promise<void> {
  await page.evaluate(
    (points) => {
      const layer = document.createElement('div');
      layer.dataset.docsAnnotations = '';
      Object.assign(layer.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '100000' });
      points.forEach(([x, y], i) => {
        const badge = document.createElement('div');
        badge.textContent = String(i + 1);
        Object.assign(badge.style, {
          position: 'absolute',
          left: `${String(x - 14)}px`,
          top: `${String(y - 14)}px`,
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          // Fluent's brand blue, as the numbered list under the picture in the docs.
          background: '#0f6cbd',
          color: '#fff',
          font: '600 15px/28px "Segoe UI", Inter, "Liberation Sans", sans-serif',
          textAlign: 'center',
          boxShadow: '0 0 0 3px #fff, 0 2px 6px rgba(0,0,0,.35)',
        });
        layer.append(badge);
      });
      document.body.append(layer);
    },
    marks.map((m) => m.at),
  );
}

async function save(page: Page, name: string, clip?: Box): Promise<void> {
  await page.mouse.move(0, 0);
  // No focus ring in the picture.
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await animationsSettled(page);
  const png = await page.screenshot({ ...(clip ? { clip } : {}), animations: 'disabled', caret: 'hide' });
  // Encode in a blank page: its own document, so the app's CSP and styles play no part.
  const encoder = await page.context().newPage();
  const { base64, width, height } = await encoder.evaluate(
    async ({ png, quality }) => {
      const blob = await (await fetch(`data:image/png;base64,${png}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
      const webp = await canvas.convertToBlob({ type: 'image/webp', quality });
      const bytes = new Uint8Array(await webp.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      return { base64: btoa(binary), width: bitmap.width, height: bitmap.height };
    },
    { png: png.toString('base64'), quality: QUALITY },
  );
  await encoder.close();
  writeFileSync(new URL(`${name}.webp`, OUT), Buffer.from(base64, 'base64'));
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as Record<
    string,
    { width: number; height: number }
  >;
  manifest[`${name}.webp`] = { width, height };
  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
}

test('home screen: samples', async ({ page }) => {
  await page.goto('/');
  const samples = page.getByRole('list', { name: 'Samples' });
  await samples.scrollIntoViewIfNeeded();
  await expect(samples.locator('img').first()).toBeVisible();
  for (const img of await samples.locator('img').all()) {
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0))
      .toBe(true);
  }
  const heading = page.getByRole('heading', { name: 'Try a sample' });
  await save(page, 'home-samples', union([await boxOf(heading), await boxOf(samples)], 16));
});

test('workspace overview', async ({ page }) => {
  await openSample(page, 'Pump curves', 'open');
  await tracePumpA(page);
  await addTracedPoints(page);
  await page.keyboard.press('v');
  const sidebar = await boxOf(page.getByRole('complementary', { name: 'Project and pages' }));
  const rail = await boxOf(page.getByRole('toolbar', { name: 'Canvas tools' }));
  const canvas = await boxOf(page.getByRole('main', { name: 'Canvas' }));
  const side = await boxOf(inspector(page));
  const data = await boxOf(dock(page));
  const guide = await boxOf(page.getByRole('region', { name: 'Getting started' }));
  await annotate(page, [
    { at: [sidebar.x + sidebar.width - 28, sidebar.y + 24] },
    { at: [rail.x + rail.width + 22, rail.y + 108] },
    { at: [canvas.x + 36, canvas.y + 36] },
    { at: [side.x + side.width - 28, side.y + 24] },
    { at: [data.x + data.width - 72, data.y + 24] },
    { at: [guide.x + 150, guide.y + 20] },
  ]);
  await save(page, 'workspace');
});

test('crop a PDF page', async ({ page }) => {
  await page.goto('/');
  const pdf = new URL('../../../packages/pdf/fixtures/chart.pdf', import.meta.url).pathname;
  await page.getByTestId('open-file-input').first().setInputFiles(pdf);
  await page
    .getByRole('list', { name: 'Pages of chart.pdf' })
    .getByRole('button', { name: 'Page 1 of chart.pdf' })
    .click();
  const view = page.getByTestId('pdf-page');
  await expect(view).toBeVisible();
  await expect(view.locator('[data-ready="true"], canvas, img').first()).toBeVisible();
  const box = await boxOf(view);
  // Around the chart of the fixture page, axis labels included.
  await page.mouse.move(box.x + box.width * 0.08, box.y + box.height * 0.06);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 8 });
  await page.mouse.move(box.x + box.width * 0.93, box.y + box.height * 0.55, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByTestId('crop-rect')).toBeVisible();
  await save(page, 'crop');
});

test('calibration', async ({ page }) => {
  await openSample(page, 'Pump curves');
  await page.keyboard.press('c');
  const calibration = page.getByRole('region', { name: 'Calibration' });
  await expect(calibration.getByTestId('calibration-status')).toHaveText('Calibrated');
  await inspectorAt(calibration);
  await save(page, 'calibration', await canvasAndInspector(page));
});

test('guided trace', async ({ page }) => {
  await openSample(page, 'Pump curves');
  await tracePumpA(page);
  const panel = page.getByRole('region', { name: 'Guided trace' });
  await inspectorAt(panel);
  await save(page, 'guided-trace', await canvasAndInspector(page));
});

test('colour mask', async ({ page }) => {
  await openSample(page, 'Pump curves');
  const mask = op('vector-clean', 'mask-d2');
  await page.keyboard.press('m');
  await clickImage(page, mask.pick ?? [0, 0]);
  const panel = page.getByRole('region', { name: 'Colour mask' });
  await expect(panel.getByRole('list', { name: 'Curves found' }).getByRole('checkbox').first()).toBeVisible({
    timeout: 15_000,
  });
  await inspectorAt(panel);
  await save(page, 'colour-mask', await canvasAndInspector(page));
});

test('x-step', async ({ page }) => {
  await openSample(page, 'Pump curves');
  const panel = page.getByRole('region', { name: 'X-step' });
  await panel.getByRole('textbox', { name: 'From' }).fill('10');
  await panel.getByRole('textbox', { name: 'To' }).fill('90');
  await panel.getByRole('textbox', { name: 'Step' }).fill('10');
  await panel.getByRole('button', { name: 'X-step (X)' }).click();
  const xstep = op('vector-clean', 'xstep-d1');
  await clickImage(page, xstep.start ?? [0, 0]);
  await expect(panel.getByRole('status')).toHaveText(/\d+ points\./, { timeout: 15_000 });
  await inspectorAt(panel);
  await save(page, 'x-step', await canvasAndInspector(page));
});

test('pre-processing', async ({ page }) => {
  await openSample(page, 'Allowable stress (1970s scan)');
  const panel = page.getByRole('region', { name: 'Pre-processing' });
  await panel.getByRole('button', { name: 'Enhance for tracing' }).click();
  await expect(panel.getByRole('switch', { name: 'Show processed image' })).toBeChecked();
  await expect(graphCanvas(page)).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await inspectorAt(panel);
  await save(page, 'preprocessing', await canvasAndInspector(page));
});

test('data table', async ({ page }) => {
  await openSample(page, 'Pump curves', 'tall');
  await tracePumpA(page);
  await addTracedPoints(page);
  await page.keyboard.press('v');
  await save(page, 'data-table', await boxOf(dock(page)));
});

test('fitting', async ({ page }) => {
  await openSample(page, 'Pump curves', 'tall');
  await tracePumpA(page);
  await addTracedPoints(page);
  await dock(page).getByRole('tab', { name: 'Fit' }).click();
  await dock(page).getByRole('button', { name: 'Recommend fits' }).click();
  const list = dock(page).getByRole('radiogroup', { name: 'Recommended fits' });
  await expect(list.getByRole('radio')).toHaveCount(3, { timeout: 15_000 });
  await save(page, 'fitting', await boxOf(dock(page)));
  await dock(page).getByRole('button', { name: 'Use this fit' }).click();
  await dock(page).getByRole('button', { name: 'Code' }).click();
  const dialog = page.getByRole('dialog', { name: 'Code for Pump A' });
  await expect(dialog.getByRole('region', { name: 'Python code' })).toBeVisible();
  await save(page, 'fit-code', await boxOf(dialog));
});

test('calculator', async ({ page }) => {
  await openSample(page, 'Pump curves', 'tall');
  await tracePumpA(page);
  await addTracedPoints(page);
  // Pump B as well, so the calculator compares two curves.
  const trace = op('vector-clean', 'trace-d2');
  await page.getByRole('button', { name: /^Pump B/ }).click();
  await page.keyboard.press('t');
  await clickImage(page, trace.start ?? [0, 0]);
  await clickImage(page, trace.end ?? [0, 0]);
  const panel = page.getByRole('region', { name: 'Guided trace' });
  await expect(panel.getByText(/^Traced\./)).toBeVisible({ timeout: 15_000 });
  await panel.getByRole('spinbutton', { name: 'Point spacing (px)' }).fill('40');
  await panel.getByRole('spinbutton', { name: 'Point spacing (px)' }).press('Tab');
  await panel.getByRole('button', { name: /^Add \d+ points to Pump B$/ }).click();
  await page.keyboard.press('v');
  await dock(page).getByRole('tab', { name: 'Calculator' }).click();
  await dock(page).getByRole('textbox', { name: 'X values (m³/h)' }).fill('20, 40, 60, 80');
  await dock(page).getByRole('checkbox', { name: 'Compare' }).check();
  await expect(dock(page).getByRole('table', { name: 'Calculated values' })).toBeVisible();
  await save(page, 'calculator', await boxOf(dock(page)));
});

test('export menu', async ({ page }) => {
  await openSample(page, 'Pump curves');
  await page.getByRole('button', { name: 'Export' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem').first()).toBeVisible();
  const sidebar = await boxOf(page.getByRole('complementary', { name: 'Project and pages' }));
  const box = union([sidebar, await boxOf(menu)], 8);
  await save(page, 'export', { ...box, height: Math.min(box.height, 360) });
});

test('keyboard shortcuts', async ({ page }) => {
  await openSample(page, 'Pump curves');
  await page.mouse.move(0, 0);
  await page.keyboard.press('?');
  const dialog = page.getByRole('dialog', { name: /shortcuts/i });
  await expect(dialog).toBeVisible();
  await save(page, 'shortcuts', await boxOf(dialog));
});
