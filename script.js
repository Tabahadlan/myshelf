const STATUS = {
  book: ["Want to read", "Reading", "Finished"],
  film: ["Want to watch", "Finished"],
  playlist: ["Not listened yet", "Favorite"],
};
const ALL_STATUSES = [...new Set(Object.values(STATUS).flat())];
const LABELS = { book: "Book", film: "Film", playlist: "Playlist" };

// Muted colors for items that don't have an image yet
const PLACEHOLDER_COLORS = [
  "#d8c3a5",
  "#b7c4b1",
  "#c9b6c9",
  "#a7bcd0",
  "#e3b5a4",
  "#c5c8a0",
  "#9fb8ad",
  "#d4a5a5",
];

const SORTERS = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  title: (a, b) => a.title.localeCompare(b.title),
  rating: (a, b) => (b.rating || 0) - (a.rating || 0),
};

const STORAGE_KEY = "myshelf:items";
const VIEW_KEY = "myshelf:view";

// ---------- Sample data (shown on the very first visit) ----------
// art = [pattern, background, color 1, color 2]
const SAMPLE_DATA = [
  {
    category: "book",
    title: "Laskar Pelangi",
    status: "Finished",
    rating: 5,
    note: "Read it twice. The friendship between the kids never gets old.",
    art: ["sun", "#f6e0a4", "#e76f51", "#2a9d8f"],
  },
  {
    category: "film",
    title: "Spirited Away",
    status: "Finished",
    rating: 5,
    note: "Every frame looks like a painting.",
    art: ["arcs", "#1d3557", "#a8dadc", "#f1faee"],
  },
  {
    category: "playlist",
    title: "Lo-fi Study Beats",
    status: "Favorite",
    note: "Perfect for coding sessions.",
    search: "lofi study beats",
    art: ["stripes", "#264653", "#2a9d8f", "#e9c46a"],
  },
  {
    category: "book",
    title: "Atomic Habits",
    status: "Reading",
    note: "Chapter 7. Trying the two-minute rule this week.",
    art: ["blocks", "#e9edc9", "#ccd5ae", "#d4a373"],
  },
  {
    category: "film",
    title: "Parasite",
    status: "Finished",
    rating: 4,
    note: "Tense from start to finish.",
    art: ["stripes", "#dad7cd", "#a3b18a", "#344e41"],
  },
  {
    category: "playlist",
    title: "Morning Run",
    status: "Favorite",
    search: "morning run playlist",
    art: ["sun", "#ffe5d9", "#ff7f50", "#ffb703"],
  },
  {
    category: "book",
    title: "Dune",
    status: "Finished",
    rating: 4,
    note: "Slow start, but the world-building is incredible.",
    art: ["arcs", "#e9c46a", "#f4a261", "#bc6c25"],
  },
  {
    category: "film",
    title: "Interstellar",
    status: "Want to watch",
    note: "Save it for a night with good speakers.",
    art: ["sun", "#0b132b", "#6fffe9", "#3a506b"],
  },
  {
    category: "playlist",
    title: "Rainy Day Jazz",
    status: "Not listened yet",
    search: "rainy day jazz",
    art: ["blocks", "#3d405b", "#81b29a", "#f2cc8f"],
  },
  {
    category: "book",
    title: "Bumi Manusia",
    status: "Want to read",
    art: ["stripes", "#fefae0", "#dda15e", "#606c38"],
  },
  {
    category: "film",
    title: "Your Name",
    status: "Want to watch",
    art: ["sun", "#ffcad4", "#f4acb7", "#9d8189"],
  },
  {
    category: "playlist",
    title: "Indonesian Indie Gems",
    status: "Not listened yet",
    search: "indonesian indie playlist",
    art: ["arcs", "#e5e5e5", "#e63946", "#457b9d"],
  },
];

