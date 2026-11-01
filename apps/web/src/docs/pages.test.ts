import { describe, expect, it } from 'vitest';
import { SHORTCUT_GROUPS } from '../help/shortcuts';
import { adjacentPages, DOC_IMAGES, DOC_PAGES, docBlocks, docPage, renderDoc } from './pages';
import { docsSlug } from './route';

describe('docsSlug', () => {
  it('reads the docs index and pages from the path', () => {
    expect(docsSlug('/docs')).toBe('');
    expect(docsSlug('/docs/')).toBe('');
    expect(docsSlug('/docs/calibration')).toBe('calibration');
    expect(docsSlug('/docs/calibration/')).toBe('calibration');
  });

  it('is null outside /docs', () => {
    expect(docsSlug('/')).toBeNull();
    expect(docsSlug('/docsearch')).toBeNull();
  });
});

describe('docs pages', () => {
  it('has every page, in reading order, titled by its first heading', () => {
    expect(DOC_PAGES.map((p) => [p.slug, p.title])).toEqual([
      ['getting-started', 'Getting started'],
      ['pdf-and-images', 'PDFs and images'],
      ['calibration', 'Calibration'],
      ['digitizing', 'Digitizing points'],
      ['preprocessing', 'Pre-processing'],
      ['data-table', 'The data table'],
      ['fitting', 'Fitting curves'],
      ['calculator', 'Calculator and comparing curves'],
      ['export', 'Exporting'],
      ['projects', 'Projects, autosave and .cdz files'],
      ['keyboard-shortcuts', 'Keyboard shortcuts'],
      ['roadmap', 'Roadmap'],
    ]);
  });

  it('opens the first page at the docs index and nothing for an unknown slug', () => {
    expect(docPage('')?.slug).toBe('getting-started');
    expect(docPage('README')).toBeNull();
    expect(docPage('nope')).toBeNull();
  });

  it('turns links between pages into /docs routes, and every one resolves', () => {
    for (const page of DOC_PAGES) {
      const html = renderDoc(page.markdown);
      expect(html, page.slug).not.toMatch(/href="[^"]*\.md/);
      for (const [, slug] of html.matchAll(/href="\/docs\/([^"#]+)/g)) {
        expect(docPage(slug ?? ''), `${page.slug} links to ${String(slug)}`).not.toBeNull();
      }
    }
    expect(renderDoc('[x](calibration.md#axes)')).toContain('href="/docs/calibration#axes"');
    expect(renderDoc('[x](https://example.com/a.md)')).toContain('href="https://example.com/a.md"');
  });

  it('lists every shortcut of the cheat sheet on the keyboard page (U2)', () => {
    const html = renderDoc(docPage('keyboard-shortcuts')?.markdown ?? '');
    const rows = [...html.matchAll(/<tr>\s*<td>(.*?)<\/td>\s*<td>(.*?)<\/td>/gs)].map(([, keys, action]) => ({
      keys: [...(keys ?? '').matchAll(/<kbd>(.*?)<\/kbd>/g)].map((k) => k[1]),
      action,
    }));
    const expected = SHORTCUT_GROUPS.flatMap((g) =>
      g.shortcuts.map((s) => ({ keys: [...s.keys], action: s.action })),
    );
    expect(rows).toEqual(expected);
    for (const group of SHORTCUT_GROUPS) expect(html).toContain(`<h2>${group.title}</h2>`);
  });
});

