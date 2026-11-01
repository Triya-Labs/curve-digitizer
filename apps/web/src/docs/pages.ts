import { Marked, type Token, type Tokens } from 'marked';
import imageSizes from '../../../../docs/content/images/images.json';
import { docsHref } from './route';

// The user docs are the Markdown files in docs/content, bundled at build time (PRD §4.11: a static /docs route
// rendered from Markdown in the repo). They link to each other as `page.md` so they also read well on GitHub.

const sources = import.meta.glob<string>('../../../../docs/content/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

export interface DocPage {
  readonly slug: string;
  readonly title: string;
  readonly markdown: string;
}

/** Reading order of the navigation; pages not listed follow alphabetically. README is for contributors. */
const ORDER = [
  'getting-started',
  'pdf-and-images',
  'calibration',
  'digitizing',
  'preprocessing',
  'data-table',
  'fitting',
  'calculator',
  'export',
  'projects',
  'keyboard-shortcuts',
  'roadmap',
];
const HIDDEN = new Set(['README']);

function rank(slug: string): number {
  const i = ORDER.indexOf(slug);
  return i === -1 ? ORDER.length : i;
}

export const DOC_PAGES: readonly DocPage[] = Object.entries(sources)
  .map(([path, markdown]) => {
    const slug = path.slice(path.lastIndexOf('/') + 1, -'.md'.length);
    const title = /^# (.+)$/m.exec(markdown)?.[1]?.trim() ?? slug;
    return { slug, title, markdown };
  })
  .filter((page) => !HIDDEN.has(page.slug))
  .sort((a, b) => rank(a.slug) - rank(b.slug) || a.slug.localeCompare(b.slug));

/** The page for a slug; the docs index ('') is the first page. */
export function docPage(slug: string): DocPage | null {
  if (slug === '') return DOC_PAGES[0] ?? null;
  return DOC_PAGES.find((page) => page.slug === slug) ?? null;
}

/** The page before and after a page in reading order, for the links at the foot of each page. */
export function adjacentPages(slug: string): { previous: DocPage | null; next: DocPage | null } {
  const i = DOC_PAGES.findIndex((page) => page.slug === slug);
  if (i === -1) return { previous: null, next: null };
  return { previous: DOC_PAGES[i - 1] ?? null, next: DOC_PAGES[i + 1] ?? null };
}

// Screenshots of the app (docs/content/images, made by `pnpm docs:screenshots`). Pages refer to them as
// `images/<file>` so they also show on GitHub; images.json gives each one's size, so a page does not jump while
// the lazily loaded pictures arrive.
const imageUrls = import.meta.glob<string>('../../../../docs/content/images/*.webp', {
  query: '?url',
  import: 'default',
  eager: true,
});

export interface DocImage {
  readonly url: string;
  readonly width: number;
  readonly height: number;
}

const sizes: Readonly<Record<string, { readonly width: number; readonly height: number } | undefined>> =
  imageSizes;

export const DOC_IMAGES: Readonly<Record<string, DocImage>> = Object.fromEntries(
  Object.entries(imageUrls).map(([path, url]) => {
    const file = path.slice(path.lastIndexOf('/') + 1);
    const size = sizes[file];
    if (!size) throw new Error(`docs/content/images/images.json has no size for ${file}`);
    return [file, { url, ...size }];
  }),
);

const PAGE_LINK = /^([a-z0-9-]+)\.md(#.*)?$/;
const IMAGE_LINK = /^images\/([^/]+)$/;

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function docImage(href: string): DocImage {
  const file = IMAGE_LINK.exec(href)?.[1];
  const image = file === undefined ? undefined : DOC_IMAGES[file];
  if (!image) throw new Error(`Docs image ${href} is not in docs/content/images`);
  return image;
}

/**
 * A screenshot as a figure: the image is a button that opens it full size (DocsApp listens for `data-zoom`),
 * and the Markdown title becomes the caption.
 */
function figure(token: Tokens.Image): string {
  const image = docImage(token.href);
  const alt = escapeHtml(token.text);
  const caption = token.title ? `<figcaption>${escapeHtml(token.title)}</figcaption>` : '';
  return (
    `<figure><button type="button" data-zoom aria-label="Enlarge: ${alt}">` +
    `<img src="${image.url}" alt="${alt}" width="${String(image.width)}" height="${String(image.height)}" ` +
    `loading="lazy" decoding="async"></button>${caption}</figure>\n`
  );
}

const marked = new Marked({
  gfm: true,
  walkTokens(token) {
    if (token.type !== 'link') return;
    // Token's generic member (any fields) defeats narrowing on `type`.
    const link = token as Tokens.Link;
    const page = PAGE_LINK.exec(link.href);
    if (page?.[1] !== undefined) link.href = docsHref(page[1]) + (page[2] ?? '');
  },
  renderer: {
    paragraph({ tokens }) {
      // An image on its own is a figure, which a <p> may not hold.
      const only = tokens.length === 1 ? tokens[0] : undefined;
      if (only?.type === 'image') return figure(only as Tokens.Image);
      return false;
    },
    image(token) {
      const image = docImage(token.href);
      return `<img src="${image.url}" alt="${escapeHtml(token.text)}" width="${String(image.width)}" height="${String(image.height)}" loading="lazy">`;
    },
  },
});

/** GitHub's alert kinds (`> [!TIP]`), shown as callouts with an icon. GitHub renders the same Markdown alike. */
export const CALLOUTS = ['note', 'tip', 'important', 'warning', 'caution'] as const;
export type Callout = (typeof CALLOUTS)[number];

/** Visual parts placed by an HTML comment (`<!-- docs:workflow -->`), which GitHub does not show. */
export const WIDGETS = ['workflow', 'tools'] as const;
export type Widget = (typeof WIDGETS)[number];

export type DocBlock =
  | { readonly kind: 'html'; readonly html: string }
  | { readonly kind: 'callout'; readonly callout: Callout; readonly html: string }
  | { readonly kind: 'widget'; readonly widget: Widget };

const ALERT = /^\[!([A-Z]+)\][ \t]*(?:\n|$)/;
const WIDGET = /^<!--\s*docs:([a-z-]+)\s*-->$/;

function isMember<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value);
}