// Generates a small abstract SVG cover, so no image files are needed
function sampleCover(pattern, bg, c1, c2, square = false) {
  const h = square ? 300 : 450;
  const shapes = {
    sun: `<circle cx="150" cy="${h * 0.4}" r="${h * 0.22}" fill="${c1}"/><rect y="${h * 0.72}" width="300" height="${h * 0.28}" fill="${c2}"/>`,
    arcs: `<circle cx="150" cy="${h * 0.5}" r="${h * 0.38}" fill="${c1}"/><circle cx="150" cy="${h * 0.5}" r="${h * 0.24}" fill="${c2}"/><circle cx="150" cy="${h * 0.5}" r="${h * 0.09}" fill="${bg}"/>`,
    blocks: `<rect x="30" y="${h * 0.12}" width="110" height="${h * 0.52}" fill="${c1}"/><rect x="160" y="${h * 0.3}" width="110" height="${h * 0.58}" fill="${c2}"/>`,
    stripes: `<defs><pattern id="s" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="22" height="48" fill="${c1}"/></pattern></defs><rect width="300" height="${h}" fill="url(#s)"/><circle cx="150" cy="${h * 0.5}" r="${h * 0.17}" fill="${c2}"/>`,
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${h}"><rect width="300" height="${h}" fill="${bg}"/>${shapes[pattern]}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function buildSampleItems() {
  return SAMPLE_DATA.map((sample, i) => {
    const { art, search, ...rest } = sample;
    return {
      id: `sample-${i}`,
      rating: 0,
      note: "",
      link: search
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(search)}`
        : "",
      ...rest,
      image: sampleCover(...art, sample.category === "playlist"),
      createdAt: new Date(Date.now() - i * 3600000).toISOString(),
    };
  });
}

let items = loadItems();
let view = loadView();
let activeFilter = "all";
let keyword = "";
let editingId = null;
let detailId = null;
let pendingImage = "";
let lastDeleted = null;
let toastTimer = null;

const itemList = document.getElementById("itemList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const sortSelect = document.getElementById("sortSelect");
const viewBoard = document.getElementById("viewBoard");
const viewShelf = document.getElementById("viewShelf");
const backdrop = document.getElementById("backdrop");
const detail = document.getElementById("detail");
const detailBody = document.getElementById("detailBody");
const formSheet = document.getElementById("formSheet");
const formTitle = document.getElementById("formTitle");
const form = document.getElementById("itemForm");
const categorySelect = document.getElementById("category");
const statusSelect = document.getElementById("status");
const linkField = document.getElementById("linkField");
const imageFile = document.getElementById("imageFile");
const imageUrl = document.getElementById("imageUrl");
const previewWrap = document.getElementById("previewWrap");
const previewImg = document.getElementById("preview");
const toast = document.getElementById("toast");
const toastText = document.getElementById("toastText");

// ---------- Storage ----------
function loadItems() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    // No saved data at all means this is the first visit: start with samples.
    // (An empty list "[]" is different: the user deleted everything on purpose.)
    if (saved === null) {
      const samples = buildSampleItems();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
      } catch (err) {
        // samples are still shown, they just won't be remembered
      }
      return samples;
    }

    return JSON.parse(saved) || [];
  } catch (err) {
    return [];
  }
}

function saveItems() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch (err) {
    alert("Storage is full. Try deleting some items or using smaller images.");
    return false;
  }
}

function loadView() {
  try {
    return localStorage.getItem(VIEW_KEY) === "shelf" ? "shelf" : "board";
  } catch (err) {
    return "board";
  }
}

// ---------- Helpers ----------
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Rating is only available for finished books and films
function hasRating(item) {
  return item.category !== "playlist" && item.status === "Finished";
}

function colorFor(title) {
  let sum = 0;
  for (const ch of title) sum += ch.charCodeAt(0);
  return PLACEHOLDER_COLORS[sum % PLACEHOLDER_COLORS.length];
}

// Shrinks an uploaded image so it fits comfortably in localStorage
function resizeImage(file, maxWidth = 480) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas
          .getContext("2d")
          .drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ---------- Templates ----------
function placeholderTemplate(item, cls) {
  return `<div class="${cls} placeholder placeholder-${item.category}" style="background:${colorFor(item.title)}"><span>${escapeHtml(item.title)}</span></div>`;
}

function coverTemplate(item, cls) {
  if (!item.image) return placeholderTemplate(item, cls);
  return `<img class="${cls}" src="${escapeHtml(item.image)}" alt="" data-fallback-id="${item.id}" loading="lazy">`;
}

function pinTemplate(item) {
  const meta = [item.status];
  if (hasRating(item) && item.rating) meta.push(`★ ${item.rating}`);

  return `
    <article class="pin" data-id="${item.id}" tabindex="0" role="button">
      <div class="pin-media">
        ${coverTemplate(item, "cover")}
        <span class="pin-tag">${LABELS[item.category]}</span>
      </div>
      <div class="pin-info">
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(meta.join(" · "))}</p>
      </div>
    </article>`;
}

function shelfTemplate(item) {
  return `
    <div class="slot slot-${item.category}" data-id="${item.id}" tabindex="0" role="button" aria-label="${escapeHtml(item.title)}">
      <div class="slot-art">${coverTemplate(item, "cover")}</div>
      <div class="ledge"></div>
      <p class="slot-title">${escapeHtml(item.title)}</p>
    </div>`;
}

function starsTemplate(item) {
  if (!hasRating(item)) return "";
  const rating = item.rating || 0;
  let html = "";
  for (let i = 1; i <= 5; i++) {
    html += `<button class="star ${i <= rating ? "on" : ""}" data-value="${i}" aria-label="Rate ${i} out of 5">★</button>`;
  }
  return `<div class="stars">${html}</div>`;
}

function detailTemplate(item) {
  const note = item.note
    ? `<p class="detail-note">${escapeHtml(item.note)}</p>`
    : "";
  const link = item.link
    ? `<a class="btn primary link-btn" href="${escapeHtml(item.link)}" target="_blank" rel="noopener">Open playlist</a>`
    : "";

  return `
    <div class="detail-cover">${coverTemplate(item, "cover")}</div>
    <p class="detail-meta">${LABELS[item.category]} · ${escapeHtml(item.status)}</p>
    <h2 class="detail-title">${escapeHtml(item.title)}</h2>
    ${starsTemplate(item)}
    ${note}
    ${link}
    <div class="actions">
      <button class="btn ghost" data-action="edit">Edit</button>
      <button class="btn ghost danger" data-action="delete">Delete</button>
    </div>`;
}

// ---------- Rendering ----------
function render() {
  const list = items
    .filter((item) => {
      const matchesCategory =
        activeFilter === "all" || item.category === activeFilter;
      const matchesStatus =
        statusFilter.value === "all" || item.status === statusFilter.value;
      const matchesTitle = item.title
        .toLowerCase()
        .includes(keyword.toLowerCase());
      return matchesCategory && matchesStatus && matchesTitle;
    })
    .sort(SORTERS[sortSelect.value]);

  itemList.className = view === "board" ? "board" : "shelf";
  itemList.innerHTML = list
    .map((item) => (view === "board" ? pinTemplate(item) : shelfTemplate(item)))
    .join("");

  emptyState.hidden = list.length > 0;
  emptyState.textContent = items.length
    ? "No items match your filters."
    : "Nothing here yet. Tap + to add your first item.";
}

// The status filter only offers statuses that exist for the chosen category
function refreshStatusFilter() {
  const statuses = activeFilter === "all" ? ALL_STATUSES : STATUS[activeFilter];
  statusFilter.innerHTML =
    `<option value="all">All statuses</option>` +
    statuses.map((s) => `<option value="${s}">${s}</option>`).join("");
}

function setView(next) {
  view = next;
  try {
    localStorage.setItem(VIEW_KEY, view);
  } catch (err) {
    // view preference just won't be remembered
  }
  viewBoard.classList.toggle("active", view === "board");
  viewShelf.classList.toggle("active", view === "shelf");
  viewBoard.setAttribute("aria-pressed", String(view === "board"));
  viewShelf.setAttribute("aria-pressed", String(view === "shelf"));
  render();
}

// ---------- Toast & delete ----------
function showToast(message, duration = 5000) {
  toastText.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, duration);
}

function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove("show");
  lastDeleted = null; // once the toast is gone, the deletion is final
}

function deleteItem(item) {
  const index = items.findIndex((i) => i.id === item.id);
  lastDeleted = { item, index };
  items.splice(index, 1);
  saveItems();
  render();
  closeSheets();
  showToast(`"${item.title}" deleted`);
}

// ---------- Sheets ----------
function openSheet(el) {
  el.classList.add("open");
  backdrop.classList.add("open");
}

function closeSheets() {
  detail.classList.remove("open");
  formSheet.classList.remove("open");
  backdrop.classList.remove("open");
}

function openDetail(id) {
  const item = items.find((i) => i.id === id);
  if (!item) return;
  detailId = id;
  detailBody.innerHTML = detailTemplate(item);
  openSheet(detail);
}

// ---------- Form ----------
function updateFormByCategory() {
  const category = categorySelect.value;
  statusSelect.innerHTML = STATUS[category]
    .map((s) => `<option value="${s}">${s}</option>`)
    .join("");
  linkField.hidden = category !== "playlist";
}

function setPendingImage(src) {
  pendingImage = src;
  if (src) {
    previewImg.src = src;
  } else {
    previewImg.removeAttribute("src");
  }
  previewWrap.hidden = !src;
}

function openForm(item = null) {
  editingId = item ? item.id : null;
  formTitle.textContent = item ? "Edit Item" : "Add Item";

  form.reset();
  if (item) categorySelect.value = item.category;
  updateFormByCategory();

  if (item) {
    statusSelect.value = item.status;
    document.getElementById("title").value = item.title;
    document.getElementById("note").value = item.note || "";
    document.getElementById("link").value = item.link || "";
    if (/^https?:\/\//i.test(item.image || "")) imageUrl.value = item.image;
  }

  setPendingImage(item ? item.image || "" : "");
  detail.classList.remove("open");
  openSheet(formSheet);
}

// ---------- Events ----------
document.getElementById("fab").addEventListener("click", () => openForm());
document.getElementById("cancelBtn").addEventListener("click", closeSheets);
document.getElementById("detailClose").addEventListener("click", closeSheets);
backdrop.addEventListener("click", closeSheets);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSheets();
});

categorySelect.addEventListener("change", updateFormByCategory);

searchInput.addEventListener("input", (e) => {
  keyword = e.target.value;
  render();
});
statusFilter.addEventListener("change", render);
sortSelect.addEventListener("change", render);
viewBoard.addEventListener("click", () => setView("board"));
viewShelf.addEventListener("click", () => setView("shelf"));

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.querySelector(".chip.active").classList.remove("active");
    chip.classList.add("active");
    activeFilter = chip.dataset.filter;
    refreshStatusFilter();
    render();
  });
});

// Open the detail sheet when a pin or shelf item is tapped
itemList.addEventListener("click", (e) => {
  const el = e.target.closest("[data-id]");
  if (el) openDetail(el.dataset.id);
});
itemList.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const el = e.target.closest("[data-id]");
  if (!el) return;
  e.preventDefault();
  openDetail(el.dataset.id);
});

// Stars, edit and delete live inside the detail sheet
detailBody.addEventListener("click", (e) => {
  const item = items.find((i) => i.id === detailId);
  if (!item) return;

  const star = e.target.closest(".star");
  const action = e.target.closest("[data-action]");

  if (star) {
    const value = Number(star.dataset.value);
    item.rating = item.rating === value ? 0 : value; // tap again to clear
    saveItems();
    render();
    detailBody.innerHTML = detailTemplate(item);
  } else if (action && action.dataset.action === "edit") {
    openForm(item);
  } else if (action && action.dataset.action === "delete") {
    deleteItem(item);
  }
});

// If a cover fails to load, swap in the placeholder instead
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (img.tagName !== "IMG" || !img.dataset.fallbackId) return;
    const item = items.find((i) => i.id === img.dataset.fallbackId);
    if (item) img.outerHTML = placeholderTemplate(item, img.className);
  },
  true,
);

imageFile.addEventListener("change", async () => {
  const file = imageFile.files[0];
  if (!file) return;
  try {
    setPendingImage(await resizeImage(file));
    imageUrl.value = "";
  } catch (err) {
    alert("Could not read that image. Please try another file.");
  }
});

imageUrl.addEventListener("change", () => {
  const url = imageUrl.value.trim();
  if (/^https?:\/\//i.test(url)) {
    setPendingImage(url);
    imageFile.value = "";
  }
});

previewImg.addEventListener("error", () => {
  if (!pendingImage) return;
  alert("That image could not be loaded.");
  setPendingImage("");
  imageUrl.value = "";
});

document.getElementById("removeImage").addEventListener("click", () => {
  setPendingImage("");
  imageFile.value = "";
  imageUrl.value = "";
});

document.getElementById("toastUndo").addEventListener("click", () => {
  if (!lastDeleted) return;
  items.splice(lastDeleted.index, 0, lastDeleted.item);
  saveItems();
  render();
  hideToast();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const category = categorySelect.value;
  let link = document.getElementById("link").value.trim();
  if (category !== "playlist" || !/^https?:\/\//i.test(link)) link = "";

  const data = {
    category,
    title: document.getElementById("title").value.trim(),
    status: statusSelect.value,
    note: document.getElementById("note").value.trim(),
    link,
    image: pendingImage,
  };

  if (editingId) {
    const item = items.find((i) => i.id === editingId);
    Object.assign(item, data);
    if (!hasRating(item)) item.rating = 0;
  } else {
    items.unshift({
      id: Date.now().toString(),
      ...data,
      rating: 0,
      createdAt: new Date().toISOString(),
    });
  }

  saveItems();
  render();
  closeSheets();
});

// ---------- Init ----------
refreshStatusFilter();
setView(view);
