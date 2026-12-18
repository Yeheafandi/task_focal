const socket = io();

const $ = (id) => document.getElementById(id);

/* ---------- Elements ---------- */

const app = $("app");
const presence = $("presence");
const onlineCount = $("online-count");
const onlineLabel = $("online-label");

const gallery = $("gallery");
const skeleton = $("skeleton");
const emptyState = $("empty");
const emptyPick = $("empty-pick");
const boardError = $("board-error");
const boardErrorMsg = $("board-error-msg");
const boardRetry = $("board-retry");
const boardCount = $("board-count");

const activity = $("activity");
const activityEmpty = $("activity-empty");

const uploadForm = $("upload-form");
const dropzone = $("dropzone");
const fileInput = $("file");
const preview = $("preview");
const fileName = $("file-name");
const fileSize = $("file-size");
const fileClear = $("file-clear");
const titleInput = $("title");
const titleCount = $("title-count");
const descriptionInput = $("description");
const uploadBtn = $("upload-btn");
const uploadLabel = $("upload-label");
const formMsg = $("form-msg");

const quoteBox = $("quote");
const quoteText = $("quote-text");
const quoteAuthor = $("quote-author");
const quoteBtn = $("quote-btn");

const editDialog = $("edit-dialog");
const editForm = $("edit-form");
const editThumb = $("edit-thumb");
const editTitle = $("edit-title");
const editDescription = $("edit-description");
const editFile = $("edit-file");
const editFileName = $("edit-file-name");
const editMsg = $("edit-msg");
const editCancel = $("edit-cancel");
const editSave = $("edit-save");

const confirmDialog = $("confirm-dialog");
const confirmThumb = $("confirm-thumb");
const confirmName = $("confirm-name");
const confirmCancel = $("confirm-cancel");
const confirmOk = $("confirm-ok");

const viewer = $("viewer");
const viewerImg = $("viewer-img");
const viewerTitle = $("viewer-title");
const viewerTime = $("viewer-time");
const viewerDesc = $("viewer-desc");
const viewerQuote = $("viewer-quote");
const viewerQuoteText = $("viewer-quote-text");
const viewerQuoteAuthor = $("viewer-quote-author");
const viewerEdit = $("viewer-edit");
const viewerDelete = $("viewer-delete");
const viewerClose = $("viewer-close");

const dropOverlay = $("drop-overlay");
const dropOverlayTitle = $("drop-overlay-title");
const toasts = $("toasts");

/* ---------- State ---------- */

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_ACTIVITY = 8;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const items = new Map();
let boardReady = false;
let pickedFile = null;
let previewUrl = null;
let editPickedFile = null;
let editPreviewUrl = null;
let editingId = null;
let viewingId = null;
let confirmResolve = null;
let hasConnected = false;

const ICONS = {
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/></svg>'
};

// A hand-drawn loop, like a grease pencil circling a print on a light table
const MARK_PATH = "M 24 30 C 70 0, 176 2, 192 66 C 208 138, 198 232, 122 252 C 52 270, 6 226, 8 144 C 10 80, 30 38, 84 16 C 102 9, 120 8, 136 10";

/* ---------- Helpers ---------- */

const request = async (url, options) => {
    const res = await fetch(url, options);
    const body = await res.json().catch(() => ({}));

    if(!res.ok) {
        throw new Error(body.data?.[0]?.message || body.message || "Request failed");
    }

    return body;
}

// XHR instead of fetch so the button can show real upload progress
const uploadWithProgress = (url, formData, onProgress) => new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);

    xhr.upload.addEventListener("progress", (event) => {
        if(event.lengthComputable) onProgress(event.loaded / event.total);
    });
    xhr.upload.addEventListener("load", () => onProgress(1));

    xhr.addEventListener("load", () => {
        let body = {};
        try { body = JSON.parse(xhr.responseText); } catch { body = {}; }

        if(xhr.status >= 200 && xhr.status < 300) return resolve(body);
        reject(new Error(body.data?.[0]?.message || body.message || "Upload failed"));
    });
    xhr.addEventListener("error", () => reject(new Error("The upload didn't reach the server. Check your connection and try again.")));

    xhr.send(formData);
});

const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if(className) node.className = className;
    if(text !== undefined) node.textContent = text;
    return node;
}

const setMessage = (element, text, type) => {
    element.textContent = text || "";
    element.className = type ? `msg ${type}` : "msg";
}

