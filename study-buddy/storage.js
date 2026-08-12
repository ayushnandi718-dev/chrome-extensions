/* Study Buddy — central storage service (shared by background + popup)
   Schema v2. Local-first: everything lives in chrome.storage.local.
   Exposed as a global `StorageService` (works with importScripts in the
   service worker and a plain <script> in the popup). */

var STORAGE_VERSION = 2;

var SB_DEFAULTS = {
  storageVersion: STORAGE_VERSION,
  projects: [],
  sources: [],
  notes: [],
  highlights: [],
  flashcards: [],
  citations: [],
  readingList: [],
  activeProjectId: null,
  settings: { readingSort: "newest" },
};

var StorageService = {
  version: STORAGE_VERSION,

  uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  },

  /* Normalize a URL for duplicate detection.
     Strips protocol, www, trailing slash and hash; keeps query params. */
  normalizeUrl(url) {
    try {
      const u = new URL(url);
      u.hash = "";
      let host = u.hostname.toLowerCase();
      if (host.startsWith("www.")) host = host.slice(4);
      return (
        u.protocol.toLowerCase() +
        "//" +
        host +
        u.pathname.replace(/\/+$/, "") +
        u.search
      );
    } catch (e) {
      return String(url || "").trim().toLowerCase();
    }
  },

  nowISO() {
    return new Date().toISOString();
  },

  async getStore() {
    const raw = await chrome.storage.local.get(null);
    const { data, migrated } = this._migrate(raw);
    if (migrated) await chrome.storage.local.set(data);
    return data;
  },

  async setStore(data) {
    return chrome.storage.local.set(data);
  },

  _migrate(raw) {
    if (raw && raw.storageVersion === 2) {
      return { data: this._ensureShape(raw), migrated: false };
    }
    return { data: this._migrateFromV1(raw), migrated: true };
  },

  _ensureShape(d) {
    const out = {};
    Object.keys(SB_DEFAULTS).forEach((k) => {
      if (k === "settings") {
        out.settings = Object.assign({}, SB_DEFAULTS.settings, d.settings || {});
      } else if (Array.isArray(SB_DEFAULTS[k])) {
        out[k] = Array.isArray(d[k]) ? d[k] : [];
      } else {
        out[k] = d[k] != null ? d[k] : SB_DEFAULTS[k];
      }
    });
    if (!Array.isArray(out.projects) || !out.projects.length) {
      out.projects = [{ id: "default", name: "My Study", createdAt: Date.now() }];
    }
    if (!out.activeProjectId || !out.projects.some((p) => p.id === out.activeProjectId)) {
      out.activeProjectId = out.projects[0].id;
    }
    return out;
  },

  /* v1 -> v2:
     projects[].tabs  -> sources[] (with projectId)
     flashcards[]     -> flashcards[] with review fields (kept)
     citations[]      -> citations[] with metadata fields (kept)
     Notes/highlights/readingList start empty. */
  _migrateFromV1(raw) {
    const source = (raw && raw.projects) || [];
    const projects = source.map((p) => ({
      id: p.id || this.uid(),
      name: p.name || "My Study",
      createdAt: p.createdAt || Date.now(),
    }));
    const sources = [];
    source.forEach((p) => {
      (p.tabs || []).forEach((t) => {
        sources.push({
          id: t.id || this.uid(),
          projectId: p.id,
          title: t.title || "",
          url: t.url || "",
          hostname: t.hostname || "",
          createdAt: t.createdAt || Date.now(),
        });
      });
    });
    if (!projects.length) projects.push({ id: "default", name: "My Study", createdAt: Date.now() });
    const defaultId = projects[0].id;

    const data = this._ensureShape(Object.assign({}, SB_DEFAULTS, raw || {}));
    data.projects = projects;
    data.sources = sources;
    data.activeProjectId = defaultId;
    data.flashcards = ((raw && raw.flashcards) || []).map((c) => ({
      id: c.id || this.uid(),
      projectId: c.projectId || defaultId,
      front: c.front || "",
      back: c.back || "",
      source: c.source || "",
      url: c.url || "",
      createdAt: c.createdAt || Date.now(),
      interval: 0,
      easeFactor: 2.5,
      repetitions: 0,
      dueAt: null,
      lastReviewedAt: null,
    }));
    data.citations = ((raw && raw.citations) || []).map((c) => ({
      id: c.id || this.uid(),
      projectId: c.projectId || defaultId,
      url: c.url || "",
      title: c.title || "",
      author: c.author || "",
      siteName: c.siteName || "",
      publicationDate: c.publicationDate || "",
      accessDate: c.accessDate || "",
      mla: c.mla || "",
      apa: c.apa || "",
      createdAt: c.createdAt || Date.now(),
    }));
    data.storageVersion = 2;
    return data;
  },

  /* Lightweight SM-2-style scheduling. grade: 0 Again, 1 Hard, 2 Good, 3 Easy. */
  schedule(card, grade) {
    const ef = card.easeFactor || 2.5;
    let reps = card.repetitions || 0;
    const interval = card.interval || 0;
    let nextEf = ef;
    let nextInterval;

    if (grade === 0) {
      reps = 0;
      nextInterval = 1;
      nextEf = Math.max(1.3, ef - 0.2);
    } else if (grade === 1) {
      reps += 1;
      nextInterval = Math.max(1, Math.round(interval * 1.2));
      nextEf = Math.max(1.3, ef - 0.15);
    } else if (grade === 2) {
      reps += 1;
      if (reps === 1) nextInterval = 1;
      else if (reps === 2) nextInterval = 6;
      else nextInterval = Math.round(interval * ef);
      nextEf = Math.max(1.3, ef + 0.02);
    } else {
      reps += 1;
      if (reps === 1) nextInterval = 4;
      else if (reps === 2) nextInterval = 15;
      else nextInterval = Math.round(interval * ef * 1.3);
      nextEf = Math.max(1.3, ef + 0.05);
    }

    card.interval = Math.max(1, nextInterval);
    card.easeFactor = nextEf;
    card.repetitions = reps;
    card.lastReviewedAt = this.nowISO();
    card.dueAt = new Date(Date.now() + card.interval * 86400000).toISOString();
    return card;
  },

  isDue(card, now) {
    if (!card.dueAt) return true;
    return new Date(card.dueAt).getTime() <= (now || Date.now());
  },

  buildBibtex(c) {
    const key = "source" + (c.id || "x").replace(/[^a-zA-Z0-9]/g, "").slice(-6);
    const clean = (s) => String(s || "").replace(/[&%$#_~^{}]/g, "\\$&").replace(/\n/g, " ");
    const year = c.publicationDate
      ? new Date(c.publicationDate).getFullYear()
      : "";
    return (
      "@misc{" +
      key +
      ",\n" +
      "  author = {" +
      clean(c.author) +
      "},\n" +
      "  title = {" +
      clean(c.title || "Untitled") +
      "},\n" +
      "  howpublished = {" +
      clean(c.siteName) +
      "},\n" +
      "  year = {" +
      year +
      "},\n" +
      "  url = {" +
      (c.url || "") +
      "},\n" +
      "  note = {Accessed: " +
      (c.accessDate || "") +
      "}\n" +
      "}"
    );
  },

  /* Export / import (merge-safe, validates schema). */
  buildExport(data) {
    return {
      version: 2,
      exportedAt: this.nowISO(),
      projects: data.projects,
      sources: data.sources,
      notes: data.notes,
      highlights: data.highlights,
      flashcards: data.flashcards,
      citations: data.citations,
      readingList: data.readingList,
    };
  },

  validateImport(obj) {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      return { ok: false, error: "Invalid backup file" };
    }
    const v = Number(obj.version);
    if (v !== 1 && v !== 2) {
      return { ok: false, error: "Unsupported backup version" };
    }
    const cols = ["projects", "sources", "notes", "highlights", "flashcards", "citations", "readingList"];
    for (const c of cols) {
      if (c in obj && !Array.isArray(obj[c])) {
        return { ok: false, error: "Corrupted backup: " + c };
      }
    }
    return { ok: true, data: obj };
  },

  /* Merge imported data into existing. New ids win; existing ids kept. */
  mergeImport(existing, imported) {
    const next = {};
    const cols = ["projects", "sources", "notes", "highlights", "flashcards", "citations", "readingList"];
    const byId = (arr) => {
      const m = new Map();
      (arr || []).forEach((x) => x && x.id && m.set(x.id, x));
      return m;
    };
    cols.forEach((c) => {
      const cur = byId(existing[c]);
      (imported[c] || []).forEach((x) => {
        if (x && x.id && !cur.has(x.id)) cur.set(x.id, x);
      });
      next[c] = Array.from(cur.values());
    });
    next.projects = next.projects.length
      ? next.projects
      : [{ id: "default", name: "My Study", createdAt: Date.now() }];
    next.activeProjectId = existing.activeProjectId;
    if (!next.projects.some((p) => p.id === next.activeProjectId)) {
      next.activeProjectId = next.projects[0].id;
    }
    return next;
  },
};
