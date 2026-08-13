import type { AnalysisMode, Blueprint, ResponsivePoint } from './types';

/* Messages sent between the side panel, background and content script.
 * Content -> panel progress flows via chrome.runtime broadcast. */

export type WebDnaMessage =
  | { type: 'WD_ANALYZE'; mode: AnalysisMode; probe: boolean }
  | { type: 'WD_PROGRESS'; label: string; step: number; total: number }
  | { type: 'WD_RESULT'; blueprint?: Blueprint; error?: string }
  | { type: 'WD_PING' }
  | { type: 'WD_PROBE'; tracked: { selector: string; label: string }[] }
  | { type: 'WD_PROBE_RESULT'; point?: ResponsivePoint }
  | { type: 'WD_PANEL_READY' }
  | { type: 'WD_START_ANALYZE'; mode: AnalysisMode }
  | { type: 'WD_GET_ACTIVE_TAB' };
