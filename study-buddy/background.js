/* Study Buddy background service worker (MV3). */
/* global StorageService */
importScripts("storage.js");

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {
    return "";
  }
}

function flashBadge(text) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: "#8b5cf6" });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 1600);
}

function setupMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: "sb-root", title: "Study Buddy", contexts: ["page", "selection"] });
    chrome.contextMenus.create({ id: "sb-save-tab", parentId: "sb-root", title: "Save this tab to project", contexts: ["page"] });
    chrome.contextMenus.create({ id: "sb-reading", parentId: "sb-root", title: "Save to Reading List", contexts: ["page"] });
    chrome.contextMenus.create({ parentId: "sb-root", type: "separator" });
    chrome.contextMenus.create({ id: "sb-cite-page", parentId: "sb-root", title: "Cite this page", contexts: ["page"] });
    chrome.contextMenus.create({ id: "sb-cite-selection", parentId: "sb-root", title: "Cite selection", contexts: ["selection"] });
    chrome.contextMenus.create({ parentId: "sb-root", type: "separator" });
    chrome.contextMenus.create({ id: "sb-highlight", parentId: "sb-root", title: "Save Highlight", contexts: ["selection"] });
    chrome.contextMenus.create({ parentId: "sb-root", type: "separator" });
    chrome.contextMenus.create({ id: "sb-card-single", parentId: "sb-root", title: "Add selection as flashcard", contexts: ["selection"] });
    chrome.contextMenus.create({ id: "sb-card-split", parentId: "sb-root", title: "Make flashcards from selection", contexts: ["selection"] });
  });
}

chrome.runtime.onInstalled.addListener(() => setupMenus());
chrome.runtime.onStartup.addListener(() => setupMenus());

async function getPageInfo(tab, url, title) {
  try {
    if (tab && tab.id != null) {
      const res = await chrome.tabs.sendMessage(tab.id, { type: "study-get-page-info" });
      if (res && res.url) return res;
    }
  } catch (e) {
    // restricted page / no content script
  }
  return { title: title || "", url: url || "", hostname: hostnameOf(url), author: "", site: "", date: "" };
}

function notifyTab(tab, message, ok) {
  if (tab && tab.id != null) {
    chrome.tabs.sendMessage(tab.id, { type: "study-toast", message, ok: !!ok }).catch(() => {});
  }
}

/* ---------- citation helpers ---------- */

