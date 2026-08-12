# Study Buddy v2

A privacy-first, local-first **research workspace for students** that lives in your browser. Discover information on the web, then organize, understand, cite and remember it — all without your research data ever leaving the device.

Works in **Chrome**, **Edge** and **Firefox** (Manifest V3).

## Workflow

```
DISCOVER → SAVE → HIGHLIGHT → NOTE → CITE → CREATE FLASHCARDS → REVIEW → REMEMBER
```

## Features

### Research Projects
Each project is a full workspace with its own **Sources, Highlights, Notes and Flashcards**, plus per-project counts:

```
Physics
14 Sources · 32 Highlights · 18 Notes · 46 Cards · 9 Citations
```

### Sources & Tab Manager
- Right-click any page → **Save this tab to project** (or `Ctrl+Shift+S`)
- Saved sources open with one click and can be moved between projects
- **Duplicate detection** — URLs are normalized (http/https, www, trailing slash, hash) and existing sources are flagged instead of silently duplicated

### Highlights
- Select text → right-click → **Save Highlight** (or `Ctrl+Shift+H`)
- Copy, delete or move highlights between projects

### Notes
- Write notes inside any project, linked to the current page
- Edit, delete, search, open the source page, see created/updated times

### Flashcards + Spaced Repetition
- Select text → **Add selection as flashcard** (single) or **Make flashcards from selection** (auto-split into sentences)
- Built-in lightweight **SM-2 scheduling** with **Again / Hard / Good / Easy**
- **Study Sessions** — distraction-free review flow for a selected project with progress (`Card 4 / 12`)

### Citation Library (MLA + APA + BibTeX)
- Right-click a page → **Cite this page**, or select a quote → **Cite selection**
- Saves full metadata (author, site, publication date, access date) and generates **MLA + APA**
- Edit metadata to regenerate citations; copy **MLA, APA or BibTeX** — no external citation API

### Reading List
- Right-click a page → **Save to Reading List** for quick save-for-later
- Open, mark done, remove, search, sort newest/oldest

### Global Search
- Search box at the top searches projects, sources, notes, highlights, flashcards, citations and reading list, live as you type
- Results are typed (📑 Source, ✨ Highlight, 📝 Note, 🧠 Flashcard, 🔖 Citation) and click to open

### Export / Import
- **Settings → Export Data** downloads a versioned JSON backup
- **Settings → Import Data** validates the file, never blindly overwrites, and merges new items in

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+S` / `Cmd+Shift+S` | Save current tab to project |
| `Ctrl+Shift+C` / `Cmd+Shift+C` | Save a citation for the current page |
| `Ctrl+Shift+H` / `Cmd+Shift+H` | Save the selected text as a highlight |

## Installation

### Chrome / Edge
1. Go to `chrome://extensions` (or `edge://extensions`)
2. Enable **Developer mode** (top-right)
3. Click **Load unpacked**
4. Select the `STUDY-BUDDY` folder (the one containing `manifest.json`)

### Firefox
1. Go to `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select `manifest.json` inside the folder

## Context Menu

```
Study Buddy
│
├── Save this tab to project
├── Save to Reading List
│
├── Cite this page
├── Cite selection
│
├── Save Highlight
│
├── Add selection as flashcard
└── Make flashcards from selection
```

Selection-specific actions only appear when text is selected.

## Privacy Model

- **Local-first**: everything is stored in `chrome.storage.local`
- No accounts, no servers, no analytics, no tracking, no advertising
- No data is uploaded or shared anywhere
- Permissions are minimal: `storage`, `contextMenus`, `activeTab` (+ `host_permissions` for the pages you use)

## Storage Architecture

Centralized storage service in `storage.js`, shared by the background worker and popup:

```
storage/
 ├── projects
 ├── sources
 ├── notes
 ├── highlights
 ├── flashcards
 ├── citations
 ├── readingList
 └── settings
```

- Schema versioned (`storageVersion: 2`) with **automatic migration** — existing v1 data (saved tabs, flashcards, citations) is preserved and upgraded in place
- Stable IDs (`Date.now` + random suffix), ISO timestamps, validation on import
- Missing/corrupted collections are initialized safely

## Project Structure

```
STUDY-BUDDY/
├── manifest.json        # MV3, cross-browser settings, commands
├── background.js        # context menus, citation/highlight/flashcard logic
├── contentScript.js     # page meta + selection + in-page toasts
├── storage.js           # storage service, migration, SM-2, BibTeX, export/import
├── aiService.js         # future AI abstraction (no API calls, no keys)
├── popup.html           # popup UI
├── popup.css            # dark theme
├── popup.js             # workspace UI, review flow, search
└── assets/              # icons (16/32/48/128)
```

## Browser Support

- Chrome
- Edge
- Firefox 121+ (Manifest V3 service workers)

Uses only cross-browser APIs (`storage`, `contextMenus`, `tabs`, `commands`, `action`).

## Development

```bash
node --check background.js storage.js contentScript.js popup.js aiService.js
```

## Future (planned, not yet implemented)

Optional AI features are designed behind the `aiService` abstraction (explain selection, summarize page, generate flashcards, generate quiz, ask about source) but are **not** implemented. Core functionality never requires AI, and no API keys are stored or sent.

## License

MIT
