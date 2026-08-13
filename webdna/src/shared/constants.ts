import type { AgentTarget, AnalysisMode, PromptMode } from './types';

export const ANALYSIS_STEPS: Record<AnalysisMode, string[]> = {
  quick: ['Capturing page', 'Inspecting DOM', 'Detecting components', 'Extracting styles', 'Building design system'],
  deep: [
    'Capturing page',
    'Inspecting DOM',
    'Detecting components',
    'Extracting styles',
    'Detecting typography',
    'Detecting assets',
    'Analyzing layout',
    'Detecting interactions',
    'Detecting animations',
    'Detecting technologies',
    'Analyzing responsive layout',
    'Building design system'
  ],
  pixel: [
    'Capturing page',
    'Inspecting DOM',
    'Detecting components',
    'Extracting styles',
    'Detecting typography',
    'Detecting assets',
    'Analyzing layout',
    'Detecting interactions',
    'Detecting animations',
    'Detecting technologies',
    'Analyzing responsive layout',
    'Running visual analysis',
    'Building design system'
  ]
};

export const MODE_LABEL: Record<AnalysisMode, string> = {
  quick: 'Quick',
  deep: 'Deep',
  pixel: 'Pixel'
};

export const AGENTS: { id: AgentTarget; label: string; hint: string }[] = [
  { id: 'cursor', label: 'Cursor', hint: 'Inspect the project, follow existing conventions, reuse components.' },
  { id: 'opencode', label: 'OpenCode', hint: 'Work in the current repo. Do not rewrite working code.' },
  { id: 'claude-code', label: 'Claude Code', hint: 'Agent mode: plan, then implement in small verifiable steps.' },
  { id: 'lovable', label: 'Lovable', hint: 'Whole-app generation with a clear component tree and routes.' },
  { id: 'bolt', label: 'Bolt', hint: 'Single-shot scaffold with a complete component structure.' },
  { id: 'replit', label: 'Replit', hint: 'Full project from scratch including setup and dependencies.' },
  { id: 'v0', label: 'v0', hint: 'React + Tailwind component-level implementation.' },
  { id: 'generic', label: 'Generic AI Coding Agent', hint: 'Senior frontend engineer with access to a codebase.' }
];

export const PROMPT_MODES: { id: PromptMode; label: string; blurb: string }[] = [
  { id: 'exact', label: 'Exact Recreation', blurb: 'Recreate the visual structure as closely as possible.' },
  { id: 'inspired', label: 'Inspired Version', blurb: 'Use the analyzed site as inspiration but create a distinct original implementation.' },
  { id: 'saas', label: 'Production SaaS', blurb: 'Transform the design into a production-ready SaaS website.' },
  { id: 'landing', label: 'Landing Page', blurb: 'Recreate the landing-page structure with modern conversion-focused UX.' },
  { id: 'dashboard', label: 'Dashboard', blurb: 'Convert the visual language into a production dashboard.' }
];

export const PROBE_WIDTHS: { width: number; label: string }[] = [
  { width: 768, label: 'Tablet' },
  { width: 390, label: 'Mobile' }
];

export const HISTORY_KEY = 'webdna:history';
export const SETTINGS_KEY = 'webdna:settings';

export const SCREENSHOT_MAX_KB = 700;
