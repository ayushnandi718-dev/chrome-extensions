import { getActiveTabURL } from "./utils.js";

let currentVideo = "";
let currentTab = null;

const fetchBookmarks = () => {
    return new Promise((resolve) => {
        chrome.storage.sync.get([currentVideo], (obj) => {
            resolve(obj[currentVideo] ? JSON.parse(obj[currentVideo]) : []);
        });
    });
};

const setBookmarkAttributes = (src, eventListener, controlParentElement) => {
    const controlElement = document.createElement("img");

    controlElement.src = "assets/" + src + ".png";
    controlElement.title = src;
    controlElement.addEventListener("click", eventListener);
    controlParentElement.appendChild(controlElement);
};

const addNewBookmark = (bookmarks, bookmark) => {
    const bookmarkTitleElement = document.createElement("div");
    const controlsElement = document.createElement("div");
    const newBookmarkElement = document.createElement("div");

    bookmarkTitleElement.textContent = bookmark.desc;
    bookmarkTitleElement.className = "bookmark-title";
    controlsElement.className = "bookmark-controls";

    setBookmarkAttributes("play", onPlay, controlsElement);
    setBookmarkAttributes("edit", onEdit, controlsElement);
    setBookmarkAttributes("delete", onDelete, controlsElement);

    newBookmarkElement.id = "bookmark-" + bookmark.time;
    newBookmarkElement.className = "bookmark";
    newBookmarkElement.setAttribute("timestamp", bookmark.time);
    newBookmarkElement.appendChild(bookmarkTitleElement);
    newBookmarkElement.appendChild(controlsElement);
    newBookmarkElement.addEventListener("click", onRowClick);

    bookmarks.appendChild(newBookmarkElement);
};

const viewBookmarks = (currentBookmarks = []) => {
    const bookmarksElement = document.getElementById("bookmarks");
    bookmarksElement.innerHTML = "";

    if (currentBookmarks.length > 0) {
        for (const bookmark of currentBookmarks) {
            addNewBookmark(bookmarksElement, bookmark);
        }
    } else {
        bookmarksElement.innerHTML = '<div class="notice">No bookmarks to show</div>';
    }
};

const reloadBookmarks = async () => {
    const bookmarks = await fetchBookmarks();
    viewBookmarks(bookmarks);
};

const onPlay = (e) => {
    e.stopPropagation();

    const bookmarkElement = e.currentTarget.closest(".bookmark");
    const bookmarkTime = bookmarkElement.getAttribute("timestamp");
    if (!bookmarkTime) return;

    chrome.tabs.sendMessage(currentTab.id, {
        type: "PLAY",
        value: bookmarkTime,
    });
};

const onRowClick = (e) => {
    if (e.target.tagName === "IMG" || e.target.tagName === "INPUT") return;
    if (e.target.closest(".bookmark-controls")) return;

    const bookmarkTime = e.currentTarget.getAttribute("timestamp");
    if (!bookmarkTime) return;

    chrome.tabs.sendMessage(currentTab.id, {
        type: "PLAY",
        value: bookmarkTime,
    });
};

const onDelete = async (e) => {
    e.stopPropagation();
    const bookmarkTime = e.target.parentNode.parentNode.getAttribute("timestamp");

    const updated = (await fetchBookmarks()).filter((b) => b.time != bookmarkTime);
    chrome.storage.sync.set({ [currentVideo]: JSON.stringify(updated) }, () => viewBookmarks(updated));
};

const saveBookmark = async (img, time, e) => {
    if (e) e.stopPropagation();

    const bookmarkElement = img.closest(".bookmark");
    const input = bookmarkElement.querySelector(".bookmark-edit-input");
    const newDesc = input.value.trim();
    if (!newDesc) return;

    const updated = (await fetchBookmarks()).map((b) =>
        b.time == time ? { ...b, desc: newDesc } : b
    );
    chrome.storage.sync.set({ [currentVideo]: JSON.stringify(updated) }, () => viewBookmarks(updated));
};

const onEdit = (e) => {
    e.stopPropagation();
    const img = e.target;
    const bookmarkElement = img.closest(".bookmark");
    const time = bookmarkElement.getAttribute("timestamp");
    const titleElement = bookmarkElement.querySelector(".bookmark-title");

    const input = document.createElement("input");
    input.type = "text";
    input.value = titleElement.textContent;
    input.className = "bookmark-edit-input";
    input.addEventListener("keydown", (ke) => {
        if (ke.key === "Enter") saveBookmark(img, time);
        if (ke.key === "Escape") reloadBookmarks();
    });

    titleElement.replaceWith(input);
    input.focus();

    img.removeEventListener("click", onEdit);
    img.src = "assets/save.png";
    img.title = "save";
    img.onclick = (e2) => saveBookmark(img, time, e2);
};

const exportBookmarks = () => {
    chrome.storage.sync.get(null, (data) => {
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "yt-bookmarks.json";
        a.click();
        URL.revokeObjectURL(url);
    });
};

const importBookmarks = (file) => {
    const reader = new FileReader();

    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            chrome.storage.sync.set(data, () => reloadBookmarks());
        } catch (err) {
            alert("Invalid JSON file");
        }
    };

    reader.readAsText(file);
};

document.addEventListener("DOMContentLoaded", async () => {
    currentTab = await getActiveTabURL();
    const url = new URL(currentTab.url);
    const videoId = url.searchParams.get("v");

    const showNotVideoPage = () => {
        const container = document.getElementsByClassName("container")[0];
        container.innerHTML = '<div class="title">This is not a YouTube video page.</div>';
    };

    if (!currentTab.url.includes("youtube.com/watch") || !videoId) {
        showNotVideoPage();
        return;
    }

    currentVideo = videoId;

    const videoThumb = document.getElementById("videoThumb");
    videoThumb.src = "https://i.ytimg.com/vi/" + videoId + "/hqdefault.jpg";

    try {
        const response = await chrome.tabs.sendMessage(currentTab.id, { type: "GET_TITLE" });
        if (response && response.title) {
            document.getElementById("videoTitle").textContent = response.title;
        }
    } catch (err) {}

    document.getElementById("exportBtn").addEventListener("click", exportBookmarks);
    document.getElementById("importBtn").addEventListener("click", () => {
        document.getElementById("importFile").click();
    });
    document.getElementById("importFile").addEventListener("change", (e) => {
        if (e.target.files[0]) importBookmarks(e.target.files[0]);
    });

    reloadBookmarks();
});
