(() => {
    let youtubeLeftControls, youtubePlayer;
    let currentVideo = "";
    let currentVideoBookmarks = [];
    let bookmarkBtn = null;

    const log = (...args) => console.log("[YT-Bookmark]", ...args);

    const getVideoIdFromUrl = () => {
        try {
            return new URL(window.location.href).searchParams.get("v") || "";
        } catch (err) {
            return "";
        }
    };

    const findVideo = (root) => {
        const direct = root.querySelector("video");
        if (direct) return direct;

        for (const el of root.querySelectorAll("*")) {
            if (el.shadowRoot) {
                const found = findVideo(el.shadowRoot);
                if (found) return found;
            }
        }
        return null;
    };

    const getPlayer = () => findVideo(document);

    const fetchBookmarks = () => {
        return new Promise((resolve) => {
            chrome.storage.sync.get([currentVideo], (obj) => {
                resolve(obj[currentVideo] ? JSON.parse(obj[currentVideo]) : []);
            });
        });
    };

    const flashBookmarkButton = () => {
        if (!bookmarkBtn) return;
        bookmarkBtn.style.opacity = "0.4";
        setTimeout(() => {
            if (bookmarkBtn) bookmarkBtn.style.opacity = "1";
        }, 200);
    };

    const showToast = (message) => {
        let overlay = document.querySelector(".yt-bookmark-toast");
        if (!overlay) {
            overlay = document.createElement("div");
            overlay.className = "yt-bookmark-toast";
            overlay.style.cssText =
                "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;" +
                "justify-content:center;background:rgba(0,0,0,0.5);" +
                "backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);" +
                "opacity:0;transition:opacity .2s ease;";

            const card = document.createElement("div");
            card.className = "yt-bookmark-toast-card";
            card.style.cssText =
                "background:#1f1f1f;color:#e8e8e8;border:1px solid #333;border-radius:12px;" +
                "padding:28px 36px;text-align:center;font-family:'Segoe UI',Roboto,Arial,sans-serif;" +
                "font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,0.5);" +
                "transform:scale(0.9);transition:transform .2s ease;";

            const check = document.createElement("div");
            check.textContent = "\u2713";
            check.style.cssText =
                "width:52px;height:52px;line-height:52px;border-radius:50%;" +
                "background:#22c55e;color:#fff;font-size:30px;font-weight:bold;" +
                "margin:0 auto 14px;";

            const text = document.createElement("div");
            text.className = "yt-bookmark-toast-text";

            card.appendChild(check);
            card.appendChild(text);
            overlay.appendChild(card);
            document.body.appendChild(overlay);
        }

        const card = overlay.querySelector(".yt-bookmark-toast-card");
        overlay.style.display = "flex";
        overlay.style.pointerEvents = "auto";
        overlay.querySelector(".yt-bookmark-toast-text").textContent = message;
        requestAnimationFrame(() => {
            overlay.style.opacity = "1";
            card.style.transform = "scale(1)";
        });

        clearTimeout(showToast._timer);
        showToast._timer = setTimeout(() => {
            overlay.style.opacity = "0";
            card.style.transform = "scale(0.9)";
            setTimeout(() => {
                overlay.style.display = "none";
            }, 300);
        }, 1500);
    };

    const addNewBookmarkEventHandler = async () => {
        if (!currentVideo) currentVideo = getVideoIdFromUrl();

        youtubePlayer = youtubePlayer || getPlayer();
        if (!youtubePlayer) {
            log("ERROR: player (video element) not found");
            return;
        }

        const currentTime = youtubePlayer.currentTime;
        if (typeof currentTime !== "number" || isNaN(currentTime)) {
            log("ERROR: invalid currentTime:", currentTime);
            return;
        }

        const newBookmark = {
            time: currentTime,
            desc: "Bookmark at " + getTime(currentTime),
        };

        currentVideoBookmarks = await fetchBookmarks();
        currentVideoBookmarks.push(newBookmark);
        currentVideoBookmarks.sort((a, b) => a.time - b.time);

        await chrome.storage.sync.set({
            [currentVideo]: JSON.stringify(currentVideoBookmarks),
        });

        log("saved bookmark:", newBookmark, "for video:", currentVideo);
        flashBookmarkButton();
        showToast("Bookmark saved at " + getTime(currentTime));
    };

    const ensureBookmarkButton = () => {
        if (bookmarkBtn && bookmarkBtn.isConnected) return true;

        youtubeLeftControls = document.querySelector(".ytp-left-controls");
        const fallback = document.querySelector(
            ".ytp-chrome-controls, .ytp-right-controls, #movie_player"
        );
        const container = youtubeLeftControls || fallback;
        if (!container) return false;

        bookmarkBtn = document.createElement("img");
        bookmarkBtn.src = chrome.runtime.getURL("assets/bookmark.png");
        bookmarkBtn.className = "ytp-button bookmark-btn";
        bookmarkBtn.title = "Click to bookmark current timestamp";
        bookmarkBtn.addEventListener("click", addNewBookmarkEventHandler);

        container.appendChild(bookmarkBtn);
        log("bookmark button added to:", container.className || container.id);
        return true;
    };

    const newVideoLoaded = async () => {
        currentVideo = currentVideo || getVideoIdFromUrl();
        if (currentVideo) currentVideoBookmarks = await fetchBookmarks();
        ensureBookmarkButton();
    };

    let attempts = 0;
    const tryInit = () => {
        youtubePlayer = youtubePlayer || getPlayer();
        if (ensureBookmarkButton()) return;
        if (attempts++ < 50) setTimeout(tryInit, 500);
    };

    chrome.runtime.onMessage.addListener((obj, sender, response) => {
        const { type, value, videoId } = obj;

        if (type === "NEW") {
            currentVideo = videoId;
            newVideoLoaded();
        } else if (type === "PLAY") {
            const player = youtubePlayer || getPlayer();
            if (player) player.currentTime = value;
        } else if (type === "DELETE") {
            currentVideoBookmarks = currentVideoBookmarks.filter((b) => b.time != value);
            chrome.storage.sync.set({ [currentVideo]: JSON.stringify(currentVideoBookmarks) });
            response(currentVideoBookmarks);
        } else if (type === "BOOKMARK") {
            addNewBookmarkEventHandler();
        } else if (type === "GET_TITLE") {
            response({ title: document.title.replace(" - YouTube", "") });
        }
    });

    log("content script loaded, videoId:", getVideoIdFromUrl());
    tryInit();
})();

const getTime = t => {
    var date = new Date(0);
    date.setSeconds(t);

    return date.toISOString().substr(11, 8);
};
