# Browser Extension Preferences

- All browser extensions must work in ALL major browsers: Chrome, Edge, Firefox, and Safari.
- Manifest V3 is the baseline for every new extension.
- Always include `browser_specific_settings.gecko` (with a unique `id` and `strict_min_version`) so the extension loads in Firefox.
- Use `service_worker` background (Firefox 121+ supports MV3 service workers) and only APIs available cross-browser (`chrome.storage`, `chrome.contextMenus`, `chrome.tabs`, `chrome.commands`, `chrome.action`).
- Prefer `host_permissions` over the broad `tabs` permission.
- Keep feature parity across browsers; never ship a browser-specific build unless the user explicitly asks.
- Test by loading the unpacked folder in Chrome/Edge (`Load unpacked`) and Firefox (`about:debugging`).
- Optional but recommended: also generate a zip package for the Edge Add-ons store (`YT-BOOKMARK.zip` style: manifest at the root of the zip, no wrapper folder).

## Build order for a new extension
1. Create project folder under `C:\Users\ayush\chrome-extension\`.
2. Generate icon PNGs (16/32/48/128) with a PowerShell System.Drawing script.
3. Write `manifest.json`, `background.js`, `contentScript.js`, `popup.html`, `popup.css`, `popup.js`.
4. Syntax-check all JS with `node --check` and validate the manifest JSON.
5. Tell the user to load it in Chrome, Edge, and Firefox to test.