function parse(markdown: string): string {
  return marked.parse(markdown, { async: false });
}

/**
 * A page as blocks of HTML, callouts and widgets, in order. Only the bundled pages are rendered, so their inline
 * HTML (`<kbd>`) is trusted.
 */
export function docBlocks(markdown: string): DocBlock[] {
  const blocks: DocBlock[] = [];
  let pending = '';
  const flush = () => {
    const html = pending.trim() === '' ? '' : parse(pending);
    if (html !== '') blocks.push({ kind: 'html', html });
    pending = '';
  };
  for (const token of marked.lexer(markdown) as Token[]) {
    if (token.type === 'blockquote') {
      const quote = token as Tokens.Blockquote;
      const alert = ALERT.exec(quote.text);
      const callout = alert?.[1]?.toLowerCase() ?? '';
      if (alert && isMember(CALLOUTS, callout)) {
        flush();
        blocks.push({ kind: 'callout', callout, html: parse(quote.text.slice(alert[0].length)) });
        continue;
      }
    }
    if (token.type === 'html') {
      const widget = WIDGET.exec((token as Tokens.HTML).text.trim())?.[1];
      if (widget !== undefined) {
        if (!isMember(WIDGETS, widget)) throw new Error(`Unknown docs widget "${widget}"`);
        flush();
        blocks.push({ kind: 'widget', widget });
        continue;
      }
    }
    pending += token.raw;
  }
  flush();
  return blocks;
}

/** A page's HTML: callouts as asides, widgets left out. For tests and checks over the whole text. */
export function renderDoc(markdown: string): string {
  return docBlocks(markdown)
    .map((block) => {
      if (block.kind === 'html') return block.html;
      if (block.kind === 'callout') return `<aside data-callout="${block.callout}">${block.html}</aside>`;
      return '';
    })
    .join('');
}
