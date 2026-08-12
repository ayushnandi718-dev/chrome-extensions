# Browser Extensions

A collection of **Manifest V3** browser extensions built by [Ayush Nandi](https://github.com/ayushnandi718-dev) — all cross-browser, working in Chrome, Edge, and Firefox.

| Extension | What it does | Stack |
| --- | --- | --- |
| [seo-content-grader](./seo-content-grader) | SEO & content analyzer sidebar with AI assistant | React + TypeScript + Vite + Tailwind |
| [study-buddy](./study-buddy) | Research workspace for students: citations, flashcards, highlights, notes | Vanilla JS (MV3) |
| [youtube-bookmarker](./youtube-bookmarker) | Bookmark, edit, and jump between timestamps on any YouTube video | Vanilla JS (MV3) |

---

## 📦 Extensions

### 🔍 SEO Content Grader

A production-ready SEO analyzer that lives in your browser's side panel. It scores the page you're viewing across **content quality, on-page SEO, keywords, readability, technical SEO, and links**, then turns the results into an actionable checklist.

**Features**
- Overall score with weighted category scores (content, on-page, keywords, readability, technical, links)
- Title, meta description, heading structure, keyword coverage & density, related terms, topic gaps
- Readability heuristics (grade, sentence/paragraph length), image alt/filename checks, schema.org detection
- Search intent analysis, internal/external link audit, technical checks (HTTPS, robots, sitemap)
- One-click **View on page** to highlight elements, export report, history with score deltas
- **AI Assistant** — bring your own key/provider: OpenAI, Anthropic, Ollama (local), OpenCode (local), or any OpenAI-compatible endpoint (OpenRouter, Groq, LM Studio…)
- **Setup Guide** inside Settings with step-by-step instructions for every provider
- Light / Dark / System theme, local-first by default, API keys stored only in `chrome.storage.local`

> `dist/` is the ready-to-load build. `npm install && npm run build` regenerates it from `src/`.

### 🎓 Study Buddy

A privacy-first, **local-first research workspace for students** — discover information on the web, then organize, understand, cite and remember it, all without research data leaving the device.

**Features**
- Research **projects** with their own sources, highlights, notes and flashcards
- **Citations** in MLA + APA + BibTeX, generated locally (no external API)
- **Flashcards with SM-2 spaced repetition** and distraction-free study sessions
- Save tabs / highlights / reading list from the context menu or keyboard shortcuts
- **Global search** across everything, versioned JSON export/import with safe migration

### ▶️ YouTube Bookmarker

Bookmark the exact timestamps of any YouTube video and jump back to them instantly.

**Features**
- One-click bookmark button in the player controls, plus `Ctrl+Shift+B` shortcut
- Manage, rename, play (seek) and delete bookmarks from the popup
- Video title & thumbnail shown in the popup
- Export/import bookmarks as JSON, synced via `chrome.storage.sync`

---

## 🚀 Installation (load unpacked)

### Chrome / Edge / Brave / Opera / Vivaldi

1. Open `chrome://extensions` (or `edge://extensions`, etc.)
2. Enable **Developer mode** (top-right)
3. Click **Load unpacked**
4. Select the extension folder (the one containing `manifest.json`) — e.g. `seo-content-grader/dist` for SEO Content Grader

### Firefox

1. Open `about:debugging#/runtime/this-firefox`
2. Click **Load Temporary Add-on**
3. Select the `manifest.json` of the extension

---

## 🛠️ Development

Each extension folder is self-contained and follows the same conventions:

- Manifest V3 with `browser_specific_settings.gecko` so Firefox loads it
- `service_worker` background + cross-browser APIs only (`storage`, `tabs`, `commands`, `contextMenus`, `action`)
- `host_permissions` preferred over the broad `tabs` permission

Validate a vanilla-JS extension:

```bash
node --check background.js storage.js contentScript.js popup.js
```

Build the React extension:

```bash
cd seo-content-grader
npm install
npm run build   # assembles dist/
```

---

## 📄 License

Individual licenses live in each extension folder (MIT where noted).

## 👤 Author

[Ayush Nandi](https://github.com/ayushnandi718-dev) — [Portfolio](https://ayushapd.dpdns.org) · [LinkedIn](https://www.linkedin.com/in/ayush-nandi-apdj-india/) · [Instagram](https://instagram.com/rva.creates/)
