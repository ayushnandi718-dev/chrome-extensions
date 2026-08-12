# YouTube Bookmarker

A cross-browser browser extension that lets you bookmark, edit, and instantly jump between your favorite timestamps on any YouTube video.

Built with **Manifest V3** — works on Chrome, Edge, Brave, Opera, Vivaldi, and Firefox.

## Features

- **One-click bookmarking** — a bookmark button added to the YouTube player saves the current timestamp.
- **Confirmation popup** — a centered modal with a green checkmark and blurred backdrop confirms every save.
- **Manage bookmarks** — view all bookmarks for the current video in the extension popup.
- **Edit / rename bookmarks** — change a bookmark's label with the edit (pencil) button.
- **Click-to-seek** — click the play icon or the bookmark row to jump the video to that timestamp.
- **Keyboard shortcut** — press `Ctrl+Shift+B` (`Cmd+Shift+B` on macOS) to bookmark without touching the mouse.
- **Video title & thumbnail** — the popup shows the current video's title and thumbnail.
- **Export / Import** — download all bookmarks as JSON or restore them from a file.
- **Dark mode UI** — a polished dark theme that matches the YouTube aesthetic.

## Screenshot

> Screenshot coming soon — the popup shows the video title, thumbnail, and a sortable list of bookmarks with play/edit/delete controls.

## Installation

### Chrome / Edge / Brave / Opera / Vivaldi (unpacked)

1. Clone or download this repo.
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `YT-BOOKMARK` folder.
5. Open any YouTube video — the bookmark button appears in the player controls.

### Firefox (temporary)

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select `manifest.json`.

> For a permanent Firefox install, submit the extension to [addons.mozilla.org](https://addons.mozilla.org).

## Usage

1. Open a YouTube video.
2. Click the **bookmark button** in the player controls (or press `Ctrl+Shift+B`) to save the current timestamp.
3. Click the extension icon to open the popup:
   - **Play** ► — seek the video to that bookmark.
   - **Edit** ✏️ — rename the bookmark, then hit **Save** (or `Enter`; `Esc` cancels).
   - **Delete** 🗑️ — remove the bookmark.
4. Use **Export** / **Import** in the popup header to back up or restore bookmarks as JSON.

Bookmarks are stored locally in `chrome.storage.sync` — they sync across your devices when signed in.

## Project Structure

```
YT-BOOKMARK/
├── manifest.json          # Extension manifest (MV3)
├── background.js          # Tab tracking + keyboard shortcut handler
├── contentScript.js       # Injects the bookmark button into the YouTube player
├── popup.html             # Popup markup
├── popup.css              # Dark theme styles
├── popup.js               # Popup logic (bookmark list, edit, export/import)
├── utils.js               # Shared helpers (active tab lookup)
└── assets/                # Icons and button images
```

## Browser Support

| Browser | Support |
|---|---|
| Chrome | ✅ |
| Microsoft Edge | ✅ |
| Brave / Opera / Vivaldi | ✅ |
| Firefox (MV3, v121+) | ✅ |
| Safari | Requires conversion via Xcode |

## Tech Stack

- JavaScript (ES Modules)
- Chrome Extensions API — Manifest V3
- `chrome.tabs`, `chrome.storage.sync`, `chrome.commands`

## Roadmap

- [ ] Search/filter bookmarks
- [ ] All-videos bookmarks dashboard
- [ ] Shareable bookmark links

## License

[MIT](LICENSE)