const restartClass = (node, className) => {
    node.classList.remove(className);
    void node.offsetWidth;
    node.classList.add(className);
}

const shake = (node) => {
    restartClass(node, "shake");
    setTimeout(() => node.classList.remove("shake"), 450);
}

const formatSize = (bytes) => {
    if(bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const hashOf = (value) => {
    let hash = 0;
    for(const char of String(value)) hash = (hash * 31 + char.charCodeAt(0)) | 0;
    return Math.abs(hash);
}

// Stable per item, so a print has the same tilt in every open tab
const tiltFor = (id) => ((hashOf(id) % 45) - 22) / 10;
const tapeFor = (id) => ((hashOf(`${id}tape`) % 13) - 6);

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS = [["minute", 60], ["hour", 3600], ["day", 86400], ["week", 604800], ["month", 2592000], ["year", 31536000]];

const timeAgo = (date) => {
    const seconds = (new Date(date).getTime() - Date.now()) / 1000;
    const abs = Math.abs(seconds);

    if(!Number.isFinite(abs)) return "";
    if(abs < 45) return "just now";

    let unit = "minute";
    let size = 60;

    for(const [name, value] of UNITS) {
        if(abs >= value) {
            unit = name;
            size = value;
        }
    }

    return rtf.format(Math.round(seconds / size), unit);
}

const setTime = (node, date) => {
    const value = new Date(date);
    if(Number.isNaN(value.getTime())) return;

    node.dateTime = value.toISOString();
    node.dataset.time = value.toISOString();
    node.textContent = timeAgo(value);
    node.title = value.toLocaleString();
}

const findCard = (id) => gallery.querySelector(`[data-id="${CSS.escape(String(id))}"]`);

/* ---------- Toasts ---------- */

const toast = (text, tone = "ok") => {
    const node = el("div", `toast ${tone}`, text);
    toasts.appendChild(node);

    setTimeout(() => {
        node.classList.add("is-leaving");
        setTimeout(() => node.remove(), 320);
    }, 3400);
}

/* ---------- Dialogs ---------- */

const openDialog = (dialog) => {
    if(dialog.open) return;
    dialog.classList.remove("is-closing");
    dialog.showModal();
}

const closeDialog = (dialog) => {
    if(!dialog.open || dialog.classList.contains("is-closing")) return;

    if(reduceMotion.matches) return dialog.close();

    dialog.classList.add("is-closing");
    setTimeout(() => {
        dialog.classList.remove("is-closing");
        dialog.close();
    }, 200);
}

[editDialog, confirmDialog, viewer].forEach((dialog) => {
    dialog.addEventListener("cancel", (event) => {
        event.preventDefault();
        closeDialog(dialog);
    });

    // Clicking the dimmed backdrop closes the dialog
    dialog.addEventListener("click", (event) => {
        if(event.target === dialog) closeDialog(dialog);
    });
});

/* ---------- Board layout animation (FLIP) ---------- */

const flip = (mutate) => {
    if(reduceMotion.matches) return mutate();

    const cards = [...gallery.children];
    const before = new Map(cards.map((card) => [card, card.getBoundingClientRect()]));

    mutate();

    before.forEach((rect, card) => {
        if(!card.isConnected) return;

        const now = card.getBoundingClientRect();
        const dx = rect.left - now.left;
        const dy = rect.top - now.top;

        if(!dx && !dy) return;

        card.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
            { duration: 560, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }
        );
    });
}

/* ---------- Prints ---------- */

const markCard = (card, label, tone) => {
    const mark = el("div", `print-mark ${tone}`);
    mark.setAttribute("aria-hidden", "true");
    mark.innerHTML = `<svg viewBox="0 0 200 260" preserveAspectRatio="none"><path pathLength="1" d="${MARK_PATH}"/></svg>`;
    mark.appendChild(el("span", "", label));

    card.querySelector(".print-mark")?.remove();
    card.appendChild(mark);

    setTimeout(() => {
        mark.classList.add("is-fading");
        setTimeout(() => mark.remove(), 650);
    }, 5600);
}

const createCard = (item, { index = 0, entering = false, instant = false } = {}) => {
    const card = el("article", "print");
    card.dataset.id = item._id;
    card.style.setProperty("--tilt", `${tiltFor(item._id)}deg`);
    card.style.setProperty("--tape", `${tapeFor(item._id)}deg`);

    if(entering) {
        card.classList.add("is-entering");
        card.style.setProperty("--delay", `${Math.min(index, 12) * 85}ms`);
    }

    card.addEventListener("animationend", (event) => {
        if(event.target === card) card.classList.remove("is-entering", "is-new", "is-updated");
    });

    const photo = el("button", "print-photo");
    photo.type = "button";
    photo.setAttribute("aria-label", `View ${item.title}`);
    photo.addEventListener("click", () => openViewer(item._id));
    if(instant) photo.classList.add("is-instant");

    const img = document.createElement("img");
    img.alt = item.title;
    img.decoding = "async";
    if(entering) img.loading = "lazy";
    img.addEventListener("load", () => photo.classList.add("is-loaded"), { once: true });
    img.addEventListener("error", () => photo.classList.add("is-broken"), { once: true });
    img.src = item.fileUrl;
    photo.appendChild(img);

    const caption = el("div", "print-caption");
    caption.appendChild(el("h3", "", item.title));

    if(item.description) caption.appendChild(el("p", "", item.description));

    if(item.extraData?.text) {
        const quote = el("blockquote", "print-quote", `“${item.extraData.text}”`);
        if(item.extraData.author) quote.appendChild(el("cite", "", item.extraData.author));
        caption.appendChild(quote);
    }

    const foot = el("div", "print-foot");
    const time = el("time", "print-time");
    setTime(time, item.createdAt || Date.now());

    const actions = el("div", "print-actions");

    const editBtn = el("button", "icon-btn");
    editBtn.type = "button";
    editBtn.innerHTML = ICONS.edit;
    editBtn.title = "Edit";
    editBtn.setAttribute("aria-label", `Edit ${item.title}`);
    editBtn.addEventListener("click", () => openEdit(item._id));

    const deleteBtn = el("button", "icon-btn is-danger");
    deleteBtn.type = "button";
    deleteBtn.innerHTML = ICONS.trash;
    deleteBtn.title = "Delete";
    deleteBtn.setAttribute("aria-label", `Delete ${item.title}`);
    deleteBtn.addEventListener("click", () => deleteItem(item._id));

    actions.append(editBtn, deleteBtn);
    foot.append(time, actions);

    card.append(photo, caption, foot);

    return card;
}

const updateCount = () => {
    if(!boardReady) return;

    const count = gallery.querySelectorAll(".print:not(.is-leaving)").length;

    boardCount.textContent = count === 1 ? "1 photo on the board" : `${count} photos on the board`;
    emptyState.hidden = count > 0;
}

const addCard = (item) => {
    items.set(item._id, item);
    if(!boardReady) return;

    const card = createCard(item);
    card.classList.add("is-new");

    flip(() => gallery.prepend(card));
    markCard(card, "new!", "is-new");
    updateCount();
}

const updateCard = (item) => {
    const previous = items.get(item._id);
    items.set(item._id, item);

    const old = findCard(item._id);
    if(!old) return addCard(item);

    // Same image: keep it as is. New image: let it develop again.
    const sameImage = previous?.fileUrl === item.fileUrl;
    const card = createCard(item, { instant: sameImage });
    card.classList.add("is-updated");

    old.replaceWith(card);
    markCard(card, "edited", "is-edited");
}

const removeCard = (id) => {
    items.delete(id);

    const card = findCard(id);
    if(!card || card.classList.contains("is-leaving")) return updateCount();

    card.classList.add("is-leaving");
    card.querySelector(".print-mark")?.remove();

    const finish = () => {
        flip(() => card.remove());
        updateCount();
    }

    if(reduceMotion.matches) return finish();

    // Lifted off the table and tossed aside
    const toss = hashOf(id) % 2 ? 1 : -1;
    card.animate([
        { transform: "translate(0, 0) rotate(0deg) scale(1)", opacity: 1, filter: "blur(0)" },
        { transform: `translate(0, -14px) rotate(${toss * -3}deg) scale(1.04)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${toss * 60}px, 40px) rotate(${toss * 14}deg) scale(0.82)`, opacity: 0, filter: "blur(3px)" }
    ], { duration: 520, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" }).finished.then(finish, finish);
}

/* ---------- Loading the board ---------- */

const setBoardState = (state, message) => {
    skeleton.hidden = state !== "loading";
    boardError.hidden = state !== "error";
    if(state !== "ready") emptyState.hidden = true;
    if(state === "error") {
        boardErrorMsg.textContent = `${message}. Check that the server is running, then try again.`;
        boardCount.textContent = "Not loaded";
    }
    if(state === "loading") boardCount.textContent = "Loading photos…";
}

const loadItems = async () => {
    boardReady = false;
    setBoardState("loading");

    try {
        const body = await request("/api/items");

        items.clear();
        gallery.innerHTML = "";

        body.data.forEach((item, index) => {
            items.set(item._id, item);
            gallery.appendChild(createCard(item, { index, entering: true }));
        });

        boardReady = true;
        setBoardState("ready");
        updateCount();
    } catch(err) {
        setBoardState("error", err.message);
    }
}

boardRetry.addEventListener("click", loadItems);

/* ---------- Quote ---------- */

const swapQuote = (text, author) => {
    if(reduceMotion.matches) {
        quoteText.textContent = text;
        quoteAuthor.textContent = author;
        return;
    }

    quoteBox.classList.add("is-swapping");
    setTimeout(() => {
        quoteText.textContent = text;
        quoteAuthor.textContent = author;
        quoteBox.classList.remove("is-swapping");
    }, 280);
}

const loadQuote = async () => {
    quoteBtn.disabled = true;
    quoteBtn.classList.add("is-loading");

    try {
        const body = await request("/api/items/quote");
        swapQuote(body.data.text, body.data.author);
    } catch(err) {
        swapQuote("The quote service isn't answering right now. Try again in a few seconds.", "");
    }

    quoteBtn.disabled = false;
    quoteBtn.classList.remove("is-loading");
}

quoteBtn.addEventListener("click", loadQuote);

/* ---------- Live activity ---------- */

const addActivity = (text, tone) => {
    const li = el("li", tone);
    const dot = el("span", "activity-dot");
    dot.setAttribute("aria-hidden", "true");

    const time = el("time");
    setTime(time, new Date().toISOString());

    li.append(dot, el("span", "activity-text", text), time);
    activity.prepend(li);
    activityEmpty.hidden = true;

    while(activity.children.length > MAX_ACTIVITY) {
        activity.lastChild.remove();
    }
}

setInterval(() => {
    document.querySelectorAll("time[data-time]").forEach((node) => {
        node.textContent = timeAgo(node.dataset.time);
    });
}, 30000);

/* ---------- Picking a photo to upload ---------- */

const validateFile = (file) => {
    if(!ALLOWED_TYPES.includes(file.type)) return "Only JPEG, PNG and WebP images can be uploaded.";
    if(file.size > MAX_SIZE) return `This file is ${formatSize(file.size)}. The limit is 5 MB.`;
    return null;
}

const clearPicked = () => {
    pickedFile = null;
    fileInput.value = "";
    dropzone.classList.remove("has-file");

    if(previewUrl) {
        const url = previewUrl;
        previewUrl = null;
        setTimeout(() => {
            if(preview.src === url) preview.removeAttribute("src");
            URL.revokeObjectURL(url);
        }, 300);
    }
}

const pickFile = (file) => {
    if(!file) return clearPicked();

    const error = validateFile(file);

    if(error) {
        clearPicked();
        setMessage(formMsg, error, "error");
        shake(dropzone);
        return;
    }

    pickedFile = file;

    if(previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;

    fileName.textContent = file.name;
    fileSize.textContent = formatSize(file.size);

    restartClass(dropzone, "has-file");
    setMessage(formMsg, "");
}

const assignFile = (input, file) => {
    try {
        const transfer = new DataTransfer();
        transfer.items.add(file);
        input.files = transfer.files;
    } catch {
        // Older browsers can't set input.files; the picked file is still kept in memory
    }
}

fileInput.addEventListener("change", () => pickFile(fileInput.files[0]));

fileClear.addEventListener("click", () => {
    clearPicked();
    fileInput.focus();
});

emptyPick.addEventListener("click", () => fileInput.click());

const updateTitleCount = () => {
    const length = titleInput.value.length;
    titleCount.textContent = `${length}/80`;
    titleCount.classList.toggle("is-near", length >= 70);
}

titleInput.addEventListener("input", updateTitleCount);

/* ---------- Upload ---------- */

const setProgress = (value) => {
    uploadBtn.style.setProperty("--progress", value);

    if(value >= 1) {
        uploadBtn.classList.add("is-processing");
        uploadLabel.textContent = "Processing…";
    } else {
        uploadLabel.textContent = `Uploading ${Math.round(value * 100)}%`;
    }
}

const setUploading = (busy) => {
    uploadBtn.disabled = busy;
    uploadBtn.classList.toggle("is-busy", busy);
    app.classList.toggle("is-uploading", busy);

    if(busy) {
        setProgress(0);
    } else {
        uploadBtn.classList.remove("is-processing");
        uploadBtn.style.setProperty("--progress", 0);
        uploadLabel.textContent = "Upload photo";
    }
}

uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();

    if(!pickedFile) {
        setMessage(formMsg, "Choose a photo first.", "error");
        shake(dropzone);
        return;
    }

    if(!title) {
        setMessage(formMsg, "Add a title so people know what they're looking at.", "error");
        shake(titleInput.closest(".field"));
        titleInput.focus();
        return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", descriptionInput.value.trim());
    formData.append("file", pickedFile);

    setUploading(true);
    setMessage(formMsg, "");

    try {
        await uploadWithProgress("/api/items", formData, setProgress);

        uploadForm.reset();
        clearPicked();
        updateTitleCount();
        toast("Photo uploaded");
    } catch(err) {
        setMessage(formMsg, err.message, "error");
    }

    setUploading(false);
});

/* ---------- Drag a photo anywhere on the page ---------- */

let dragDepth = 0;

const hasFiles = (event) => [...(event.dataTransfer?.types || [])].includes("Files");

window.addEventListener("dragenter", (event) => {
    if(!hasFiles(event)) return;
    event.preventDefault();

    dragDepth++;
    dropOverlayTitle.textContent = editDialog.open ? "Release to replace the image" : "Release to add this photo";
    dropOverlay.classList.add("is-active");
});

window.addEventListener("dragover", (event) => {
    if(!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
});

window.addEventListener("dragleave", (event) => {
    if(!hasFiles(event)) return;

    dragDepth = Math.max(0, dragDepth - 1);
    if(!dragDepth) dropOverlay.classList.remove("is-active");
});

window.addEventListener("drop", (event) => {
    if(!hasFiles(event)) return;
    event.preventDefault();

    dragDepth = 0;
    dropOverlay.classList.remove("is-active");

    const file = event.dataTransfer.files[0];
    if(!file) return;

    if(editDialog.open) {
        assignFile(editFile, file);
        pickEditFile(file);
        return;
    }

    assignFile(fileInput, file);
    pickFile(file);

    if(pickedFile) {
        uploadForm.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "nearest" });
        titleInput.focus({ preventScroll: true });
    }
});

/* ---------- Viewer ---------- */

const fillViewer = (item) => {
    viewerImg.src = item.fileUrl;
    viewerImg.alt = item.title;
    viewerTitle.textContent = item.title;
    setTime(viewerTime, item.createdAt || Date.now());

    viewerDesc.textContent = item.description || "";
    viewerDesc.hidden = !item.description;

    const quote = item.extraData;
    viewerQuote.hidden = !quote?.text;
    viewerQuoteText.textContent = quote?.text ? `“${quote.text}”` : "";
    viewerQuoteAuthor.textContent = quote?.author || "";
}

const openViewer = (id) => {
    const item = items.get(id);
    if(!item) return;

    viewingId = id;
    fillViewer(item);
    openDialog(viewer);
}

viewer.addEventListener("close", () => { viewingId = null; });
viewerClose.addEventListener("click", () => closeDialog(viewer));

viewerEdit.addEventListener("click", () => {
    const id = viewingId;
    viewer.close();
    openEdit(id);
});

viewerDelete.addEventListener("click", () => {
    const id = viewingId;
    viewer.close();
    deleteItem(id);
});

/* ---------- Edit ---------- */

const showEditThumb = (src) => {
    editThumb.src = src;
    restartClass(editThumb, "is-developing");
}

const resetEditFile = () => {
    editPickedFile = null;
    editFile.value = "";
    editFileName.textContent = "Keeping the current image";
    editFileName.classList.remove("is-new");

    if(editPreviewUrl) {
        URL.revokeObjectURL(editPreviewUrl);
        editPreviewUrl = null;
    }
}

const pickEditFile = (file) => {
    if(!file) return;

    const error = validateFile(file);

    if(error) {
        resetEditFile();
        const item = items.get(editingId);
        if(item) editThumb.src = item.fileUrl;
        setMessage(editMsg, error, "error");
        return;
    }

    editPickedFile = file;

    if(editPreviewUrl) URL.revokeObjectURL(editPreviewUrl);
    editPreviewUrl = URL.createObjectURL(file);
    showEditThumb(editPreviewUrl);

    editFileName.textContent = file.name;
    editFileName.classList.add("is-new");
    setMessage(editMsg, "");
}

const openEdit = (id) => {
    const item = items.get(id);
    if(!item) return;

    editingId = id;
    editTitle.value = item.title;
    editDescription.value = item.description || "";
    resetEditFile();
    editThumb.src = item.fileUrl;
    editThumb.classList.remove("is-developing");
    setMessage(editMsg, "");

    openDialog(editDialog);
}

editFile.addEventListener("change", () => pickEditFile(editFile.files[0]));
editCancel.addEventListener("click", () => closeDialog(editDialog));

editDialog.addEventListener("close", () => {
    editingId = null;
    resetEditFile();
});

editForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = editTitle.value.trim();

    if(!title) {
        setMessage(editMsg, "The title can't be empty.", "error");
        shake(editTitle.closest(".field"));
        editTitle.focus();
        return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", editDescription.value.trim());
    if(editPickedFile) formData.append("file", editPickedFile);

    editSave.disabled = true;
    editSave.textContent = editPickedFile ? "Uploading…" : "Saving…";
    setMessage(editMsg, "");

    try {
        await request(`/api/items/${editingId}`, { method: "PUT", body: formData });
        closeDialog(editDialog);
        toast("Changes saved");
    } catch(err) {
        setMessage(editMsg, err.message, "error");
    }

    editSave.disabled = false;
    editSave.textContent = "Save changes";
});

/* ---------- Delete ---------- */

const askConfirm = (item) => new Promise((resolve) => {
    confirmResolve = resolve;
    confirmThumb.src = item.fileUrl;
    confirmName.textContent = item.title;
    openDialog(confirmDialog);
});

const settleConfirm = (value) => {
    if(confirmResolve) {
        confirmResolve(value);
        confirmResolve = null;
    }
    closeDialog(confirmDialog);
}

confirmOk.addEventListener("click", () => settleConfirm(true));
confirmCancel.addEventListener("click", () => settleConfirm(false));
confirmDialog.addEventListener("close", () => {
    if(confirmResolve) {
        confirmResolve(false);
        confirmResolve = null;
    }
});

const deleteItem = async (id) => {
    const item = items.get(id);
    if(!item) return;

    const confirmed = await askConfirm(item);
    if(!confirmed) return;

    const card = findCard(id);
    card?.classList.add("is-busy");

    try {
        await request(`/api/items/${id}`, { method: "DELETE" });
        toast("Photo deleted");
    } catch(err) {
        card?.classList.remove("is-busy");
        toast(err.message, "error");
    }
}

/* ---------- Real-time ---------- */

socket.on("connect", () => {
    presence.classList.remove("is-offline");

    // After a dropped connection, reload so nothing missed in between is lost
    if(hasConnected) loadItems();
    hasConnected = true;
});

socket.on("disconnect", () => {
    presence.classList.add("is-offline");
});

socket.on("online_users", (count) => {
    onlineCount.textContent = count;
    onlineLabel.textContent = count === 1 ? "online, just you" : "online";
    restartClass(onlineCount, "bump");
});

socket.on("item_created", (item) => {
    if(findCard(item._id)) updateCard(item);
    else addCard(item);

    addActivity(`“${item.title}” was added`, "created");
});

socket.on("item_updated", (item) => {
    updateCard(item);
    addActivity(`“${item.title}” was edited`, "updated");

    if(viewingId === item._id && viewer.open) fillViewer(item);
});

socket.on("item_deleted", ({ id }) => {
    const title = items.get(id)?.title;

    removeCard(id);
    addActivity(title ? `“${title}” was deleted` : "A photo was deleted", "deleted");

    if(editingId === id && editDialog.open) {
        closeDialog(editDialog);
        toast("Someone else deleted the photo you were editing.", "error");
    }

    if(viewingId === id && viewer.open) closeDialog(viewer);
});

/* ---------- Start ---------- */

loadItems();
loadQuote();
