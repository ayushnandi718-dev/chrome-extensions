/* Study Buddy popup — research workspace UI. */
/* global StorageService */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  view: "overview",
  projectId: null,
  pjTab: "overview",
  review: null,
  editingNote: null,
  editingCitation: null,
  sessionProjectId: null,
  readingQuery: "",
  search: "",
};

let data = null;
let toastTimer = null;
let lastView = "overview";

/* ---------- helpers ---------- */

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function hostnameOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (e) { return ""; }
}

function timeAgo(ts) {
  const s = Math.floor((Date.now() - (typeof ts === "string" ? new Date(ts).getTime() : ts)) / 1000);
  if (!s && s !== 0) return "";
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  return Math.floor(s / 86400) + "d ago";
}

function fmtDate(ts) {
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function favicon(url) {
  const h = hostnameOf(url);
  return h ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(h)}&sz=32` : "";
}

function projName(id) {
  const p = (data.projects || []).find((x) => x.id === id);
  return p ? p.name : "Unassigned";
}

function counts() {
  return {
    projects: data.projects.length,
    sources: data.sources.length,
    highlights: data.highlights.length,
    notes: data.notes.length,
    flashcards: data.flashcards.length,
    citations: data.citations.length,
    readingUnread: data.readingList.filter((r) => !r.completed).length,
    due: data.flashcards.filter((c) => StorageService.isDue(c)).length,
  };
}

function toast(msg, err) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.toggle("err", !!err);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
}

function setBadge(text) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: "#8b5cf6" });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 1600);
}

async function save() {
  return StorageService.setStore(data);
}

async function currentTabInfo() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return null;
  const info = { title: tab.title || "", url: tab.url || "", hostname: hostnameOf(tab.url) };
  try {
    const res = await chrome.tabs.sendMessage(tab.id, { type: "study-get-page-info" });
    if (res && res.url) return res;
  } catch (e) {}
  return info;
}

function buildCitation(p) {
  const title = (p.title || "Untitled").replace(/\s+/g, " ").trim();
  const site = p.site || p.hostname || "";
  const url = p.url || "";
  const author = (p.author || "").trim();
  const d = citationDate(p.date);
  const access = citationDate(p.accessDate || new Date().toISOString());
  const fmt = (x) => (x ? x.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" }) : "");
  const mla = [author ? author + "." : "", `"${title}."`, site, d ? fmt(d) + "," : "", url + ".", "Accessed " + fmt(access) + "."].filter(Boolean).join(" ");
  const apa = [reverseName(author) ? `${reverseName(author)} (${d ? d.getFullYear() : ""}).` : "", `${title}.`, site, url].filter(Boolean).join(" ");
  return { mla, apa };
}
function citationDate(iso) { const d = new Date(iso); return isNaN(d.getTime()) ? null : d; }
function reverseName(author) {
  const parts = (author || "").split(",")[0].trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] || "";
  const last = parts.pop();
  return `${last}, ${parts.map((w) => w[0].toUpperCase() + ".").join(" ")}`;
}

function dueState(c) {
  if (!c.dueAt) return "New";
  const diff = new Date(c.dueAt).getTime() - Date.now();
  if (diff < 0) return "Overdue";
  if (diff < 86400000) return "Due today";
  return "Due " + timeAgo(c.dueAt);
}
function dueClass(c) {
  if (!c.dueAt) return "";
  return new Date(c.dueAt).getTime() < Date.now() ? "late" : "today";
}

/* ---------- rendering ---------- */

function render() {
  const v = state.search.trim() ? "search" : state.view;
  $$(".view").forEach((el) => el.classList.toggle("active", el.id === "view-" + v));
  $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
  renderHead();
  const V = {
    overview: renderOverview,
    projects: renderProjects,
    flashcards: renderFlashcards,
    reading: renderReading,
    citations: renderCitations,
    settings: renderSettings,
    help: renderHelp,
    project: renderProject,
    review: renderReview,
    search: renderSearch,
  };
  (V[v] || renderOverview)();
}

function showView(name) {
  state.view = name;
  render();
}

function renderHead() {
  const c = counts();
  $("#headCount").textContent = `${c.sources} sources · ${c.highlights} highlights · ${c.notes} notes · ${c.citations} cites`;
  $("#dueBadge").textContent = c.due;
  $("#dueBadge").classList.toggle("hidden", !c.due);
  $("#dueBadge").classList.toggle("warn", c.due > 0);
  $("#readBadge").textContent = c.readingUnread;
  $("#readBadge").classList.toggle("hidden", !c.readingUnread);
}

function statRow(c) {
  return `
    <div class="stat"><div class="num">${c.n}</div><div class="lbl">${c.l}</div></div>`;
}

function renderOverview() {
  const c = counts();
  $("#view-overview").innerHTML = `
    <div class="stat-grid">
      ${statRow({ n: c.sources, l: "Sources" })}
      ${statRow({ n: c.highlights, l: "Highlights" })}
      ${statRow({ n: c.notes, l: "Notes" })}
      ${statRow({ n: c.flashcards, l: "Cards" })}
      ${statRow({ n: c.citations, l: "Citations" })}
      <div class="stat primary"><div class="num">${c.due}</div><div class="lbl">Due today</div></div>
    </div>

    <div class="panel">
      <h3>Study Session <span class="sub">review due cards for a project</span></h3>
      <div class="project-picker">
        <select data-session-proj>${projectOptions()}</select>
        <button class="btn btn-primary" data-action="start-review">${c.due ? `Review ${c.due} due` : "Start"}</button>
      </div>
    </div>

    <div class="panel">
      <h3>Quick start</h3>
      <button class="btn btn-block" data-action="save-tab">Save this tab</button>
      <div style="height:6px"></div>
      <button class="btn btn-block" data-action="go-flashcards">Open Flashcards</button>
    </div>

    ${recentHtml()}
  `;
  initSessionSelects();
}

function recentHtml() {
  const recent = data.sources.slice(0, 4);
  const hl = data.highlights.slice(0, 2);
  const sections = [];
  if (recent.length) {
    sections.push(`
      <div class="panel"><h3>Recent sources</h3>
        ${recent.map((s) => itemHtml({
          fav: favicon(s.url), title: s.title, meta: `${hostnameOf(s.url)} · ${projName(s.projectId)}`,
          actions: [iconBtn("open", "open-url", s.url, "Open"), iconBtn("del", "del-source", s.id, "Delete")],
        })).join("")}
      </div>`);
  }
  if (hl.length) {
    sections.push(`
      <div class="panel"><h3>Recent highlights</h3>
        ${hl.map((h) => `<div class="item"><div class="body"><div class="text quote">${esc(h.text)}</div><div class="meta">${esc(h.pageTitle)} · ${timeAgo(h.createdAt)}</div></div>
          <div class="actions">${iconBtn("open", "open-url", h.url, "Open")}${iconBtn("copy", "copy-highlight", h.id, "Copy")}${iconBtn("del", "del-highlight", h.id, "Delete")}</div></div>`).join("")}
      </div>`);
  }
  if (!sections.length) {
    return `<div class="empty">Nothing yet. Right-click a page &rarr; <span class="kbd-hint">Study Buddy</span> to save your first source.</div>`;
  }
  return sections.join("");
}

function projectOptions(selected) {
  return data.projects
    .map((p) => `<option value="${esc(p.id)}" ${p.id === (selected || data.activeProjectId) ? "selected" : ""}>${esc(p.name)}</option>`)
    .join("");
}

function itemHtml(o) {
  return `
    <div class="item">
      ${o.fav ? `<img class="fav" loading="lazy" src="${esc(o.fav)}" alt="" />` : ""}
      <div class="body">
        ${o.title != null ? `<div class="title" data-action="${o.titleAction || "open-url"}" data-url="${esc(o.url || "")}">${esc(o.title)}</div>` : ""}
        ${o.text != null ? `<div class="text ${o.quote ? "quote" : ""}">${esc(o.text)}</div>` : ""}
        ${o.meta ? `<div class="meta">${o.meta}</div>` : ""}
      </div>
      ${o.actions ? `<div class="actions">${o.actions.join("")}</div>` : ""}
    </div>`;
}

function iconBtn(label, action, id, title) {
  const cls = action.startsWith("del") || action.startsWith("remove") ? "danger" : action.startsWith("copy") ? "copy" : "";
  return `<button class="icon-btn ${cls}" data-action="${action}" data-id="${esc(id)}" title="${title}">${label}</button>`;
}

/* ---------- projects ---------- */

function renderProjects() {
  const grid = data.projects
    .map((p) => {
      const sc = data.sources.filter((s) => s.projectId === p.id).length;
      const hl = data.highlights.filter((s) => s.projectId === p.id).length;
      const nt = data.notes.filter((s) => s.projectId === p.id).length;
      const cd = data.flashcards.filter((s) => s.projectId === p.id).length;
      const ct = data.citations.filter((s) => s.projectId === p.id).length;
      return `
        <div class="proj-card" data-action="open-project" data-id="${esc(p.id)}">
          <button class="icon-btn danger p-del" data-action="del-project" data-id="${esc(p.id)}" title="Delete project">x</button>
          <div class="p-name">${esc(p.name)}</div>
          <div class="p-stats">
            <span class="p-chip"><b>${sc}</b> sources</span>
            <span class="p-chip"><b>${hl}</b> highlights</span>
            <span class="p-chip"><b>${nt}</b> notes</span>
            <span class="p-chip"><b>${cd}</b> cards</span>
            <span class="p-chip"><b>${ct}</b> cites</span>
          </div>
        </div>`;
    })
    .join("");

  $("#view-projects").innerHTML = `
    <div class="panel">
      <div class="project-picker">
        <input class="input" id="newProjInput" type="text" placeholder="New project name..." />
        <button class="btn btn-primary" data-action="create-project">Create</button>
      </div>
    </div>
    ${grid ? `<div class="proj-grid">${grid}</div>` : `<div class="empty">No projects. Create your first one above.</div>`}`;
}

/* ---------- flashcards ---------- */

function renderFlashcards() {
  const due = data.flashcards.filter((c) => StorageService.isDue(c)).length;
  const cards = [...data.flashcards];
  $("#view-flashcards").innerHTML = `
    <div class="due-bar">
      <div class="due-txt">${due} card${due === 1 ? "" : "s"} due today
        <small>${data.flashcards.length} total flashcards</small>
      </div>
      <button class="btn btn-primary" data-action="start-review">Start Review</button>
    </div>
    <div class="project-picker" style="margin-bottom:10px">
      <select data-session-proj>${projectOptions()}</select>
    </div>
    ${cards.length ? cards.map(cardHtml).join("") : `<div class="empty">No flashcards yet. Select text on a page &rarr; right-click &rarr; <span class="kbd-hint">Study Buddy</span> &rarr; Make flashcards from selection.</div>`}`;
  initSessionSelects();
}

function cardHtml(c) {
  const back = c.back ? c.back.replace(/\n/g, " &middot; ") : "";
  return `
    <div class="card" data-id="${esc(c.id)}">
      <div class="card-top">
        <div class="grow">
          <div class="card-front">${esc(c.front)}</div>
          ${c.source ? `<div class="card-src">${esc(c.source)}</div>` : ""}
        </div>
        <span class="due-tag ${dueClass(c)}">${dueState(c)}</span>
      </div>
      <div class="card-back hidden">${esc(back)}</div>
      <div style="display:flex;gap:2px;justify-content:flex-end;padding:4px 6px">
        <button class="icon-btn copy" data-action="toggle-card" data-id="${esc(c.id)}" title="Show answer">flip</button>
        <button class="icon-btn copy" data-action="copy-front" data-id="${esc(c.id)}" title="Copy front">copy</button>
        <button class="icon-btn danger" data-action="del-card" data-id="${esc(c.id)}" title="Delete">x</button>
      </div>
    </div>`;
}

/* ---------- reading list ---------- */

function renderReading() {
  const sort = data.settings.readingSort || "newest";
  $("#view-reading").innerHTML = `
    <div class="toolbar">
      <input class="input" id="readSearch" type="text" placeholder="Filter reading list..." value="${esc(state.readingQuery)}" />
      <select class="pick" id="readSort">
        <option value="newest" ${sort === "newest" ? "selected" : ""}>Newest</option>
        <option value="oldest" ${sort === "oldest" ? "selected" : ""}>Oldest</option>
      </select>
    </div>
    <div id="readList"></div>`;
  renderReadingList();
}

function renderReadingList() {
  const sort = data.settings.readingSort || "newest";
  let list = [...data.readingList];
  const q = state.readingQuery.trim().toLowerCase();
  if (q) list = list.filter((r) => (r.title || "").toLowerCase().includes(q) || (r.url || "").toLowerCase().includes(q));
  list.sort((a, b) => (sort === "oldest" ? a.savedAt - b.savedAt : b.savedAt - a.savedAt));
  $("#readList").innerHTML = list.length
    ? list.map((r) => `
      <div class="item read-item ${r.completed ? "done" : ""}">
        <img class="fav" loading="lazy" src="${esc(r.favicon || favicon(r.url))}" alt="" />
        <div class="body">
          <div class="title" data-action="open-url" data-url="${esc(r.url)}">${esc(r.title)}</div>
          <div class="meta">${esc(hostnameOf(r.url))} · saved ${timeAgo(r.savedAt)}</div>
        </div>
        <div class="actions">
          <button class="icon-btn ${r.completed ? "" : "ok"}" data-action="toggle-read" data-id="${esc(r.id)}" title="Toggle completed">${r.completed ? "undo" : "done"}</button>
          <button class="icon-btn danger" data-action="del-read" data-id="${esc(r.id)}" title="Remove">x</button>
        </div>
      </div>`).join("")
    : `<div class="empty">${data.readingList.length ? "No matches." : 'Reading list is empty. Right-click a page &rarr; <span class="kbd-hint">Study Buddy</span> &rarr; Save to Reading List.'}</div>`;
}

/* ---------- citations ---------- */

function renderCitations() {
  $("#view-citations").innerHTML = data.citations.length
    ? data.citations.map(citationHtml).join("")
    : `<div class="empty">No citations yet. Right-click a page &rarr; <span class="kbd-hint">Study Buddy</span> &rarr; Cite this page.</div>`;
}

function citationHtml(c) {
  const edit = state.editingCitation === c.id ? citationEditForm(c) : "";
  return `
    <div class="cit" data-id="${esc(c.id)}">
      <div class="cit-head">
        <span class="cit-title" data-action="open-url" data-url="${esc(c.url)}">${esc(c.title)}</span>
        <span class="cit-proj">${esc(projName(c.projectId))}</span>
      </div>
      ${edit}
      <div class="cit-box"><span class="lbl">MLA</span><span class="txt">${esc(c.mla)}</span>
        <button class="icon-btn copy" data-action="copy-citation" data-id="${esc(c.id)}" data-kind="mla" title="Copy MLA">copy</button></div>
      <div class="cit-box"><span class="lbl">APA</span><span class="txt">${esc(c.apa)}</span>
        <button class="icon-btn copy" data-action="copy-citation" data-id="${esc(c.id)}" data-kind="apa" title="Copy APA">copy</button></div>
      <div class="cit-actions">
        <button class="btn" data-action="copy-citation" data-id="${esc(c.id)}" data-kind="bib" style="padding:4px 9px;font-size:11px">BibTeX</button>
        <button class="btn" data-action="edit-citation" data-id="${esc(c.id)}" style="padding:4px 9px;font-size:11px">Edit</button>
        <button class="btn btn-danger" data-action="del-citation" data-id="${esc(c.id)}" style="padding:4px 9px;font-size:11px">Delete</button>
      </div>
    </div>`;
}

function citationEditForm(c) {
  return `
    <div class="cit-form">
      <div class="fld"><label>Title</label><input class="input" id="ce-title" value="${esc(c.title)}" /></div>
      <div class="fld"><label>Author</label><input class="input" id="ce-author" value="${esc(c.author)}" placeholder="Last, First" /></div>
      <div class="fld"><label>Site name</label><input class="input" id="ce-site" value="${esc(c.siteName)}" /></div>
      <div class="fld"><label>Published date (yyyy-mm-dd)</label><input class="input" id="ce-date" value="${esc(c.publicationDate || "")}" placeholder="2024-05-12" /></div>
      <div style="display:flex;gap:6px">
        <button class="btn btn-primary" data-action="save-citation" data-id="${esc(c.id)}">Save</button>
        <button class="btn" data-action="cancel-edit">Cancel</button>
      </div>
    </div>`;
}

/* ---------- project detail ---------- */

function renderProject() {
  const p = data.projects.find((x) => x.id === state.projectId);
  if (!p) { showView("projects"); renderProjects(); return; }
  const sc = data.sources.filter((s) => s.projectId === p.id);
  const hl = data.highlights.filter((s) => s.projectId === p.id);
  const nt = data.notes.filter((s) => s.projectId === p.id);
  const cd = data.flashcards.filter((s) => s.projectId === p.id);
  const ct = data.citations.filter((s) => s.projectId === p.id);
  const due = cd.filter((c) => StorageService.isDue(c)).length;

  const tabs = [["overview", "Overview"], ["sources", "Sources"], ["highlights", "Highlights"], ["notes", "Notes"], ["cards", "Cards"]];

  $("#view-project").innerHTML = `
    <div class="proj-top">
      <span class="back" data-action="go-projects">&larr; Back</span>
      <h2>${esc(p.name)}</h2>
      <button class="icon-btn danger" data-action="del-project" data-id="${esc(p.id)}" title="Delete project">x</button>
    </div>
    <div class="pj-tabs">
      ${tabs.map(([k, l]) => `<button class="pj-tab ${state.pjTab === k ? "active" : ""}" data-action="pj-tab" data-tab="${k}">${l}</button>`).join("")}
    </div>
    <div class="pj-sub ${state.pjTab === "overview" ? "active" : ""}" id="pj-overview">${pjOverview(p, sc, hl, nt, cd, ct, due)}</div>
    <div class="pj-sub ${state.pjTab === "sources" ? "active" : ""}" id="pj-sources">${pjSources(sc)}</div>
    <div class="pj-sub ${state.pjTab === "highlights" ? "active" : ""}" id="pj-highlights">${pjHighlights(hl)}</div>
    <div class="pj-sub ${state.pjTab === "notes" ? "active" : ""}" id="pj-notes">${pjNotes(nt)}</div>
    <div class="pj-sub ${state.pjTab === "cards" ? "active" : ""}" id="pj-cards">${pjCards(cd, due)}</div>`;
  initSessionSelects();
}

function pjOverview(p, sc, hl, nt, cd, ct, due) {
  return `
    <div class="stat-grid">
      ${statRow({ n: sc.length, l: "Sources" })}
      ${statRow({ n: hl.length, l: "Highlights" })}
      ${statRow({ n: nt.length, l: "Notes" })}
      ${statRow({ n: cd.length, l: "Cards" })}
      ${statRow({ n: ct.length, l: "Citations" })}
      <div class="stat primary"><div class="num">${due}</div><div class="lbl">Due today</div></div>
    </div>
    <div class="panel">
      <h3>Study session <span class="sub">${p.name}</span></h3>
      <div class="project-picker">
        <select data-session-proj>${projectOptions(p.id)}</select>
        <button class="btn btn-primary" data-action="start-review">${due ? `Review ${due}` : "Start"}</button>
      </div>
    </div>`;
}

function pjSources(list) {
  if (!list.length) return `<div class="empty">No sources. Right-click a page &rarr; <span class="kbd-hint">Study Buddy</span> &rarr; Save this tab to project.</div>`;
  return list.map((s) => `
    <div class="item">
      <img class="fav" loading="lazy" src="${esc(favicon(s.url))}" alt="" />
      <div class="body">
        <div class="title" data-action="open-url" data-url="${esc(s.url)}">${esc(s.title)}</div>
        <div class="meta">${esc(hostnameOf(s.url))} · saved ${timeAgo(s.createdAt)}</div>
      </div>
      <div class="actions">
        <select class="pick" data-move-source="${esc(s.id)}" title="Move to project">
          ${data.projects.map((p) => `<option value="${esc(p.id)}" ${p.id === s.projectId ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
        </select>
        <button class="icon-btn danger" data-action="del-source" data-id="${esc(s.id)}" title="Delete">x</button>
      </div>
    </div>`).join("");
}

function pjHighlights(list) {
  if (!list.length) return `<div class="empty">No highlights. Select text on a page &rarr; right-click &rarr; <span class="kbd-hint">Study Buddy</span> &rarr; Save Highlight.</div>`;
  return list.map((h) => `
    <div class="item">
      <div class="body">
        <div class="text quote">${esc(h.text)}</div>
        <div class="meta">${esc(h.pageTitle)} · ${timeAgo(h.createdAt)}</div>
      </div>
      <div class="actions">
        <select class="pick" data-move-highlight="${esc(h.id)}" title="Move to project">
          ${data.projects.map((p) => `<option value="${esc(p.id)}" ${p.id === h.projectId ? "selected" : ""}>${esc(p.name)}</option>`).join("")}
        </select>
        <button class="icon-btn copy" data-action="copy-highlight" data-id="${esc(h.id)}" title="Copy">copy</button>
        <button class="icon-btn danger" data-action="del-highlight" data-id="${esc(h.id)}" title="Delete">x</button>
      </div>
    </div>`).join("");
}

function pjNotes(list) {
  const edit = state.editingNote ? noteForm(state.editingNote) : "";
  return `
    ${edit}
    ${list.length ? list.map((n) => `
      <div class="item">
        <div class="body">
          <div class="title">${esc(n.title)}</div>
          <div class="note-body">${esc(n.content)}</div>
          <div class="meta">updated ${timeAgo(n.updatedAt)}${n.url ? " · " + esc(hostnameOf(n.url)) : ""}</div>
        </div>
        <div class="actions">
          ${n.url ? `<button class="icon-btn" data-action="open-url" data-id="${esc(n.id)}" data-url="${esc(n.url)}" title="Open source">open</button>` : ""}
          <button class="icon-btn copy" data-action="note-edit" data-id="${esc(n.id)}" title="Edit">edit</button>
          <button class="icon-btn danger" data-action="note-del" data-id="${esc(n.id)}" title="Delete">x</button>
        </div>
      </div>`).join("")
      : `<div class="empty">No notes yet. Use the form below to write the first one.</div>`}`;
}

function noteForm(n) {
  return `
    <div class="note-form">
      <div class="fld"><input id="noteTitle" type="text" placeholder="Note title" value="${esc(n.title)}" /></div>
      <div class="fld"><textarea id="noteContent" placeholder="Write your note...">${esc(n.content)}</textarea></div>
      <div style="display:flex;gap:6px">
        <button class="btn btn-primary" data-action="note-save">${n.id ? "Save changes" : "Add note"}</button>
        ${n.id ? `<button class="btn" data-action="note-cancel">Cancel</button>` : ""}
      </div>
    </div>`;
}

function pjCards(list, due) {
  return `
    <div class="due-bar">
      <div class="due-txt">${due} card${due === 1 ? "" : "s"} due
        <small>${list.length} flashcards</small>
      </div>
      <button class="btn btn-primary" data-action="start-review">Start Review</button>
    </div>
    ${list.length ? list.map(cardHtml).join("") : `<div class="empty">No flashcards in this project.</div>`}`;
}

/* ---------- review ---------- */

function renderReview() {
  const r = state.review;
  $("#view-review").innerHTML = !r
    ? `<div class="empty">No cards queued. <span class="kbd-hint">All caught up!</span></div>`
    : reviewHtml(r);
}

function reviewHtml(r) {
  const card = r.queue[r.index];
  if (!card) {
    return `
      <div class="panel" style="text-align:center;padding:24px">
        <div style="font-size:22px;font-weight:800;margin-bottom:6px">Session complete!</div>
        <div style="color:var(--muted);margin-bottom:14px">${r.graded} card${r.graded === 1 ? "" : "s"} reviewed.</div>
        <button class="btn btn-primary" data-action="finish-review">Done</button>
      </div>`;
  }
  const prog = `Card ${r.index + 1} / ${r.queue.length}`;
  return `
    <div class="review-top">
      <span class="back" data-action="exit-review">&larr; Exit</span>
      <span class="proj-chip" style="color:var(--accent);font-size:11px;font-weight:700">${esc(projName(r.projectId))}</span>
      <span class="review-progress">${prog}</span>
    </div>
    <div class="review-card">
      <div class="lbl">Question</div>
      <div class="review-q">${esc(card.front)}</div>
      ${r.showAnswer ? `<div class="review-a">${esc(card.back || "—")}</div>` : ""}
    </div>
    ${
      r.showAnswer
        ? `<div class="grade-row">
            <div class="grade again" data-action="grade" data-grade="0">Again</div>
            <div class="grade hard" data-action="grade" data-grade="1">Hard</div>
            <div class="grade good" data-action="grade" data-grade="2">Good</div>
            <div class="grade easy" data-action="grade" data-grade="3">Easy</div>
          </div>`
        : `<button class="btn btn-primary btn-block" style="margin-top:12px" data-action="show-answer">Show Answer</button>`
    }`;
}

/* ---------- settings / help ---------- */

function renderSettings() {
  $("#view-settings").innerHTML = `
    <div class="panel">
      <h3>Data</h3>
      <div class="set-row">
        <div><div class="t">Export data</div><div class="d">Download all research as JSON</div></div>
        <button class="btn" data-action="export">Export</button>
      </div>
      <div class="set-row">
        <div><div class="t">Import data</div><div class="d">Merge a backup file (never overwrites)</div></div>
        <button class="btn" data-action="import">Import</button>
      </div>
    </div>
    <div class="panel">
      <h3>Privacy</h3>
      <div class="help-note" style="margin:0">Study Buddy is local-first. All projects, notes, highlights, flashcards, citations and reading-list items are stored in your browser (<code>chrome.storage</code>). Nothing is uploaded, tracked or shared.</div>
    </div>
    <div class="panel">
      <h3>About</h3>
      <div class="set-row">
        <div><div class="t">Study Buddy v2</div><div class="d">Storage schema v${StorageService.version} · Manifest V3 · Chrome, Edge, Firefox</div></div>
      </div>
    </div>
    <div class="panel">
      <h3>Made by Ayush Nandi</h3>
      <div class="set-row">
        <div><div class="t">Instagram</div><div class="d">@rva.creates</div></div>
        <button class="btn" data-action="open-url" data-url="https://instagram.com/rva.creates">Open</button>
      </div>
      <div class="set-row">
        <div><div class="t">Email</div><div class="d">ayushnandi718@gmail.com</div></div>
        <button class="btn" data-action="open-url" data-url="mailto:ayushnandi718@gmail.com">Email</button>
      </div>
      <div class="set-row">
        <div><div class="t">GitHub</div><div class="d">ayushnandi718-dev</div></div>
        <button class="btn" data-action="open-url" data-url="https://github.com/ayushnandi718-dev">Open</button>
      </div>
      <div class="set-row">
        <div><div class="t">LinkedIn</div><div class="d">Ayush Nandi (APDJ India)</div></div>
        <button class="btn" data-action="open-url" data-url="https://www.linkedin.com/in/ayush-nandi-apdj-india">Open</button>
      </div>
      <div class="set-row">
        <div><div class="t">Portfolio</div><div class="d">ayushapd.dpdns.org</div></div>
        <button class="btn" data-action="open-url" data-url="https://www.ayushapd.dpdns.org">Open</button>
      </div>
    </div>`;
}

function renderHelp() {
  $("#view-help").innerHTML = `
    <div class="help">
      <h2>How to use Study Buddy</h2>
      <div class="help-sec"><h3>Projects</h3><ul>
        <li>Create a project (e.g. <b>Physics</b>) in the Projects view, then right-click any page &rarr; <b>Study Buddy</b> &rarr; <b>Save this tab to project</b>.</li>
        <li>Each project keeps <b>Sources</b>, <b>Highlights</b>, <b>Notes</b> and <b>Flashcards</b> together.</li>
        <li>Use the dropdown on any item to move it between projects.</li>
      </ul></div>
      <div class="help-sec"><h3>Notes</h3><ul>
        <li>Open a project &rarr; <b>Notes</b> tab &rarr; write a note and link it to the current page.</li>
        <li>Notes show created/updated time; use <b>open</b> to jump to the source page.</li>
      </ul></div>
      <div class="help-sec"><h3>Highlights</h3><ul>
        <li>Select text on any page &rarr; right-click &rarr; <b>Save Highlight</b> (or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd>).</li>
        <li>Copy, delete or move highlights from the project view.</li>
      </ul></div>
      <div class="help-sec"><h3>Flashcards</h3><ul>
        <li>Select text &rarr; right-click &rarr; <b>Add selection as flashcard</b> (single) or <b>Make flashcards from selection</b> (auto-split).</li>
        <li>Cards are scheduled with spaced repetition: <b>Again / Hard / Good / Easy</b>.</li>
      </ul></div>
      <div class="help-sec"><h3>Citations</h3><ul>
        <li>Right-click a page &rarr; <b>Cite this page</b> (or selection &rarr; <b>Cite selection</b>) to save <b>MLA + APA</b>.</li>
        <li>Copy MLA, APA or <b>BibTeX</b>, or edit the metadata manually.</li>
      </ul></div>
      <div class="help-sec"><h3>Reading List</h3><ul>
        <li>Right-click a page &rarr; <b>Save to Reading List</b> for quick save-for-later.</li>
        <li>Mark items done, sort by newest/oldest, and search.</li>
      </ul></div>
      <div class="help-sec"><h3>Study Sessions</h3><ul>
        <li>From Overview pick a project and press <b>Start</b> to review its due cards in a distraction-free flow.</li>
      </ul></div>
      <div class="help-sec"><h3>Keyboard shortcuts</h3><ul>
        <li><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> save current tab</li>
        <li><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>C</kbd> cite current page</li>
        <li><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>H</kbd> save highlight</li>
        <li>On Mac use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd></li>
      </ul></div>
      <div class="help-sec"><h3>Backup &amp; restore</h3><ul>
        <li>Settings &rarr; <b>Export</b> downloads a JSON backup; <b>Import</b> merges it in safely.</li>
      </ul></div>
      <div class="help-sec"><h3>Privacy</h3><ul>
        <li>Everything stays in your browser. No accounts, no servers, no tracking.</li>
      </ul></div>
      <button class="btn btn-primary btn-block" data-action="help-back">Back</button>
    </div>`;
}

/* ---------- search ---------- */

function renderSearch() {
  const q = state.search.trim().toLowerCase();
  const groups = [];

  const sources = data.sources.filter((s) => s.title.toLowerCase().includes(q) || s.url.toLowerCase().includes(q));
  if (sources.length) groups.push(["Sources", sources.slice(0, 6).map((s) => srItem("S", s.title, hostnameOf(s.url), "open-url", s.url))]);

  const hl = data.highlights.filter((h) => h.text.toLowerCase().includes(q) || (h.pageTitle || "").toLowerCase().includes(q));
  if (hl.length) groups.push(["Highlights", hl.slice(0, 6).map((h) => srItem("H", h.text.slice(0, 80), h.pageTitle, "open-project-tab", h.projectId, "highlights"))]);

  const notes = data.notes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q));
  if (notes.length) groups.push(["Notes", notes.slice(0, 6).map((n) => srItem("N", n.title, n.content.slice(0, 70), "open-project-tab", n.projectId, "notes"))]);

  const cards = data.flashcards.filter((c) => c.front.toLowerCase().includes(q) || (c.back || "").toLowerCase().includes(q));
  if (cards.length) groups.push(["Flashcards", cards.slice(0, 6).map((c) => srItem("F", c.front.slice(0, 80), projName(c.projectId), "open-project-tab", c.projectId, "cards"))]);

  const cites = data.citations.filter((c) => (c.title || "").toLowerCase().includes(q) || (c.author || "").toLowerCase().includes(q));
  if (cites.length) groups.push(["Citations", cites.slice(0, 6).map((c) => srItem("C", c.title, c.author || c.siteName, "go-citations"))]);

  const projects = data.projects.filter((p) => p.name.toLowerCase().includes(q));
  if (projects.length) groups.push(["Projects", projects.slice(0, 6).map((p) => srItem("P", p.name, "Project", "open-project", p.id))]);

  const reads = data.readingList.filter((r) => (r.title || "").toLowerCase().includes(q) || r.url.toLowerCase().includes(q));
  if (reads.length) groups.push(["Reading List", reads.slice(0, 6).map((r) => srItem("R", r.title, hostnameOf(r.url), "go-reading"))]);

  $("#view-search").innerHTML = groups.length
    ? groups.map(([name, items]) => `<div class="sr-group"><h4>${name}</h4>${items.join("")}</div>`).join("")
    : `<div class="empty">No results for &ldquo;${esc(q)}&rdquo;</div>`;
}

