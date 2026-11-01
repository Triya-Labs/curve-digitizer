import { makeStyles, mergeClasses, tokens } from '@fluentui/react-components';
import {
  ArrowRightRegular,
  ErrorCircleRegular,
  ImportantRegular,
  InfoRegular,
  LightbulbRegular,
  WarningRegular,
} from '@fluentui/react-icons';
import type { ReactElement } from 'react';
import { WORKFLOW_STEPS } from '../help/workflow';
import type { ToolId } from '../ui/uiStore';
import { RAIL_TOOLS } from '../tools/railTools';
import type { Callout, Widget } from './pages';
import { docsHref } from './route';

const useStyles = makeStyles({
  callout: {
    display: 'flex',
    gap: tokens.spacingHorizontalM,
    marginBlock: tokens.spacingVerticalL,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    borderRadius: tokens.borderRadiusMedium,
    borderLeft: `4px solid`,
    '& p': { margin: 0 },
    '& p + p': { marginTop: tokens.spacingVerticalS },
  },
  calloutIcon: {
    flexShrink: 0,
    fontSize: '20px',
    lineHeight: tokens.lineHeightBase400,
    display: 'flex',
    alignItems: 'center',
    height: tokens.lineHeightBase400,
  },
  calloutTitle: {
    display: 'block',
    fontWeight: tokens.fontWeightSemibold,
    marginBottom: tokens.spacingVerticalXXS,
  },
  calloutBody: {
    minWidth: 0,
  },
  note: {
    backgroundColor: tokens.colorBrandBackground2,
    borderLeftColor: tokens.colorBrandStroke1,
    '& > span:first-child': { color: tokens.colorBrandForeground1 },
  },
  tip: {
    backgroundColor: tokens.colorStatusSuccessBackground1,
    borderLeftColor: tokens.colorStatusSuccessBorderActive,
    '& > span:first-child': { color: tokens.colorStatusSuccessForeground1 },
  },
  important: {
    backgroundColor: tokens.colorPaletteBerryBackground1,
    borderLeftColor: tokens.colorPalettePurpleBorderActive,
    '& > span:first-child': { color: tokens.colorPalettePurpleForeground2 },
  },
  warning: {
    backgroundColor: tokens.colorStatusWarningBackground1,
    borderLeftColor: tokens.colorStatusWarningBorderActive,
    '& > span:first-child': { color: tokens.colorStatusWarningForeground3 },
  },
  caution: {
    backgroundColor: tokens.colorStatusDangerBackground1,
    borderLeftColor: tokens.colorStatusDangerBorderActive,
    '& > span:first-child': { color: tokens.colorStatusDangerForeground1 },
  },
  cards: {
    listStyleType: 'none',
    margin: `${tokens.spacingVerticalL} 0`,
    padding: 0,
    display: 'grid',
    gap: tokens.spacingHorizontalM,
  },
  workflow: {
    gridTemplateColumns: 'repeat(4, 1fr)',
    // Four cards need a wide page; a narrower window shows two rows of two.
    '@media (max-width: 1099px)': { gridTemplateColumns: 'repeat(2, 1fr)' },
  },
  tools: {
    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    height: '100%',
    boxSizing: 'border-box',
    padding: tokens.spacingHorizontalM,
    borderRadius: tokens.borderRadiusLarge,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow2,
    color: tokens.colorNeutralForeground1,
  },
  link: {
    textDecorationLine: 'none',
    ':hover': {
      border: `${tokens.strokeWidthThin} solid ${tokens.colorBrandStroke1}`,
      boxShadow: tokens.shadow8,
    },
    ':focus-visible': {
      outline: `${tokens.strokeWidthThick} solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  cardHead: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    fontWeight: tokens.fontWeightSemibold,
  },
  badge: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '32px',
    height: '32px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground1,
    fontSize: '20px',
  },
  cardText: {
    flexGrow: 1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    color: tokens.colorNeutralForeground2,
  },
  more: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorBrandForeground1,
  },
  key: {
    marginLeft: 'auto',
  },
});

const CALLOUT_ICONS: Readonly<Record<Callout, ReactElement>> = {
  note: <InfoRegular />,
  tip: <LightbulbRegular />,
  important: <ImportantRegular />,
  warning: <WarningRegular />,
  caution: <ErrorCircleRegular />,
};

const CALLOUT_TITLES: Readonly<Record<Callout, string>> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
};

/** A GitHub-style alert from a page (`> [!TIP]`): an icon, its kind, and the text. */
export function DocCallout({ callout, html }: { readonly callout: Callout; readonly html: string }) {
  const styles = useStyles();
  return (
    <div
      role="note"
      aria-label={CALLOUT_TITLES[callout]}
      className={mergeClasses(styles.callout, styles[callout])}
    >
      <span className={styles.calloutIcon} aria-hidden="true">
        {CALLOUT_ICONS[callout]}
      </span>
      <div className={styles.calloutBody}>
        <strong className={styles.calloutTitle}>{CALLOUT_TITLES[callout]}</strong>
        {/* Rendered from the bundled Markdown (pages.ts), not from user input. */}
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  );
}

/** What each tool is for, in a line, for the tools card on the Digitizing page. */
export const TOOL_HINTS: Readonly<Record<ToolId, string>> = {
  select: 'Select, move, nudge and delete points.',
  point: 'Click on a curve to add a point; it snaps onto the line.',
  pan: 'Drag to move around the image.',
  calibrate: 'Click two ticks on each axis and type their values.',
  trace: 'Follow one curve from a click, through crossings and gaps.',
  mask: 'Find every curve of the colour you click.',
  xstep: 'Place one point at each X value you ask for.',
};

/** The getting-started steps, each linking to the page that explains it. */
function Workflow() {
  const styles = useStyles();
  return (
    <ol aria-label="The four steps" className={mergeClasses(styles.cards, styles.workflow)}>
      {WORKFLOW_STEPS.map((step, i) => (
        <li key={step.title}>
          <a href={docsHref(step.docs)} className={mergeClasses(styles.card, styles.link)}>
            <span className={styles.cardHead}>
              <span className={styles.badge} aria-hidden="true">
                {step.icon}
              </span>
              {i + 1}. {step.title}
            </span>
            <span className={styles.cardText}>{step.text}</span>
            <span className={styles.more}>
              Read more
              <ArrowRightRegular aria-hidden="true" />
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

/** The tool rail's tools with their keys and what each is for. */
function Tools() {
  const styles = useStyles();
  return (
    <ul aria-label="Tools" className={mergeClasses(styles.cards, styles.tools)}>
      {RAIL_TOOLS.map((tool) => (
        <li key={tool.id} className={styles.card}>
          <span className={styles.cardHead}>
            <span className={styles.badge} aria-hidden="true">
              {tool.icon}
            </span>
            {tool.label}
            <kbd className={styles.key}>{tool.shortcut}</kbd>
          </span>
          <span className={styles.cardText}>{TOOL_HINTS[tool.id]}</span>
        </li>
      ))}
    </ul>
  );
}

export function DocWidget({ widget }: { readonly widget: Widget }) {
  return widget === 'workflow' ? <Workflow /> : <Tools />;
}
