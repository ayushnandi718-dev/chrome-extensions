function sbShowToast(message, ok) {
  if (document.getElementById("sb-toast")) document.getElementById("sb-toast").remove();
  const toast = document.createElement("div");
  toast.id = "sb-toast";
  toast.textContent = message;
  toast.style.cssText =
    "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);" +
    "background:#1b1f2b;color:#e6e9f0;border:1px solid #2a2f3d;" +
    (ok ? "border-left:3px solid #4ade80;" : "border-left:3px solid #f87171;") +
    "padding:10px 18px;border-radius:10px;font:13px/1.4 'Segoe UI',system-ui,sans-serif;" +
    "z-index:2147483647;box-shadow:0 10px 40px rgba(0,0,0,.5);transition:opacity .3s;";
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 320);
  }, 2200);
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === "study-get-page-info") {
    const meta = (name) => {
      const el = document.querySelector(
        `meta[name="${name}"], meta[property="og:${name}"], meta[property="article:${name}"]`
      );
      return el ? el.getAttribute("content") || "" : "";
    };
    sendResponse({
      title: document.title,
      url: location.href,
      hostname: location.hostname,
      author: meta("author"),
      site: meta("site_name") || meta("application-name") || meta("publisher") || "",
      date: meta("published_time") || meta("date") || meta("modified_time") || "",
    });
  } else if (msg && msg.type === "study-get-selection") {
    sendResponse({ text: (window.getSelection() ? window.getSelection().toString() : "").trim() });
  } else if (msg && msg.type === "study-toast") {
    sbShowToast(msg.message || "", !!msg.ok);
  }
});
