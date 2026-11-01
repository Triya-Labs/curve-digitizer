import {
  ArrowDownloadRegular,
  CalculatorRegular,
  DataScatterRegular,
  DataTrendingRegular,
  DocumentPdfRegular,
  FolderRegular,
  KeyboardRegular,
  MapRegular,
  RocketRegular,
  RulerRegular,
  SparkleRegular,
  TableRegular,
} from '@fluentui/react-icons';
import type { ReactElement } from 'react';

/** The docs navigation in groups, in reading order (pages.ts ORDER); every page belongs to one group. */
export const DOC_GROUPS: readonly { readonly title: string; readonly slugs: readonly string[] }[] = [
  { title: 'Start', slugs: ['getting-started'] },
  { title: 'Digitize a graph', slugs: ['pdf-and-images', 'calibration', 'digitizing', 'preprocessing'] },
  { title: 'Work with the data', slugs: ['data-table', 'fitting', 'calculator', 'export', 'projects'] },
  { title: 'Reference', slugs: ['keyboard-shortcuts', 'roadmap'] },
];

/** Each page's icon in the navigation, matching the icons the app uses for the same things. */
export const DOC_ICONS: Readonly<Record<string, ReactElement>> = {
  'getting-started': <RocketRegular />,
  'pdf-and-images': <DocumentPdfRegular />,
  calibration: <RulerRegular />,
  digitizing: <DataScatterRegular />,
  preprocessing: <SparkleRegular />,
  'data-table': <TableRegular />,
  fitting: <DataTrendingRegular />,
  calculator: <CalculatorRegular />,
  export: <ArrowDownloadRegular />,
  projects: <FolderRegular />,
  'keyboard-shortcuts': <KeyboardRegular />,
  roadmap: <MapRegular />,
};