// jsdom gives import.meta.url an http: scheme, so the folder is found from this file's directory.
describe('docs images', () => {
  // File sizes and headers are checked in scripts/docs-images.test.ts, which can read the files.
  const files = Object.keys(DOC_IMAGES);
  const referenced = DOC_PAGES.flatMap((page) =>
    [...page.markdown.matchAll(/!\[([^\]]*)\]\(images\/([^ )]+)/g)].map(([, alt, file]) => ({
      page,
      alt,
      file,
    })),
  );

  it('renders an image alone in a paragraph as a figure with its size, caption and an enlarge button', () => {
    const name = files[0] ?? '';
    const html = renderDoc(`![The whole window](images/${name} "What each part is for")`);
    const image = DOC_IMAGES[name];
    expect(image).toBeDefined();
    expect(html).not.toContain('<p>');
    expect(html).toMatch(/^<figure[^>]*>/);
    expect(html).toContain(`src="${image?.url ?? ''}"`);
    expect(html).toContain(`width="${String(image?.width)}" height="${String(image?.height)}"`);
    expect(html).toContain('alt="The whole window"');
    expect(html).toContain('loading="lazy"');
    expect(html).toContain('<figcaption>What each part is for</figcaption>');
    expect(html).toMatch(/<button type="button" data-zoom[^>]*aria-label="Enlarge: The whole window"/);
  });

  it('refuses an image that is not in docs/content/images', () => {
    expect(() => renderDoc('![x](images/nope.webp)')).toThrow(/nope\.webp/);
  });

  it('has screenshots', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it('has every referenced image, with alt text, and no unused ones', () => {
    for (const { page, alt, file } of referenced) {
      expect(alt?.trim(), `${page.slug}: ${String(file)}`).not.toBe('');
      expect(files, page.slug).toContain(file);
    }
    expect(new Set(referenced.map((r) => r.file))).toEqual(new Set(files));
    for (const page of DOC_PAGES) expect(() => renderDoc(page.markdown), page.slug).not.toThrow();
  });
});

describe('docBlocks', () => {
  it('turns GitHub alerts into callouts, with links rewritten inside', () => {
    expect(docBlocks('Intro.\n\n> [!TIP]\n> Use **far** ticks. See [x](calibration.md).\n\nAfter.')).toEqual([
      { kind: 'html', html: '<p>Intro.</p>\n' },
      {
        kind: 'callout',
        callout: 'tip',
        html: '<p>Use <strong>far</strong> ticks. See <a href="/docs/calibration">x</a>.</p>\n',
      },
      { kind: 'html', html: '<p>After.</p>\n' },
    ]);
    for (const callout of ['note', 'tip', 'important', 'warning', 'caution'] as const) {
      expect(docBlocks(`> [!${callout.toUpperCase()}]\n> Text`)).toEqual([
        { kind: 'callout', callout, html: '<p>Text</p>\n' },
      ]);
    }
  });

  it('keeps a plain quote a quote', () => {
    expect(docBlocks('> Just a quote')).toEqual([
      { kind: 'html', html: '<blockquote>\n<p>Just a quote</p>\n</blockquote>\n' },
    ]);
  });

  it('places a widget where its comment is, and refuses an unknown one', () => {
    expect(docBlocks('A\n\n<!-- docs:workflow -->\n\nB')).toEqual([
      { kind: 'html', html: '<p>A</p>\n' },
      { kind: 'widget', widget: 'workflow' },
      { kind: 'html', html: '<p>B</p>\n' },
    ]);
    expect(docBlocks('<!-- docs:tools -->')).toEqual([{ kind: 'widget', widget: 'tools' }]);
    expect(() => docBlocks('<!-- docs:nope -->')).toThrow(/nope/);
  });

  it('renders callouts as asides in the page HTML', () => {
    expect(renderDoc('> [!WARNING]\n> Careful')).toBe(
      '<aside data-callout="warning"><p>Careful</p>\n</aside>',
    );
  });
});

describe('adjacentPages', () => {
  it('gives the pages before and after in reading order', () => {
    expect(adjacentPages('getting-started')).toEqual({ previous: null, next: DOC_PAGES[1] });
    expect(adjacentPages('calibration')).toEqual({ previous: DOC_PAGES[1], next: DOC_PAGES[3] });
    expect(adjacentPages('roadmap')).toEqual({ previous: DOC_PAGES[DOC_PAGES.length - 2], next: null });
    expect(adjacentPages('nope')).toEqual({ previous: null, next: null });
  });
});
