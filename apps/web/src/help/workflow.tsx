import { ArrowDownloadRegular, CropRegular, DataScatterRegular, RulerRegular } from '@fluentui/react-icons';
import type { ReactElement } from 'react';

export interface WorkflowStep {
  readonly title: string;
  readonly text: string;
  readonly icon: ReactElement;
  /** The docs page that explains the step. */
  readonly docs: string;
}

/** The four steps of the getting-started guide, as the home screen and the docs show them. */
export const WORKFLOW_STEPS: readonly WorkflowStep[] = [
  {
    title: 'Crop',
    text: 'Open a PDF and drag a rectangle around the graph. It is rendered at up to 600 DPI.',
    icon: <CropRegular />,
    docs: 'pdf-and-images',
  },
  {
    title: 'Calibrate',
    text: 'Click two labelled ticks on each axis and type their values. Linear and log axes.',
    icon: <RulerRegular />,
    docs: 'calibration',
  },
  {
    title: 'Digitize',
    text: 'Click points, trace a curve, or pick it by colour. Points snap to the line.',
    icon: <DataScatterRegular />,
    docs: 'digitizing',
  },
  {
    title: 'Export',
    text: 'CSV, Excel with live formulas, or a fitted equation as code in six languages.',
    icon: <ArrowDownloadRegular />,
    docs: 'export',
  },
];