function citationDate(iso) {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

function reverseName(author) {
  const parts = (author || "").split(",")[0].trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || "";
  const last = parts.pop();
  const initials = parts.map((w) => w[0].toUpperCase() + ".").join(" ");
  return `${last}, ${initials}`;
}

function buildCitation(p) {
  const title = (p.title || "Untitled").replace(/\s+/g, " ").trim();
  const site = p.site || p.hostname || "";
  const url = p.url || "";
  const author = (p.author || "").trim();
  const d = citationDate(p.date);
  const access = citationDate(p.accessDate || new Date().toISOString());
  const mlaDate = d ? d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "";
  const accessDate = access ? access.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "";
  const mla = [author ? author + "." : "", `"${title}."`, site, mlaDate ? mlaDate + "," : "", url + ".", "Accessed " + accessDate + "."]
    .filter(Boolean)
    .join(" ");
  const apaAuthor = reverseName(author);
  const apaYear = d ? String(d.getFullYear()) : "";
  const apa = [
    apaAuthor ? `${apaAuthor} (${apaYear}).` : "",
    `${title}.`,
    site,
    url,
  ].filter(Boolean).join(" ");
  return { mla, apa, author, site, date: d ? d.toISOString() : "", accessDate: access.toISOString() };
}

/* ---------- storage actions ---------- */

async function addSource(projectId, info, tab) {
  const data = await StorageService.getStore();
  const proj = data.projects.find((p) => p.id === projectId) || data.projects[0];
  if (!proj) return;
  const norm = StorageService.normalizeUrl(info.url);
  const dup = data.sources.find(
    (s) => s.projectId === proj.id && StorageService.normalizeUrl(s.url) === norm
  );
  if (dup) {
    flashBadge("dup");
    notifyTab(tab, `Already saved: "${proj.name}"`, false);
    return;
  }
  data.sources.unshift({
    id: StorageService.uid(),
    projectId: proj.id,
    title: info.title,
    url: info.url,
    hostname: info.hostname || hostnameOf(info.url),
    createdAt: Date.now(),
  });
  await StorageService.setStore(data);
  flashBadge("+");
  notifyTab(tab, `Saved to "${proj.name}"`, true);
}

async function addReadingList(info, tab) {
  const data = await StorageService.getStore();
  const norm = StorageService.normalizeUrl(info.url);
  if (data.readingList.some((r) => StorageService.normalizeUrl(r.url) === norm)) {
    flashBadge("dup");
    notifyTab(tab, "Already in Reading List", false);
    return;
  }
  data.readingList.unshift({
    id: StorageService.uid(),
    url: info.url,
    title: info.title,
    favicon: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostnameOf(info.url))}&sz=32`,
    savedAt: Date.now(),
    completed: false,
  });
  await StorageService.setStore(data);
  flashBadge("+");
  notifyTab(tab, "Saved to Reading List", true);
}

async function addCitation(projectId, info, quote, tab) {
  const c = buildCitation(info);
  const data = await StorageService.getStore();
  data.citations.unshift({
    id: StorageService.uid(),
    projectId,
    url: info.url || "",
    title: info.title || "",
    author: c.author,
    siteName: c.site,
    publicationDate: c.date,
    accessDate: c.accessDate,
    mla: c.mla,
    apa: c.apa,
    quote: quote || "",
    createdAt: Date.now(),
  });
  if (data.citations.length > 1000) data.citations.length = 1000;
  await StorageService.setStore(data);
  flashBadge("Q");
  notifyTab(tab, "Citation saved (MLA + APA)", true);
}

async function addHighlight(projectId, text, info, tab) {
  if (!text || !text.trim()) return;
  const data = await StorageService.getStore();
  data.highlights.unshift({
    id: StorageService.uid(),
    projectId,
    text: text.trim().slice(0, 2000),
    url: info.url || "",
    pageTitle: info.title || "",
    createdAt: Date.now(),
  });
  await StorageService.setStore(data);
  flashBadge("+");
  notifyTab(tab, "Highlight saved", true);
}

async function addFlashcards(projectId, base, text, split, tab) {
  if (!text || !text.trim()) {
    flashBadge("!");
    return;
  }
  const data = await StorageService.getStore();
  const source = base.title || base.hostname || "";
  const url = base.url || "";
  let cards = [];
  if (split) {
    const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g) || [text];
    cards = sentences
      .map((s) => s.trim())
      .filter((s) => s.length >= 15)
      .slice(0, 20)
      .map((s) => ({
        id: StorageService.uid(),
        projectId,
        front: s,
        back: `${source}\n${url}`,
        source,
        url,
        createdAt: Date.now(),
        interval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        dueAt: null,
        lastReviewedAt: null,
      }));
  } else {
    cards = [
      {
        id: StorageService.uid(),
        projectId,
        front: text.trim().slice(0, 600),
        back: `${source}\n${url}`,
        source,
        url,
        createdAt: Date.now(),
        interval: 0,
        easeFactor: 2.5,
        repetitions: 0,
        dueAt: null,
        lastReviewedAt: null,
      },
    ];
  }
  if (!cards.length) {
    flashBadge("!");
    return;
  }
  data.flashcards.unshift(...cards);
  if (data.flashcards.length > 2000) data.flashcards.length = 2000;
  await StorageService.setStore(data);
  flashBadge(String(cards.length));
  notifyTab(tab, `${cards.length} flashcard(s) created`, true);
}

/* ---------- context menu ---------- */

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    const base = { title: info.pageTitle || "", url: info.pageUrl || "" };
    const projectId = await activeProjectId();
    if (info.menuItemId === "sb-save-tab") {
      const p = await getPageInfo(tab, info.pageUrl, info.pageTitle);
      await addSource(projectId, p, tab);
    } else if (info.menuItemId === "sb-reading") {
      const p = await getPageInfo(tab, info.pageUrl, info.pageTitle);
      await addReadingList(p, tab);
    } else if (info.menuItemId === "sb-cite-page" || info.menuItemId === "sb-cite-selection") {
      const p = await getPageInfo(tab, info.pageUrl, info.pageTitle);
      await addCitation(projectId, p, info.selectionText || "", tab);
    } else if (info.menuItemId === "sb-highlight") {
      const p = await getPageInfo(tab, info.pageUrl, info.pageTitle);
      await addHighlight(projectId, info.selectionText || "", p, tab);
    } else if (info.menuItemId === "sb-card-single") {
      const p = await getPageInfo(tab, info.pageUrl, info.pageTitle);
      await addFlashcards(projectId, p, info.selectionText || "", false, tab);
    } else if (info.menuItemId === "sb-card-split") {
      const p = await getPageInfo(tab, info.pageUrl, info.pageTitle);
      await addFlashcards(projectId, p, info.selectionText || "", true, tab);
    }
  } catch (e) {
    console.error("[Study Buddy]", e);
  }
});

async function activeProjectId() {
  const data = await StorageService.getStore();
  return data.activeProjectId || (data.projects[0] && data.projects[0].id) || "default";
}

/* ---------- commands ---------- */

chrome.commands.onCommand.addListener(async (command) => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    const projectId = await activeProjectId();
    if (command === "save-tab") {
      const p = await getPageInfo(tab, tab.url, tab.title);
      await addSource(projectId, p, tab);
    } else if (command === "cite-page") {
      const p = await getPageInfo(tab, tab.url, tab.title);
      await addCitation(projectId, p, "", tab);
    } else if (command === "save-highlight") {
      let text = "";
      try {
        const res = await chrome.tabs.sendMessage(tab.id, { type: "study-get-selection" });
        text = (res && res.text) || "";
      } catch (e) {}
      const p = await getPageInfo(tab, tab.url, tab.title);
      await addHighlight(projectId, text, p, tab);
    }
  } catch (e) {
    console.error("[Study Buddy]", e);
  }
});
