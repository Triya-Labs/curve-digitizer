import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  FluentProvider,
  Link,
  makeStyles,
  Text,
  tokens,
} from '@fluentui/react-components';
import { ArrowLeftRegular, ArrowRightRegular } from '@fluentui/react-icons';
import { type MouseEvent, useEffect, useMemo, useState } from 'react';
import { DEFAULT_THEME, themes } from '../theme';
import { DocCallout, DocWidget } from './DocWidgets';
import { DOC_GROUPS, DOC_ICONS } from './nav';
import { adjacentPages, docBlocks, docPage, DOC_PAGES, type DocPage } from './pages';
import { docsHref } from './route';

const useStyles = makeStyles({
  shell: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalL,
    flexShrink: 0,
    height: '48px',
    paddingInline: tokens.spacingHorizontalL,
    backgroundColor: tokens.colorNeutralBackground1,
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexGrow: 1,
    margin: 0,
  },
  back: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  body: {
    display: 'flex',
    minHeight: 0,
    flexGrow: 1,
  },
  nav: {
    flexShrink: 0,
    width: '240px',
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalM}`,
    boxSizing: 'border-box',
    overflowY: 'auto',
    backgroundColor: tokens.colorNeutralBackground2,
    borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  group: {
    display: 'block',
    margin: `${tokens.spacingVerticalL} 0 ${tokens.spacingVerticalXS}`,
    paddingInline: tokens.spacingHorizontalS,
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightSemibold,
    letterSpacing: '0.04em',
    textTransform: 'uppercase',
    color: tokens.colorNeutralForeground3,
  },
  navGroup: {
    ':first-child > span': { marginTop: 0 },
  },
  navList: {
    listStyleType: 'none',
    margin: 0,
    padding: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  navLink: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground2,
    textDecorationLine: 'none',
    ':hover': {
      backgroundColor: tokens.colorNeutralBackground2Hover,
      color: tokens.colorNeutralForeground1,
      textDecorationLine: 'none',
    },
    '& svg': { flexShrink: 0, fontSize: '20px' },
  },
  // The darker brand foreground keeps 4.5:1 on the tint, hovered or not (axe, WCAG 1.4.3).
  current: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground2,
    fontWeight: tokens.fontWeightSemibold,
    ':hover': {
      backgroundColor: tokens.colorBrandBackground2,
      color: tokens.colorBrandForeground2,
    },
  },
  main: {
    flexGrow: 1,
    overflowY: 'auto',
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalXXL} ${tokens.spacingVerticalXXXL}`,
  },
  article: {
    maxWidth: '820px',
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase400,
    color: tokens.colorNeutralForeground1,
    '& a': { color: tokens.colorBrandForegroundLink },
    '& h1': {
      display: 'flex',
      alignItems: 'center',
      gap: tokens.spacingHorizontalM,
      fontSize: tokens.fontSizeHero700,
      lineHeight: tokens.lineHeightHero700,
    },
    '& h2': {
      fontSize: tokens.fontSizeBase500,
      marginTop: tokens.spacingVerticalXXL,
      paddingTop: tokens.spacingVerticalL,
      borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke3}`,
    },
    '& code': {
      fontFamily: tokens.fontFamilyMonospace,
      fontSize: tokens.fontSizeBase200,
      padding: `0 ${tokens.spacingHorizontalXS}`,
      borderRadius: tokens.borderRadiusSmall,
      backgroundColor: tokens.colorNeutralBackground3,
    },
    // Keys look like keycaps.
    '& kbd': {
      display: 'inline-block',
      minWidth: '1.4em',
      boxSizing: 'border-box',
      textAlign: 'center',
      fontFamily: tokens.fontFamilyMonospace,
      fontSize: tokens.fontSizeBase200,
      lineHeight: '1.5',
      padding: `0 ${tokens.spacingHorizontalXS}`,
      borderRadius: tokens.borderRadiusMedium,
      border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
      borderBottomWidth: tokens.strokeWidthThick,
      backgroundColor: tokens.colorNeutralBackground1,
      color: tokens.colorNeutralForeground1,
    },
    '& table': { borderCollapse: 'collapse', width: '100%' },
    '& th': { backgroundColor: tokens.colorNeutralBackground3 },
    '& th, & td': {
      textAlign: 'left',
      verticalAlign: 'top',
      padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
      borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
    '& figure': { margin: `${tokens.spacingVerticalL} 0 ${tokens.spacingVerticalXL}` },
    '& figure > button': {
      display: 'block',
      width: '100%',
      padding: 0,
      border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
      borderRadius: tokens.borderRadiusLarge,
      overflow: 'hidden',
      backgroundColor: tokens.colorNeutralBackground1,
      boxShadow: tokens.shadow4,
      cursor: 'zoom-in',
      ':hover': { boxShadow: tokens.shadow16 },
      ':focus-visible': {
        outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
        outlineOffset: '2px',
      },
    },
    '& figure img': { display: 'block', width: '100%', height: 'auto' },
    '& figcaption': {
      marginTop: tokens.spacingVerticalS,
      fontSize: tokens.fontSizeBase200,
      lineHeight: tokens.lineHeightBase200,
      color: tokens.colorNeutralForeground3,
    },
  },
  // The Markdown text. Numbered steps get a numbered badge each; widgets' own lists keep their look.
  prose: {
    '& ol': { listStyleType: 'none', paddingLeft: 0, counterReset: 'step' },
    '& ol > li': {
      position: 'relative',
      minHeight: '26px',
      paddingLeft: '40px',
      marginBottom: tokens.spacingVerticalM,
      counterIncrement: 'step',
    },
    '& ol > li::before': {
      content: 'counter(step)',
      position: 'absolute',
      left: 0,
      top: 0,
      width: '26px',
      height: '26px',
      borderRadius: tokens.borderRadiusCircular,
      backgroundColor: tokens.colorBrandBackground,
      color: tokens.colorNeutralForegroundOnBrand,
      fontSize: tokens.fontSizeBase200,
      fontWeight: tokens.fontWeightSemibold,
      lineHeight: '26px',
      textAlign: 'center',
    },
  },
  pageIcon: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '44px',
    height: '44px',
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontSize: '28px',
  },
  pager: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: tokens.spacingHorizontalM,
    maxWidth: '820px',
    marginTop: tokens.spacingVerticalXXXL,
  },
  pagerLink: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    padding: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    color: tokens.colorNeutralForeground1,
    textDecorationLine: 'none',
    ':hover': { border: `${tokens.strokeWidthThin} solid ${tokens.colorBrandStroke1}` },
    ':focus-visible': {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  pagerNext: {
    gridColumn: 2,
    textAlign: 'right',
    alignItems: 'flex-end',
  },
  pagerLabel: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
  },
  pagerTitle: {
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorBrandForeground1,
  },
  zoomSurface: {
    maxWidth: 'min(1440px, calc(100vw - 48px))',
    width: 'fit-content',
  },
  zoomImage: {
    display: 'block',
    maxWidth: '100%',
    height: 'auto',
    margin: '0 auto',
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
});

export interface DocsAppProps {
  /** From docsSlug: '' for the index. */
  readonly slug: string;
}

const BY_SLUG = new Map(DOC_PAGES.map((p) => [p.slug, p]));

interface Zoomed {
  readonly src: string;
  readonly alt: string;
  readonly caption: string;
  /** The figure's button, which gets focus back when the picture closes. */
  readonly from: HTMLElement;
}

function PageArticle({
  page,
  onZoom,
}: {
  readonly page: DocPage;
  readonly onZoom: (zoomed: Zoomed) => void;
}) {
  const styles = useStyles();
  const blocks = useMemo(() => docBlocks(page.markdown.replace(/^# .+\n/m, '')), [page]);

  // Screenshots are buttons inside the rendered HTML; one listener here opens any of them full size.
  const onClick = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>('button[data-zoom]');
    const img = button?.querySelector('img');
    if (!button || !img) return;
    onZoom({
      src: img.getAttribute('src') ?? '',
      alt: img.alt,
      caption: button.closest('figure')?.querySelector('figcaption')?.textContent ?? '',
      from: button,
    });
  };

  return (
    <article className={styles.article} onClick={onClick}>
      <h1>
        <span className={styles.pageIcon} aria-hidden="true">
          {DOC_ICONS[page.slug]}
        </span>
        {page.title}
      </h1>
      {blocks.map((block, i) => {
        const key = `${block.kind}-${String(i)}`;
        if (block.kind === 'callout')
          return <DocCallout key={key} callout={block.callout} html={block.html} />;
        if (block.kind === 'widget') return <DocWidget key={key} widget={block.widget} />;
        // Rendered from the bundled Markdown (pages.ts), not from user input.
        return <div key={key} className={styles.prose} dangerouslySetInnerHTML={{ __html: block.html }} />;
      })}
    </article>
  );
}

function Pager({ slug }: { readonly slug: string }) {
  const styles = useStyles();
  const { previous, next } = adjacentPages(slug);
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next page" className={styles.pager}>
      {previous && (
        <a href={docsHref(previous.slug)} className={styles.pagerLink} rel="prev">
          <span className={styles.pagerLabel}>
            <ArrowLeftRegular aria-hidden="true" />
            Previous
          </span>
          <span className={styles.pagerTitle}>{previous.title}</span>
        </a>
      )}
      {next && (
        <a href={docsHref(next.slug)} className={`${styles.pagerLink} ${styles.pagerNext}`} rel="next">
          <span className={styles.pagerLabel}>
            Next
            <ArrowRightRegular aria-hidden="true" />
          </span>
          <span className={styles.pagerTitle}>{next.title}</span>
        </a>
      )}
    </nav>
  );
}

/** The static /docs pages (PRD §4.11). Links between pages are plain navigations; the app is not loaded. */
export default function DocsApp({ slug }: DocsAppProps) {
  const styles = useStyles();
  const page = docPage(slug);
  const [zoomed, setZoomed] = useState<Zoomed | null>(null);
  const close = () => {
    zoomed?.from.focus();
    setZoomed(null);
  };

  useEffect(() => {
    document.title = `${page?.title ?? 'Page not found'} · Curve Digitizer docs`;
  }, [page]);

  return (
    <FluentProvider theme={themes[DEFAULT_THEME]} data-theme={DEFAULT_THEME}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Text as="h1" size={400} weight="semibold" className={styles.brand}>
            <img src="/icon.svg" alt="" width={24} height={24} />
            Curve Digitizer docs
          </Text>
          <Link href="/" className={styles.back}>
            <ArrowLeftRegular aria-hidden="true" />
            Back to the app
          </Link>
        </header>
        <div className={styles.body}>
          <nav aria-label="Documentation" className={styles.nav}>
            {DOC_GROUPS.map((group, i) => (
              <div key={group.title} className={styles.navGroup}>
                <span className={styles.group} id={`docs-group-${String(i)}`}>
                  {group.title}
                </span>
                <ul className={styles.navList} aria-labelledby={`docs-group-${String(i)}`}>
                  {group.slugs.flatMap((s) => {
                    const p = BY_SLUG.get(s);
                    if (!p) return [];
                    const current = p === page;
                    return [
                      <li key={p.slug}>
                        <a
                          href={docsHref(p.slug)}
                          aria-current={current ? 'page' : undefined}
                          className={current ? `${styles.navLink} ${styles.current}` : styles.navLink}
                        >
                          <span aria-hidden="true">{DOC_ICONS[p.slug]}</span>
                          {p.title}
                        </a>
                      </li>,
                    ];
                  })}
                </ul>
              </div>
            ))}
          </nav>
          {/* Focusable so a page without links still scrolls from the keyboard. */}
          <main className={styles.main} tabIndex={0} aria-label={page?.title ?? 'Page not found'}>
            {page ? (
              <>
                <PageArticle page={page} onZoom={setZoomed} />
                <Pager slug={page.slug} />
              </>
            ) : (
              <article className={styles.article}>
                <h1>Page not found</h1>
                <p>
                  There is no docs page called “{slug}”. Pick a page from the list, or start with{' '}
                  <a href={docsHref('getting-started')}>Getting started</a>.
                </p>
              </article>
            )}
          </main>
        </div>
      </div>
      <Dialog
        open={zoomed !== null}
        onOpenChange={(_, data) => {
          if (!data.open) close();
        }}
      >
        <DialogSurface className={styles.zoomSurface}>
          <DialogBody>
            <DialogTitle>{zoomed && zoomed.caption !== '' ? zoomed.caption : zoomed?.alt}</DialogTitle>
            {/* Focusable: a tall picture scrolls, and the keyboard must be able to scroll it. */}
            <DialogContent tabIndex={0} role="region" aria-label="Full-size picture">
              {zoomed && <img src={zoomed.src} alt={zoomed.alt} className={styles.zoomImage} />}
            </DialogContent>
            <DialogActions>
              <Button appearance="primary" onClick={close}>
                Close
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </FluentProvider>
  );
}
