# WebDNA

Reverse-engineer any website into an AI-ready development blueprint. Analyze the page you're viewing, browse its design system, and generate implementation prompts for Cursor, OpenCode, Claude Code, Lovable, Bolt, Replit, v0, or a generic agent.

Built as a Manifest V3 browser extension for Chrome, Edge, and Firefox. Everything runs locally — no servers, no API keys, no data leaves your browser.

## Features

- **Analysis modes** — Quick (structure + design system), Deep (adds assets, interactions, animations, tech detection and responsive probing at tablet/mobile widths), Pixel (deep plus a second full visual pass).
- **Blueprint** — collapsible sections for design system (colors, typography, spacing, radius, shadows, fonts), layout (sections, sticky/fixed, grids, routes), component tree, responsive behavior, assets, interactions, animations, and detected technologies.
- **AI prompts** — generate a markdown implementation prompt targeted at 8 coding agents in 5 modes (exact recreation, inspired version, production SaaS, landing page, dashboard). Preview, edit, copy, download, and save to history.
- **Compare** — pick a saved analysis as a reference, analyze your current page, and get a visual-similarity score, per-section scores, a diff list, and a "fix prompt" that tells the agent what to change.
- **History** — every analysis is saved locally; rename, duplicate, delete, reopen, or clear all.
- **Privacy** — only publicly visible content is analyzed. Never passwords, tokens, or form data.

## Install (dev)

1. Build: `npm install && npm run build`
2. Load the `dist` folder:
   - Chrome / Edge: `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select `dist`.
   - Firefox: `about:debugging` → **This Firefox** → **Load Temporary Add-on** → select `dist/manifest.json`.
3. Pin WebDNA and open the side panel via the toolbar icon or the `Ctrl/⇧⌘ Shift D` shortcut.

## Commands

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+D` / `Cmd+Shift+D` | Open WebDNA and start a deep analysis |

A context-menu item ("Reverse-engineer this page with WebDNA") is also registered on every page.

## Project layout

```
webdna/
  manifest.json            MV3 manifest (Chrome/Edge + Firefox gecko keys)
  icons/                   16/32/48/128 PNGs
  src/
    background.ts          Service worker: tab queries, probing, message routing
    content/
      index.ts             Content-script entry, runs the analyzers
      analyze/             DOM, styles, assets, layout, interactions, animations, tech, responsive
    shared/                Types, message contracts, constants
    ui/
      sidepanel/           React side panel (Vite + Tailwind v4 + lucide-react)
        lib/               blueprint (quality scoring), prompt generator, compare, storage, format
        components/        UI kit, markdown renderer, blueprint sections
        pages/             Dashboard, Blueprint, Prompt, History, Compare, Settings
  scripts/build.mjs        Two-step Vite build + asset copy
  vite.config.ts           Side panel app config
  vite.lib.config.ts       IIFE bundles for content + background scripts
```

## Development

- `npm run build` — typechecks (via `tsc --noEmit`), builds the lib bundles, then the panel app, then copies everything into `dist`.
- `node --check` each `src/**/*.js` and validate `dist/manifest.json` after edits.

## Notes

- The toolbar icon is a DNA helix from Vecteezy — confirm its license before distributing publicly.
- History is capped at 60 entries and screenshots are stripped from saved history to respect `chrome.storage.local` quotas.
- Firefox: uses the `browser_specific_settings.gecko` key in the manifest, so MV3 side panel APIs fall back to opening `sidepanel/index.html` as a tab where `chrome.sidePanel` is unavailable.