function srItem(ic, title, meta, action, id, tab) {
  return `<div class="sr-item" data-action="${action}" data-id="${esc(id || "")}" data-url="${action === "open-url" ? esc(id || "") : ""}" data-tab="${esc(tab || "")}">
    <span class="sr-ic">${ic}</span>
    <div class="sr-body"><div class="sr-title">${esc(title)}</div>${meta ? `<div class="sr-meta">${esc(meta)}</div>` : ""}</div>
  </div>`;
}

/* ---------- actions ---------- */

async function openProjectTab(id, tab) {
  state.search = "";
  $("#searchInput").value = "";
  $("#searchClear").classList.add("hidden");
  state.projectId = id;
  state.pjTab = tab || "overview";
  state.view = "project";
  render();
}

async function startReview(projectId) {
  const pid = projectId || state.sessionProjectId || data.activeProjectId || (data.projects[0] && data.projects[0].id);
  const queue = data.flashcards
    .filter((c) => c.projectId === pid && StorageService.isDue(c))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  if (!queue.length) {
    toast("No due cards in this project", true);
    return;
  }
  state.review = { projectId: pid, queue, index: 0, showAnswer: false, graded: 0 };
  state.view = "review";
  render();
}

async function gradeCurrent(grade) {
  const r = state.review;
  if (!r || !r.queue[r.index]) return;
  const card = r.queue[r.index];
  StorageService.schedule(card, grade);
  const existing = data.flashcards.find((c) => c.id === card.id);
  if (existing) Object.assign(existing, card);
  await save();
  r.graded += 1;
  r.index += 1;
  r.showAnswer = false;
  if (r.index >= r.queue.length) {
    toast(`Session complete: ${r.graded} cards`);
  }
  render();
}

