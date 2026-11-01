import {
  ColorLineRegular,
  CursorRegular,
  DataScatterRegular,
  HandRightRegular,
  PenSparkleRegular,
  RulerRegular,
  TargetRegular,
} from '@fluentui/react-icons';
import type { ReactElement } from 'react';
import type { ToolId } from '../ui/uiStore';

// Apart from the rail itself so the docs pages can show the same tools without loading the editor.

export interface RailTool {
  readonly id: ToolId;
  readonly label: string;
  readonly shortcut: string;
  readonly icon: ReactElement;
}

/** Tools in rail order; their single-key shortcuts are handled by useToolShortcuts. */
export const RAIL_TOOLS: readonly RailTool[] = [
  { id: 'select', label: 'Select', shortcut: 'V', icon: <CursorRegular /> },
  { id: 'point', label: 'Add points', shortcut: 'P', icon: <TargetRegular /> },
  { id: 'pan', label: 'Pan', shortcut: 'H', icon: <HandRightRegular /> },
  { id: 'calibrate', label: 'Calibrate', shortcut: 'C', icon: <RulerRegular /> },
  { id: 'trace', label: 'Guided trace', shortcut: 'T', icon: <PenSparkleRegular /> },
  { id: 'mask', label: 'Colour mask', shortcut: 'M', icon: <ColorLineRegular /> },
  { id: 'xstep', label: 'X-step', shortcut: 'X', icon: <DataScatterRegular /> },
];
