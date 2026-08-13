/* WebDNA — shared type definitions for the analysis blueprint. */

export type AnalysisMode = 'quick' | 'deep' | 'pixel';

export type AgentTarget =
  | 'cursor'
  | 'opencode'
  | 'claude-code'
  | 'lovable'
  | 'bolt'
  | 'replit'
  | 'v0'
  | 'generic';

export type PromptMode = 'exact' | 'inspired' | 'saas' | 'landing' | 'dashboard';

export type ViewKey = 'dashboard' | 'blueprint' | 'prompt' | 'history' | 'compare' | 'settings';

/* ---------------- DOM tree ---------------- */

export interface DomNode {
  id: number;
  tag: string;
  type: string;
  label?: string;
  text?: string;
  headingLevel?: number;
  role?: string;
  count?: number;
  children?: DomNode[];
}

export interface ComponentInfo {
  type: string;
  label: string;
  count: number;
  tags: string[];
  roles: string[];
  note?: string;
}

/* ---------------- Design system ---------------- */

export interface ColorToken {
  role: string;
  color: string;
  usage: number;
  sample?: string;
  important?: boolean;
}

export interface FontToken {
  family: string;
  usage: number;
}

export interface TypographyToken {
  role: string;
  family: string;
  sizePx: number;
  weight: number;
  lineHeight: number;
  letterSpacing?: string;
  transform?: string;
  usage: number;
  samples: string[];
}

export interface ValueToken {
  name: string;
  value: string;
  usage: number;
}

export interface DesignSystem {
  mode: 'dark' | 'light' | 'mixed';
  colors: ColorToken[];
  typography: TypographyToken[];
  fonts: FontToken[];
  spacing: ValueToken[];
  radius: ValueToken[];
  shadows: ValueToken[];
  gradients: string[];
  containerMaxWidth?: number;
}

/* ---------------- Layout ---------------- */

export interface LayoutSection {
  role: string;
  tag?: string;
  padTop?: number;
  padBottom?: number;
  display?: string;
  columns?: number;
  note?: string;
}

export interface LayoutInfo {
  viewport: { width: number; height: number };
  scrollHeight: number;
  containerMaxWidth?: number;
  sections: LayoutSection[];
  sticky: { selector: string; label: string; top?: string; z?: number }[];
  fixed: { selector: string; label: string; z?: number }[];
  grids: { columns: number; gap: number; sample: string }[];
  routes: { label: string; href: string }[];
}

/* ---------------- Assets ---------------- */

export type AssetKind = 'logo' | 'hero' | 'icon' | 'image' | 'background' | 'video' | 'font' | 'social' | 'other';
export type AssetType = 'img' | 'svg' | 'video' | 'font' | 'css' | 'icon' | 'other';

export interface AssetInfo {
  url: string;
  kind: AssetKind;
  type: AssetType;
  width?: number;
  height?: number;
  usage?: string;
  reusable: boolean;
}

/* ---------------- Tech ---------------- */

export interface TechSignal {
  name: string;
  category: 'framework' | 'styling' | 'animation' | 'builder' | 'hosting' | 'other';
  confidence: number;
}

/* ---------------- Interactions & animations ---------------- */

export interface InteractionInfo {
  element: string;
  kind: string;
  details: string[];
}

export interface AnimationInfo {
  element: string;
  kind: 'transition' | 'keyframes' | 'scroll-triggered';
  property: string;
  duration?: number;
  easing?: string;
  from?: string;
  to?: string;
}

/* ---------------- Responsive ---------------- */

export interface TrackedSelector {
  selector: string;
  label: string;
}

export interface ColumnProbe {
  selector: string;
  label: string;
  count: number;
}

export interface ResponsivePoint {
  width: number;
  label: string;
  hidden: { selector: string; label: string; count: number }[];
  missing: { selector: string; label: string }[];
  headingSizes: { label: string; size: number }[];
  containerWidth?: number;
  overflow: boolean;
  nav: string;
  columns: ColumnProbe[];
  notes: string[];
}

export interface ResponsiveAnalysis {
  desktop: ResponsivePoint;
  tablet?: ResponsivePoint;
  mobile?: ResponsivePoint;
  breakpoints: number[];
  summary: string[];
}

/* ---------------- Meta & blueprint ---------------- */

export interface PageMeta {
  url: string;
  hostname: string;
  title: string;
  description?: string;
  lang?: string;
  viewportWidth: number;
  scrollHeight: number;
  analyzedAt: number;
  mode: AnalysisMode;
}

export interface Blueprint {
  version: 1;
  meta: PageMeta;
  technology: TechSignal[];
  designSystem: DesignSystem;
  componentTree: DomNode;
  components: ComponentInfo[];
  layout: LayoutInfo;
  assets: AssetInfo[];
  interactions: InteractionInfo[];
  animations: AnimationInfo[];
  responsive: ResponsiveAnalysis;
  warnings: string[];
  screenshot?: string;
  quality: number;
}

export interface HistoryEntry {
  id: string;
  name: string;
  savedAt: number;
  prompt?: string;
  promptTarget?: AgentTarget;
  promptMode?: PromptMode;
  blueprint: Blueprint;
}

/* ---------------- Analysis state ---------------- */

export type AnalysisStatus = 'idle' | 'running' | 'done' | 'error';

export interface AnalysisProgress {
  step: number;
  total: number;
  label: string;
  pct: number;
}
