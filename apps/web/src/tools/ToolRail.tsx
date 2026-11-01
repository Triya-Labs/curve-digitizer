import { makeStyles, ToggleButton, Tooltip, tokens } from '@fluentui/react-components';
import { PinRegular, ZoomFitRegular } from '@fluentui/react-icons';
import { UndoButtons } from '../history/UndoButtons';
import { useUiStore } from '../ui/uiStore';
import { RAIL_TOOLS } from './railTools';

const useStyles = makeStyles({
  rail: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: tokens.spacingVerticalXS,
    height: '100%',
    boxSizing: 'border-box',
    paddingBlock: tokens.spacingVerticalS,
    // A short canvas (dock dragged up, small window) scrolls the rail instead of squashing its buttons.
    overflowX: 'hidden',
    overflowY: 'auto',
    scrollbarWidth: 'thin',
    '& > *': { flexShrink: 0 },
  },
  spacer: {
    flexGrow: 1,
  },
});

export function ToolRail() {
  const styles = useStyles();
  const tool = useUiStore((s) => s.tool);
  const setTool = useUiStore((s) => s.setTool);
  const loupe = useUiStore((s) => s.loupe);
  const toggleLoupe = useUiStore((s) => s.toggleLoupe);
  const snap = useUiStore((s) => s.snap);
  const toggleSnap = useUiStore((s) => s.toggleSnap);

  // A plain toolbar of buttons: Fluent's Toolbar makes Tabster add focusable aria-hidden sentinels that axe flags.
  return (
    <div role="toolbar" aria-label="Canvas tools" aria-orientation="vertical" className={styles.rail}>
      {RAIL_TOOLS.map((t) => (
        <Tooltip
          key={t.id}
          content={`${t.label} (${t.shortcut})`}
          relationship="description"
          positioning="after"
        >
          <ToggleButton
            appearance="subtle"
            checked={tool === t.id}
            icon={t.icon}
            aria-label={t.label}
            aria-keyshortcuts={t.shortcut}
            onClick={() => {
              setTool(t.id);
            }}
          />
        </Tooltip>
      ))}
      <Tooltip content="Loupe (L)" relationship="description" positioning="after">
        <ToggleButton
          appearance="subtle"
          checked={loupe}
          icon={<ZoomFitRegular />}
          aria-label="Loupe"
          aria-keyshortcuts="L"
          onClick={toggleLoupe}
        />
      </Tooltip>
      <Tooltip content="Magnetic snap (S)" relationship="description" positioning="after">
        <ToggleButton
          appearance="subtle"
          checked={snap}
          icon={<PinRegular />}
          aria-label="Magnetic snap"
          aria-keyshortcuts="S"
          onClick={toggleSnap}
        />
      </Tooltip>
      <div className={styles.spacer} />
      <UndoButtons />
    </div>
  );
}