function startQueueFromSelect() {
  const sel = $$("select[data-session-proj]")[0];
  if (sel) state.sessionProjectId = sel.value;
}

function initSessionSelects() {
  const sel = $$("select[data-session-proj]")[0];
  if (sel) {
    state.sessionProjectId = sel.value;
    sel.addEventListener("change", () => { state.sessionProjectId = sel.value; });
  }
}

async function saveTabFromPopup() {
  const info = await currentTabInfo();
  if (!info || !info.url) { toast("No active tab", true); return; }
  const pid = state.sessionProjectId || data.activeProjectId || (data.projects[0] && data.projects[0].id);
  const proj = data.projects.find((p) => p.id === pid) || data.projects[0];
  const norm = StorageService.normalizeUrl(info.url);
  const dup = data.sources.find((s) => s.projectId === proj.id && StorageService.normalizeUrl(s.url) === norm);
  if (dup) { toast("Already saved in " + proj.name, true); return; }
  data.sources.unshift({ id: StorageService.uid(), projectId: proj.id, title: info.title, url: info.url, hostname: info.hostname, createdAt: Date.now() });
  await save();
  setBadge("+");
  toast("Saved to " + proj.name);
  render();
}

async function doExport() {
  const payload = StorageService.buildExport(data);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "study-buddy-backup-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  URL.revokeObjectURL(url);
  toast("Backup exported");
}

async function doImport(file) {
  let obj;
  try {
    obj = JSON.parse(await file.text());
  } catch (e) {
    toast("Invalid backup file", true);
    return;
  }
  const check = StorageService.validateImport(obj);
  if (!check.ok) { toast(check.error, true); return; }
  const countsBefore = countAll(data);
  const merged = StorageService.mergeImport(data, check.data);
  data = merged;
  await save();
  const added = countAll(data) - countsBefore;
  toast(`Import successful (+${added} items)`);
  render();
}

function countAll(d) {
  return ["projects", "sources", "notes", "highlights", "flashcards", "citations", "readingList"]
    .reduce((a, k) => a + (d[k] ? d[k].length : 0), 0);
}

/* ---------- event wiring ---------- */

document.addEventListener("click", async (e) => {
  const navBtn = e.target.closest(".nav-btn");
  if (navBtn) {
    state.search = "";
    $("#searchInput").value = "";
    $("#searchClear").classList.add("hidden");
    showView(navBtn.dataset.view);
    return;
  }
  const el = e.target.closest("[data-action]");
  if (el) {
    const a = el.dataset.action;
    const id = el.dataset.id;
    const url = el.dataset.url;
    try {
      switch (a) {
        case "open-url": { const u = el.dataset.url || id; if (u) chrome.tabs.create({ url: u }); break; }
        case "go-projects": state.projectId = null; state.view = "projects"; render(); break;
        case "go-flashcards": state.view = "flashcards"; render(); break;
        case "go-citations": state.view = "citations"; render(); break;
        case "go-reading": state.view = "reading"; render(); break;
        case "pj-tab": state.pjTab = el.dataset.tab; render(); break;
        case "open-project": case "open-project-tab":
          await openProjectTab(id, el.dataset.tab); break;
        case "create-project": {
          const input = $("#newProjInput");
          const name = input ? input.value.trim() : "";
          if (!name) { toast("Enter a name", true); return; }
          const proj = { id: StorageService.uid(), name, createdAt: Date.now() };
          data.projects.push(proj);
          data.activeProjectId = proj.id;
          await save();
          toast("Project created");
          state.view = "projects";
          render();
          break;
        }
        case "del-project": {
          if (data.projects.length <= 1) { toast("Keep at least one project", true); return; }
          if (!confirm("Delete project and all its items?")) return;
          const pid = id;
          data.projects = data.projects.filter((p) => p.id !== pid);
          data.sources = data.sources.filter((s) => s.projectId !== pid);
          data.highlights = data.highlights.filter((s) => s.projectId !== pid);
          data.notes = data.notes.filter((s) => s.projectId !== pid);
          data.flashcards = data.flashcards.filter((s) => s.projectId !== pid);
          data.citations = data.citations.filter((s) => s.projectId !== pid);
          if (data.activeProjectId === pid) data.activeProjectId = data.projects[0].id;
          await save();
          toast("Project deleted");
          state.projectId = null;
          state.view = "projects";
          render();
          break;
        }
        case "save-tab": await saveTabFromPopup(); break;
        case "start-review": {
          const sel = e.target.closest(".panel, .due-bar, main") ? $$("select[data-session-proj]")[0] : null;
          if (sel) state.sessionProjectId = sel.value;
          await startReview();
          break;
        }
        case "exit-review": state.review = null; state.view = "overview"; render(); break;
        case "finish-review": state.review = null; state.view = "overview"; render(); break;
        case "show-answer": if (state.review) { state.review.showAnswer = true; render(); } break;
        case "grade": await gradeCurrent(Number(el.dataset.grade)); break;
        case "del-source": data.sources = data.sources.filter((s) => s.id !== id); await save(); render(); break;
        case "del-highlight": data.highlights = data.highlights.filter((s) => s.id !== id); await save(); render(); break;
        case "del-card": data.flashcards = data.flashcards.filter((s) => s.id !== id); await save(); render(); break;
        case "del-citation": data.citations = data.citations.filter((s) => s.id !== id); await save(); render(); break;
        case "del-read": data.readingList = data.readingList.filter((s) => s.id !== id); await save(); render(); break;
        case "toggle-read": {
          const r = data.readingList.find((x) => x.id === id);
          if (r) { r.completed = !r.completed; await save(); render(); }
          break;
        }
        case "toggle-card": {
          const card = e.target.closest(".card");
          if (card) { card.querySelector(".card-back").classList.toggle("hidden"); }
          break;
        }
        case "copy-front": {
          const c = data.flashcards.find((x) => x.id === id);
          if (c) copyText(c.front);
          break;
        }
        case "copy-highlight": {
          const h = data.highlights.find((x) => x.id === id);
          if (h) copyText(h.text);
          break;
        }
        case "copy-citation": {
          const c = data.citations.find((x) => x.id === id);
          if (c) copyText(el.dataset.kind === "bib" ? StorageService.buildBibtex(c) : c[el.dataset.kind]);
          break;
        }
        case "edit-citation": state.editingCitation = id; render(); break;
        case "save-citation": {
          const c = data.citations.find((x) => x.id === id);
          if (c) {
            c.title = $("#ce-title").value.trim();
            c.author = $("#ce-author").value.trim();
            c.siteName = $("#ce-site").value.trim();
            c.publicationDate = $("#ce-date").value.trim();
            const built = buildCitation({ title: c.title, author: c.author, site: c.siteName, url: c.url, date: c.publicationDate, accessDate: c.accessDate });
            c.mla = built.mla; c.apa = built.apa;
            await save();
            state.editingCitation = null;
            toast("Citation updated");
            render();
          }
          break;
        }
        case "cancel-edit": state.editingCitation = null; state.editingNote = null; render(); break;
        case "note-edit": {
          const n = data.notes.find((x) => x.id === id);
          if (n) { state.editingNote = { ...n }; render(); }
          break;
        }
        case "note-del": data.notes = data.notes.filter((x) => x.id !== id); await save(); render(); break;
        case "note-save": {
          const title = $("#noteTitle").value.trim() || "Untitled";
          const content = $("#noteContent").value;
          if (state.editingNote && state.editingNote.id) {
            const n = data.notes.find((x) => x.id === state.editingNote.id);
            if (n) { n.title = title; n.content = content; n.updatedAt = StorageService.nowISO(); }
          } else {
            const info = await currentTabInfo();
            data.notes.unshift({
              id: StorageService.uid(),
              projectId: state.projectId,
              title,
              content,
              url: (info && info.url) || "",
              pageTitle: (info && info.title) || "",
              createdAt: StorageService.nowISO(),
              updatedAt: StorageService.nowISO(),
            });
          }
          state.editingNote = null;
          await save();
          toast("Note saved");
          render();
          break;
        }
        case "note-cancel": state.editingNote = null; render(); break;
        case "export": await doExport(); break;
        case "import": $("#importFile").click(); break;
        case "help-back": state.view = lastView; render(); break;
      }
    } catch (err) {
      console.error("[Study Buddy]", err);
      toast("Something went wrong", true);
    }
  }
});

document.addEventListener("change", async (e) => {
  const ms = e.target.closest("[data-move-source]");
  if (ms) {
    const s = data.sources.find((x) => x.id === ms.dataset.moveSource);
    if (s) { s.projectId = e.target.value; await save(); render(); }
    return;
  }
  const mh = e.target.closest("[data-move-highlight]");
  if (mh) {
    const h = data.highlights.find((x) => x.id === mh.dataset.moveHighlight);
    if (h) { h.projectId = e.target.value; await save(); render(); }
    return;
  }
  if (e.target.id === "readSort") {
    data.settings.readingSort = e.target.value;
    await save();
    renderReading();
    return;
  }
  const sel = e.target.closest("select[data-session-proj]");
  if (sel) state.sessionProjectId = sel.value;
});

document.addEventListener("input", (e) => {
  if (e.target.id === "readSearch") {
    state.readingQuery = e.target.value;
    renderReadingList();
  }
});

$("#searchInput").addEventListener("input", (e) => {
  state.search = e.target.value;
  $("#searchClear").classList.toggle("hidden", !e.target.value);
  render();
});

$("#searchClear").addEventListener("click", () => {
  state.search = "";
  $("#searchInput").value = "";
  $("#searchClear").classList.add("hidden");
  render();
});

$("#helpBtn").addEventListener("click", () => {
  lastView = state.view === "search" ? "overview" : state.view;
  state.view = "help";
  render();
});

$("#settingsBtn").addEventListener("click", () => {
  lastView = state.view === "search" ? "overview" : state.view;
  state.view = "settings";
  render();
});

$("#importFile").addEventListener("change", async (e) => {
  const file = e.target.files && e.target.files[0];
  if (file) await doImport(file);
  e.target.value = "";
});

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => toast("Copied to clipboard")).catch(() => toast("Copy failed", true));
}

/* ---------- boot ---------- */

(async function init() {
  try {
    data = await StorageService.getStore();
  } catch (e) {
    console.error("[Study Buddy] storage init failed", e);
    data = JSON.parse(JSON.stringify(SB_DEFAULTS));
  }
  render();
})();
