/* CampusFind — Application Controller */
(function () {
  const { CATEGORIES, LOCATIONS, getInitialItems } = window.CampusSeedData;
  const DB = window.CampusDB;
  const Icons = window.CampusIcons;

  const MAX_PHOTOS = 3;
  const MAX_IMAGE_DIM = 1200;
  const THEME_KEY = "campusfind_theme";
  const VIEW_KEY = "campusfind_view";

  const STOPWORDS = new Set([
    "the", "and", "for", "with", "that", "this", "from", "near", "left",
    "found", "lost", "item", "have", "been", "inside", "outside", "after",
    "before", "into", "your", "their", "they", "them", "very", "just",
    "about", "some", "back", "side", "floor", "room", "building", "campus"
  ]);

  const state = {
    items: [],
    status: "all",       // all | lost | found | returned
    category: "all",
    location: "all",
    dateRange: "all",    // all | 1 | 7 | 30
    hasPhoto: false,
    sort: "newest",      // newest | event_newest | oldest | title_asc
    query: "",
    view: localStorage.getItem(VIEW_KEY) || "grid",
    uploadedPhotos: [],  // data URLs currently staged in the report form
    editingId: null,
    activeDetailId: null,
    detailGalleryIndex: 0,
    lightboxPhotos: [],
    lightboxIndex: 0
  };

  // DOM Helper
  const $ = (id) => document.getElementById(id);

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    const trimmed = (query || "").trim();
    if (!trimmed) return safe;
    const tokens = trimmed
      .split(/\s+/)
      .filter((t) => t.length >= 2)
      .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!tokens.length) return safe;
    const re = new RegExp(`(${tokens.join("|")})`, "gi");
    return safe.replace(re, '<mark class="hl">$1</mark>');
  }

  function getCategory(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
  }

  function formatRelativeTime(iso) {
    if (!iso) return "";
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days === 1) return "Yesterday";
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function formatDateDisplay(dateStr, timeStr) {
    if (!dateStr) return "Unknown date";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return escapeHtml(dateStr);
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const formatted = d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    if (!timeStr) return formatted;
    return `${formatted} · ${formatTime12h(timeStr)}`;
  }

  function formatTime12h(timeStr) {
    const [hh, mm] = timeStr.split(":").map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return timeStr;
    const suffix = hh >= 12 ? "PM" : "AM";
    const h12 = hh % 12 || 12;
    return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  }

  function todayDateInputValue() {
    const d = new Date();
    const tzOffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzOffset).toISOString().slice(0, 10);
  }

  function initials(name) {
    const parts = String(name || "?").trim().split(/\s+/);
    return (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
  }

  function isEmail(str) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(str || "").trim());
  }

  function showToast(message, type = "info") {
    const container = $("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    const iconName = type === "success" ? "checkCircle" : type === "error" ? "alertCircle" : "info";
    toast.innerHTML = `<span class="toast-icon">${Icons.svg(iconName)}</span><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(8px)";
      toast.style.transition = "all 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  /* Theme */
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = saved || (prefersDark ? "dark" : "light");
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    $("themeIconSlot").innerHTML = Icons.svg(theme === "dark" ? "sun" : "moon");
    const toggleLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
    $("themeToggleBtn").setAttribute("aria-label", toggleLabel);
    $("themeToggleBtn").setAttribute("title", toggleLabel);
  }

  /* Populate static selectors */
  function populateSelectors() {
    // Report form category
    const itemCategory = $("itemCategory");
    itemCategory.innerHTML = CATEGORIES.map(
      (c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.label)}</option>`
    ).join("");

    // Report form location
    const itemLocation = $("itemLocation");
    itemLocation.innerHTML =
      LOCATIONS.map((loc) => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)}</option>`).join("") +
      `<option value="__custom__">Other Campus Area...</option>`;

    // Filter location dropdown (updated dynamically when custom locations exist)
    refreshLocationFilterOptions();

    // Category filter pills
    renderCategoryBar();
  }

  function getAllLocations() {
    const set = new Set(LOCATIONS);
    state.items.forEach((item) => {
      if (item.location) set.add(item.location);
    });
    return Array.from(set);
  }

  function refreshLocationFilterOptions() {
    const select = $("locationFilter");
    const current = state.location;
    const locations = getAllLocations();
    select.innerHTML =
      `<option value="all">All locations</option>` +
      locations.map((loc) => `<option value="${escapeHtml(loc)}">${escapeHtml(loc)}</option>`).join("");
    select.value = locations.includes(current) ? current : "all";
    if (select.value !== current) state.location = "all";
  }

  function renderCategoryBar() {
    const bar = $("categoryBar");
    const allActive = state.category === "all";
    const pills = [
      `<button type="button" class="category-pill ${allActive ? "active" : ""}" data-category="all">
        ${Icons.svg("grid")}<span>All Categories</span>
      </button>`
    ];
    CATEGORIES.forEach((c) => {
      const active = state.category === c.id;
      pills.push(
        `<button type="button" class="category-pill ${active ? "active" : ""}" data-category="${escapeHtml(c.id)}">
          ${Icons.svg(c.icon)}<span>${escapeHtml(c.label)}</span>
        </button>`
      );
    });
    bar.innerHTML = pills.join("");
  }

  function renderCampusZones() {
    const bar = $("campusZonesBar");
    const counts = {};
    state.items.forEach((item) => {
      if (item.status === "open" && item.location) {
        counts[item.location] = (counts[item.location] || 0) + 1;
      }
    });

    const locations = getAllLocations().sort((a, b) => (counts[b] || 0) - (counts[a] || 0));
    bar.innerHTML = locations
      .map((loc) => {
        const count = counts[loc] || 0;
        const active = state.location === loc;
        return `<button type="button" class="zone-chip ${active ? "active" : ""}" data-location="${escapeHtml(loc)}">
          <span>${escapeHtml(loc)}</span>
          <span class="zone-count">${count}</span>
        </button>`;
      })
      .join("");

    $("clearLocationChipBtn").classList.toggle("hidden", state.location === "all");
  }

  /* Filtering & Sorting */
  function getFilteredItems() {
    const q = state.query.trim().toLowerCase();
    const now = Date.now();

    const filtered = state.items.filter((item) => {
      if (state.status === "lost" && !(item.type === "lost" && item.status === "open")) return false;
      if (state.status === "found" && !(item.type === "found" && item.status === "open")) return false;
      if (state.status === "returned" && item.status !== "returned") return false;

      if (state.category !== "all" && item.category !== state.category) return false;
      if (state.location !== "all" && item.location !== state.location) return false;

      if (state.hasPhoto && (!Array.isArray(item.photos) || item.photos.length === 0)) return false;

      if (state.dateRange !== "all") {
        const days = Number(state.dateRange);
        const refDate = item.eventDate
          ? new Date(item.eventDate + "T23:59:59").getTime()
          : new Date(item.createdAt).getTime();
        if (now - refDate > days * 86400000 + 86400000 * 0.1) return false;
      }

      if (q) {
        const catLabel = getCategory(item.category).label;
        const haystack = [
          item.title,
          item.description,
          item.location,
          item.spot,
          item.color,
          item.marks,
          item.handoff,
          item.contactName,
          catLabel,
          item.type,
          item.status === "returned" ? "returned resolved reunited" : ""
        ]
          .join(" ")
          .toLowerCase();
        const terms = q.split(/\s+/).filter(Boolean);
        if (!terms.every((term) => haystack.includes(term))) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      if (state.sort === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (state.sort === "event_newest") {
        const da = a.eventDate || a.createdAt.slice(0, 10);
        const db = b.eventDate || b.createdAt.slice(0, 10);
        return db.localeCompare(da) || new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (state.sort === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      // default: newest reported
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return filtered;
  }

  /* Match Suggestion Engine */
  function tokenize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  }

  function findPossibleMatches(target) {
    if (!target || target.status === "returned") return [];
    const targetTokens = new Set(tokenize(`${target.title} ${target.description} ${target.color} ${target.marks}`));

    const candidates = state.items.filter(
      (i) => i.id !== target.id && i.status === "open" && i.type !== target.type
    );

    const scored = candidates
      .map((item) => {
        let score = 0;
        if (item.category === target.category) score += 35;
        if (item.location && target.location && item.location.toLowerCase() === target.location.toLowerCase()) {
          score += 28;
        }
        if (item.color && target.color) {
          const c1 = item.color.toLowerCase();
          const c2 = target.color.toLowerCase();
          if (c1 === c2 || c1.includes(c2) || c2.includes(c1)) score += 15;
        }

        const candTokens = tokenize(`${item.title} ${item.description} ${item.color} ${item.marks}`);
        let overlap = 0;
        const seen = new Set();
        candTokens.forEach((tok) => {
          if (!seen.has(tok) && targetTokens.has(tok)) {
            seen.add(tok);
            overlap++;
          }
        });
        score += Math.min(overlap * 9, 30);

        // Date proximity bonus
        if (item.eventDate && target.eventDate) {
          const diffDays = Math.abs(
            (new Date(item.eventDate) - new Date(target.eventDate)) / 86400000
          );
          if (diffDays <= 2) score += 12;
          else if (diffDays <= 7) score += 5;
        }

        return { item, score: Math.min(score, 99) };
      })
      .filter((entry) => entry.score >= 35)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return scored;
  }

  /* Rendering */
  function updateCounts() {
    const activeLost = state.items.filter((i) => i.type === "lost" && i.status === "open").length;
    const activeFound = state.items.filter((i) => i.type === "found" && i.status === "open").length;
    const returned = state.items.filter((i) => i.status === "returned").length;
    const locSet = new Set(state.items.map((i) => i.location).filter(Boolean));

    $("statLostCount").textContent = activeLost;
    $("statFoundCount").textContent = activeFound;
    $("statReturnedCount").textContent = returned;
    $("statLocationsCount").textContent = Math.max(locSet.size, LOCATIONS.length);

    $("countAll").textContent = state.items.length;
    $("countLost").textContent = activeLost;
    $("countFound").textContent = activeFound;
    $("countReturned").textContent = returned;
  }

  function renderStatusTabs() {
    document.querySelectorAll(".status-tab").forEach((btn) => {
      const isActive = btn.dataset.status === state.status;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
  }

  function renderActiveFilterChips() {
    const chips = [];
    if (state.query.trim()) {
      chips.push({ label: `Search: "${state.query.trim()}"`, clear: "query" });
    }
    if (state.status !== "all") {
      chips.push({ label: `Status: ${state.status[0].toUpperCase() + state.status.slice(1)}`, clear: "status" });
    }
    if (state.category !== "all") {
      chips.push({ label: getCategory(state.category).label, clear: "category" });
    }
    if (state.location !== "all") {
      chips.push({ label: state.location, clear: "location" });
    }
    if (state.dateRange !== "all") {
      chips.push({ label: `Last ${state.dateRange === "1" ? "24h" : state.dateRange + " days"}`, clear: "dateRange" });
    }
    if (state.hasPhoto) {
      chips.push({ label: "Has photo", clear: "hasPhoto" });
    }

    const wrap = $("activeFilters");
    if (!chips.length) {
      wrap.innerHTML = "";
      return;
    }

    wrap.innerHTML =
      chips
        .map(
          (c) => `<span class="filter-chip">
            <span>${escapeHtml(c.label)}</span>
            <button type="button" data-clear-filter="${c.clear}" aria-label="Remove filter ${escapeHtml(c.label)}">
              ${Icons.svg("x")}
            </button>
          </span>`
        )
        .join("") +
      `<button type="button" class="link-btn" id="inlineClearAllBtn" style="margin-left:4px;">Clear all</button>`;

    const inlineClear = $("inlineClearAllBtn");
    if (inlineClear) inlineClear.addEventListener("click", resetAllFilters);
  }

  function renderItems() {
    updateCounts();
    refreshLocationFilterOptions();
    renderCampusZones();
    renderCategoryBar();
    renderStatusTabs();
    renderActiveFilterChips();

    const filtered = getFilteredItems();
    const container = $("itemsContainer");
    const emptyState = $("emptyState");

    container.className = state.view === "list" ? "items-list" : "items-grid";
    $("gridViewBtn").classList.toggle("active", state.view === "grid");
    $("listViewBtn").classList.toggle("active", state.view === "list");

    const countText = filtered.length === 1 ? "Showing 1 item" : `Showing ${filtered.length} items`;
    $("resultsCountText").textContent =
      state.query.trim() ? `${countText} for "${state.query.trim()}"` : countText;

    if (filtered.length === 0) {
      container.innerHTML = "";
      emptyState.classList.remove("hidden");
      $("emptyStateText").textContent = state.items.length === 0
        ? "No items have been reported yet. Be the first to post a lost or found item!"
        : "Try broader search keywords, another campus building, or clear your active filters.";
      return;
    }

    emptyState.classList.add("hidden");
    container.innerHTML = filtered.map(renderItemCard).join("");
  }

  function renderItemCard(item) {
    const cat = getCategory(item.category);
    const isReturned = item.status === "returned";
    const statusBadge = isReturned
      ? `<span class="badge badge-returned">${Icons.svg("checkCircle")} Returned</span>`
      : item.type === "lost"
      ? `<span class="badge badge-lost">${Icons.svg("alertCircle")} Lost</span>`
      : `<span class="badge badge-found">${Icons.svg("packageCheck")} Found</span>`;

    const rewardBadge =
      !isReturned && item.type === "lost" && item.reward
        ? `<span class="badge badge-reward">${Icons.svg("award")} Reward</span>`
        : "";

    const photos = Array.isArray(item.photos) ? item.photos : [];
    const mediaHtml = photos.length
      ? `<img src="${photos[0]}" alt="${escapeHtml(item.title)}" loading="lazy" />
         ${photos.length > 1 ? `<span class="badge-photo-count">${Icons.svg("image")} ${photos.length}</span>` : ""}`
      : `<div class="card-no-photo">${Icons.svg(cat.icon)}<span>No photo attached</span></div>`;

    const dateLabel = item.type === "lost" ? "Lost" : "Found";

    return `
      <button type="button" class="item-card ${isReturned ? "card-returned-overlay" : ""}" data-item-id="${escapeHtml(item.id)}">
        <div class="card-media">
          ${mediaHtml}
          <div class="card-media-badges">
            ${statusBadge}
            ${rewardBadge}
          </div>
        </div>
        <div class="card-body">
          <div class="card-meta-top">
            <span class="cat-tag">${Icons.svg(cat.icon)} ${escapeHtml(cat.label)}</span>
            <span class="time-tag">${escapeHtml(formatRelativeTime(item.createdAt))}</span>
          </div>
          <h3 class="card-title">${highlightText(item.title, state.query)}</h3>
          <p class="card-desc">${highlightText(item.description, state.query)}</p>
          <div class="card-footer">
            <span class="card-location">
              ${Icons.svg("mapPin")}
              <span>${highlightText(item.location, state.query)}</span>
            </span>
            <span class="card-date">${dateLabel} ${escapeHtml(formatShortDate(item.eventDate))}</span>
          </div>
        </div>
      </button>
    `;
  }

  function formatShortDate(dateStr) {
    if (!dateStr) return "";
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  function resetAllFilters() {
    state.status = "all";
    state.category = "all";
    state.location = "all";
    state.dateRange = "all";
    state.hasPhoto = false;
    state.query = "";
    $("heroSearchInput").value = "";
    $("searchClearBtn").classList.add("hidden");
    $("dateFilter").value = "all";
    $("hasPhotoFilter").checked = false;
    renderItems();
  }

  /* Report Modal (Create / Edit) */
  function openReportModal(type = "lost", existingItem = null) {
    state.editingId = existingItem ? existingItem.id : null;
    state.uploadedPhotos = existingItem && Array.isArray(existingItem.photos)
      ? [...existingItem.photos]
      : [];

    clearFormErrors();
    $("reportForm").reset();

    const radioValue = existingItem ? existingItem.type : type;
    const radio = document.querySelector(`input[name="itemType"][value="${radioValue}"]`);
    if (radio) radio.checked = true;

    $("editItemId").value = state.editingId || "";
    $("itemDate").value = existingItem ? existingItem.eventDate : todayDateInputValue();
    $("itemDate").max = todayDateInputValue();

    if (existingItem) {
      $("itemTitle").value = existingItem.title || "";
      $("itemCategory").value = existingItem.category || "other";
      $("itemColor").value = existingItem.color || "";
      $("itemSpot").value = existingItem.spot || "";
      $("itemTime").value = existingItem.eventTime || "";
      $("itemHandoff").value = existingItem.handoff || "Keeping it safe with me";
      $("itemReward").value = existingItem.reward || "";
      $("itemDescription").value = existingItem.description || "";
      $("itemMarks").value = existingItem.marks || "";
      $("contactName").value = existingItem.contactName || "";
      $("contactInfo").value = existingItem.contactInfo || "";

      if (LOCATIONS.includes(existingItem.location)) {
        $("itemLocation").value = existingItem.location;
        $("customLocationGroup").classList.add("hidden");
      } else {
        $("itemLocation").value = "__custom__";
        $("customLocationGroup").classList.remove("hidden");
        $("customLocationInput").value = existingItem.location || "";
      }
    } else {
      $("customLocationGroup").classList.add("hidden");
      $("customLocationInput").value = "";
    }

    updateReportFormMode(radioValue, Boolean(existingItem));
    updateDescriptionCounter();
    renderPhotoPreviews();
    openModal($("reportModal"));
    setTimeout(() => $("itemTitle").focus(), 60);
  }

  function updateReportFormMode(type, isEdit = Boolean(state.editingId)) {
    const isFound = type === "found";
    $("reportModalTitle").textContent = isEdit
      ? `Edit ${isFound ? "Found" : "Lost"} Item Report`
      : `Report a ${isFound ? "Found" : "Lost"} Item`;
    $("reportModalSubtitle").textContent = isFound
      ? "Share a photo and where you found it so the owner can recognize and claim it."
      : "Upload clear photos and details so others on campus can help spot it.";

    $("locationLabel").innerHTML = `${isFound ? "Where Found on Campus" : "Last Seen Campus Location"} <span class="req">*</span>`;
    $("dateLabel").innerHTML = `${isFound ? "Date Found" : "Date Lost"} <span class="req">*</span>`;
    $("handoffGroup").classList.toggle("hidden", !isFound);
    $("rewardGroup").classList.toggle("hidden", isFound);

    $("descriptionTip").textContent = isFound
      ? "Tip: Keep one secret detail private so you can verify the true owner."
      : "Be descriptive — clear details power automatic matching.";

    const submitBtn = $("submitReportBtn");
    submitBtn.className = `btn ${isFound ? "btn-found" : "btn-lost"}`;
    $("submitReportLabel").textContent = isEdit
      ? "Save Changes"
      : isFound
      ? "Submit Found Report"
      : "Submit Lost Report";
  }

  function updateDescriptionCounter() {
    const len = $("itemDescription").value.length;
    $("descCharCount").textContent = `${len} / 800`;
  }

  function clearFormErrors() {
    ["photoError", "titleError", "categoryError", "locationError", "dateError", "descriptionError", "nameError", "contactError"].forEach(
      (id) => {
        const el = $(id);
        el.textContent = "";
        el.classList.add("hidden");
      }
    );
    document.querySelectorAll("#reportForm .invalid").forEach((el) => el.classList.remove("invalid"));
  }

  function setFieldError(errorId, inputEl, message) {
    const err = $(errorId);
    err.textContent = message;
    err.classList.remove("hidden");
    if (inputEl) inputEl.classList.add("invalid");
  }

  /* Image Upload & Client-Side Compression */
  function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const photoErr = $("photoError");
    photoErr.classList.add("hidden");

    const remaining = MAX_PHOTOS - state.uploadedPhotos.length;
    if (remaining <= 0) {
      setFieldError("photoError", null, `You can upload up to ${MAX_PHOTOS} photos per item.`);
      return;
    }

    const validFiles = files.filter((f) => f.type.startsWith("image/"));
    if (validFiles.length !== files.length) {
      setFieldError("photoError", null, "Only image files (JPG, PNG, WebP, GIF) are supported.");
    }

    const toProcess = validFiles.slice(0, remaining);
    if (validFiles.length > remaining) {
      showToast(`Only the first ${remaining} photo(s) were added (max ${MAX_PHOTOS}).`, "info");
    }

    Promise.all(toProcess.map(compressImage))
      .then((results) => {
        state.uploadedPhotos.push(...results.filter(Boolean));
        renderPhotoPreviews();
      })
      .catch(() => {
        setFieldError("photoError", null, "Could not process one of the selected images.");
      });
  }

  function compressImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;
          if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
            const ratio = Math.min(MAX_IMAGE_DIM / width, MAX_IMAGE_DIM / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          try {
            const compressed = canvas.toDataURL("image/jpeg", 0.82);
            resolve(compressed);
          } catch {
            resolve(reader.result);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderPhotoPreviews() {
    const grid = $("photoPreviewGrid");
    grid.innerHTML = state.uploadedPhotos
      .map(
        (src, idx) => `
        <div class="photo-preview-item">
          <img src="${src}" alt="Uploaded item preview ${idx + 1}" />
          ${idx === 0 ? `<span class="photo-preview-cover">Cover</span>` : ""}
          <button type="button" class="photo-remove-btn" data-remove-photo="${idx}" aria-label="Remove photo ${idx + 1}">
            ${Icons.svg("x")}
          </button>
        </div>`
      )
      .join("");

    const dropzone = $("photoDropzone");
    dropzone.classList.toggle("hidden", state.uploadedPhotos.length >= MAX_PHOTOS);
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    clearFormErrors();

    const type = document.querySelector('input[name="itemType"]:checked')?.value || "lost";
    const title = $("itemTitle").value.trim();
    const category = $("itemCategory").value;
    const color = $("itemColor").value.trim();
    const locationChoice = $("itemLocation").value;
    const location = locationChoice === "__custom__" ? $("customLocationInput").value.trim() : locationChoice;
    const spot = $("itemSpot").value.trim();
    const eventDate = $("itemDate").value;
    const eventTime = $("itemTime").value;
    const handoff = type === "found" ? $("itemHandoff").value : "";
    const reward = type === "lost" ? $("itemReward").value.trim() : "";
    const description = $("itemDescription").value.trim();
    const marks = $("itemMarks").value.trim();
    const contactName = $("contactName").value.trim();
    const contactInfo = $("contactInfo").value.trim();

    let valid = true;
    if (title.length < 3) {
      setFieldError("titleError", $("itemTitle"), "Please enter a brief item name (at least 3 characters).");
      valid = false;
    }
    if (!category) {
      setFieldError("categoryError", $("itemCategory"), "Select a category.");
      valid = false;
    }
    if (!location) {
      setFieldError(
        "locationError",
        locationChoice === "__custom__" ? $("customLocationInput") : $("itemLocation"),
        "Please specify the campus location."
      );
      valid = false;
    }
    if (!eventDate) {
      setFieldError("dateError", $("itemDate"), "Please select the date.");
      valid = false;
    }
    if (description.length < 10) {
      setFieldError("descriptionError", $("itemDescription"), "Please add at least a short description (10+ characters).");
      valid = false;
    }
    if (!contactName) {
      setFieldError("nameError", $("contactName"), "Please enter your name.");
      valid = false;
    }
    if (contactInfo.length < 5) {
      setFieldError("contactError", $("contactInfo"), "Please provide an email address or phone number.");
      valid = false;
    }

    if (!valid) {
      const firstInvalid = document.querySelector("#reportForm .invalid");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const existing = state.editingId ? state.items.find((i) => i.id === state.editingId) : null;
    const record = {
      id: existing ? existing.id : `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      status: existing ? existing.status : "open",
      title,
      category,
      color,
      location,
      spot,
      eventDate,
      eventTime,
      description,
      marks,
      reward,
      handoff,
      contactName,
      contactInfo,
      photos: [...state.uploadedPhotos],
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      await DB.saveItem(record);
      if (existing) {
        state.items = state.items.map((i) => (i.id === record.id ? record : i));
        showToast("Report updated successfully.", "success");
      } else {
        state.items.unshift(record);
        showToast(
          type === "found"
            ? "Found item reported! Thanks for helping the campus."
            : "Lost item reported! We’ll highlight matching found items.",
          "success"
        );
      }

      closeModal($("reportModal"));
      // Ensure newly added item is visible
      if (!existing && state.status !== "all" && state.status !== type) {
        state.status = "all";
      }
      renderItems();
      if (existing && state.activeDetailId === record.id) {
        openDetailModal(record.id);
      } else if (!existing) {
        // Check immediate possible matches!
        const matches = findPossibleMatches(record);
        if (matches.length > 0) {
          showToast(`Found ${matches.length} possible match${matches.length > 1 ? "es" : ""} — opening details!`, "info");
          openDetailModal(record.id);
        }
      }
    } catch (err) {
      showToast(err.message || "Could not save report.", "error");
    }
  }

  /* Item Detail Modal */
  function openDetailModal(id) {
    const item = state.items.find((i) => i.id === id);
    if (!item) return;

    state.activeDetailId = id;
    state.detailGalleryIndex = 0;

    const cat = getCategory(item.category);
    const isReturned = item.status === "returned";
    const photos = Array.isArray(item.photos) ? item.photos : [];
    const matches = findPossibleMatches(item);

    const statusBadge = isReturned
      ? `<span class="badge badge-returned">${Icons.svg("checkCircle")} Returned / Resolved</span>`
      : item.type === "lost"
      ? `<span class="badge badge-lost">${Icons.svg("alertCircle")} Lost Item</span>`
      : `<span class="badge badge-found">${Icons.svg("packageCheck")} Found Item</span>`;

    const rewardBadge =
      !isReturned && item.type === "lost" && item.reward
        ? `<span class="badge badge-reward">${Icons.svg("award")} ${escapeHtml(item.reward)}</span>`
        : "";

    $("detailBadges").innerHTML =
      statusBadge +
      `<span class="cat-tag" style="margin-left:4px;">${Icons.svg(cat.icon)} ${escapeHtml(cat.label)}</span>` +
      rewardBadge;

    const galleryHtml = photos.length
      ? `<div>
          <div class="gallery-main" id="detailGalleryMain" title="Click to enlarge">
            <img src="${photos[0]}" alt="${escapeHtml(item.title)}" id="detailMainImg" />
            <span class="gallery-zoom-hint">${Icons.svg("zoomIn")} Expand</span>
          </div>
          ${photos.length > 1
            ? `<div class="gallery-thumbs">
                ${photos
                  .map(
                    (src, idx) => `<button type="button" class="gallery-thumb ${idx === 0 ? "active" : ""}" data-thumb-idx="${idx}" aria-label="Show photo ${idx + 1}">
                      <img src="${src}" alt="Thumbnail ${idx + 1}" />
                    </button>`
                  )
                  .join("")}
              </div>`
            : ""}
        </div>`
      : `<div class="gallery-main" style="cursor:default;">
          <div class="card-no-photo">${Icons.svg(cat.icon)}<span>No photo uploaded for this report</span></div>
        </div>`;

    const emailLink = isEmail(item.contactInfo)
      ? `<a class="btn btn-primary btn-sm" href="mailto:${encodeURIComponent(item.contactInfo)}?subject=${encodeURIComponent(`[CampusFind] Regarding: ${item.title}`)}">
          ${Icons.svg("mail")} Email
        </a>`
      : "";

    const matchesHtml = matches.length
      ? `<div class="matches-section">
          <div class="matches-header">
            ${Icons.svg("sparkles")}
            <span>Possible ${item.type === "lost" ? "Found" : "Lost"} Matches (${matches.length})</span>
          </div>
          <div class="matches-grid">
            ${matches
              .map(({ item: m, score }) => {
                const thumb = m.photos && m.photos.length
                  ? `<img src="${m.photos[0]}" alt="${escapeHtml(m.title)}" />`
                  : Icons.svg(getCategory(m.category).icon);
                return `<button type="button" class="match-card" data-open-match="${escapeHtml(m.id)}">
                  <span class="match-thumb">${thumb}</span>
                  <span class="match-info">
                    <span class="match-title" style="display:block;">${escapeHtml(m.title)}</span>
                    <span class="match-sub" style="display:block;">${escapeHtml(m.location)} · ${escapeHtml(formatShortDate(m.eventDate))}</span>
                    <span class="match-score">${score}% match</span>
                  </span>
                </button>`;
              })
              .join("")}
          </div>
        </div>`
      : "";

    $("detailBody").innerHTML = `
      <div class="detail-layout">
        ${galleryHtml}
        <div>
          <h2 class="detail-title" id="detailTitle">${escapeHtml(item.title)}</h2>
          <div class="detail-posted">Reported ${escapeHtml(formatRelativeTime(item.createdAt))} · ID: ${escapeHtml(item.id)}</div>

          <div class="detail-meta-grid">
            <div class="meta-box">
              <div class="meta-box-label">${Icons.svg("mapPin")} ${item.type === "lost" ? "Last Seen" : "Found At"}</div>
              <div class="meta-box-value">${escapeHtml(item.location)}${item.spot ? ` — ${escapeHtml(item.spot)}` : ""}</div>
            </div>
            <div class="meta-box">
              <div class="meta-box-label">${Icons.svg("calendar")} Date &amp; Time</div>
              <div class="meta-box-value">${escapeHtml(formatDateDisplay(item.eventDate, item.eventTime))}</div>
            </div>
            <div class="meta-box">
              <div class="meta-box-label">${Icons.svg("tag")} Category</div>
              <div class="meta-box-value">${escapeHtml(cat.label)}</div>
            </div>
            <div class="meta-box">
              <div class="meta-box-label">${Icons.svg("palette")} Primary Color</div>
              <div class="meta-box-value">${escapeHtml(item.color || "Not specified")}</div>
            </div>
          </div>

          <h3 class="detail-section-title">Description</h3>
          <p class="detail-desc">${escapeHtml(item.description)}</p>

          ${item.type === "found" && item.handoff
            ? `<div class="handoff-callout">
                ${Icons.svg("shieldCheck")}
                <span><strong>Currently stored at:</strong> ${escapeHtml(item.handoff)}</span>
              </div>`
            : ""}

          ${item.marks
            ? `<div class="marks-callout">
                <strong>Distinguishing Marks / Verification:</strong> ${escapeHtml(item.marks)}
              </div>`
            : ""}

          <div class="contact-card">
            <div class="contact-person">
              <span class="contact-avatar">${escapeHtml(initials(item.contactName) || "?")}</span>
              <div>
                <div class="contact-name">${escapeHtml(item.contactName)}</div>
                <div class="contact-info">${escapeHtml(item.contactInfo)}</div>
              </div>
            </div>
            <div class="contact-actions">
              <button type="button" class="btn btn-secondary btn-sm" id="copyContactBtn">
                ${Icons.svg("copy")} Copy
              </button>
              ${emailLink}
            </div>
          </div>
        </div>
      </div>

      ${matchesHtml}

      <div class="detail-actions">
        <button type="button" class="btn ${isReturned ? "btn-secondary" : "btn-returned"} btn-sm" id="toggleReturnedBtn">
          ${Icons.svg(isReturned ? "undo" : "checkCircle")}
          <span>${isReturned ? "Reopen Report" : "Mark as Returned"}</span>
        </button>
        <div class="detail-actions-right">
          <button type="button" class="btn btn-secondary btn-sm" id="editReportBtn">
            ${Icons.svg("edit")} Edit
          </button>
          <button type="button" class="btn btn-lost-soft btn-sm" id="deleteReportBtn">
            ${Icons.svg("trash")} Delete
          </button>
        </div>
      </div>

      <div class="inline-confirm hidden" id="deleteConfirmBox">
        <p>Delete this report permanently? This cannot be undone.</p>
        <div class="inline-confirm-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="cancelDeleteBtn">Cancel</button>
          <button type="button" class="btn btn-danger btn-sm" id="confirmDeleteBtn">Yes, delete</button>
        </div>
      </div>
    `;

    // Wire detail events
    const galleryMain = $("detailGalleryMain");
    if (galleryMain && photos.length) {
      galleryMain.addEventListener("click", () => openLightbox(photos, state.detailGalleryIndex));
    }
    $("detailBody").querySelectorAll("[data-thumb-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.thumbIdx);
        state.detailGalleryIndex = idx;
        $("detailMainImg").src = photos[idx];
        $("detailBody").querySelectorAll("[data-thumb-idx]").forEach((b, i) => b.classList.toggle("active", i === idx));
      });
    });

    $("detailBody").querySelectorAll("[data-open-match]").forEach((btn) => {
      btn.addEventListener("click", () => openDetailModal(btn.dataset.openMatch));
    });

    $("copyContactBtn").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.contactInfo);
        showToast("Contact info copied to clipboard.", "success");
      } catch {
        showToast(`Contact: ${item.contactInfo}`, "info");
      }
    });

    $("toggleReturnedBtn").addEventListener("click", async () => {
      const updated = {
        ...item,
        status: item.status === "returned" ? "open" : "returned",
        updatedAt: new Date().toISOString()
      };
      await DB.saveItem(updated);
      state.items = state.items.map((i) => (i.id === updated.id ? updated : i));
      showToast(
        updated.status === "returned" ? "Marked as returned — glad it was reunited!" : "Report reopened.",
        "success"
      );
      renderItems();
      openDetailModal(updated.id);
    });

    $("editReportBtn").addEventListener("click", () => {
      closeModal($("detailModal"));
      openReportModal(item.type, item);
    });

    $("deleteReportBtn").addEventListener("click", () => {
      $("deleteConfirmBox").classList.remove("hidden");
    });

    $("cancelDeleteBtn").addEventListener("click", () => {
      $("deleteConfirmBox").classList.add("hidden");
    });

    $("confirmDeleteBtn").addEventListener("click", async () => {
      await DB.deleteItem(item.id);
      state.items = state.items.filter((i) => i.id !== item.id);
      closeModal($("detailModal"));
      renderItems();
      showToast("Report deleted.", "info");
    });

    openModal($("detailModal"));
  }

  /* Lightbox */
  function openLightbox(photos, index = 0) {
    if (!photos.length) return;
    state.lightboxPhotos = photos;
    state.lightboxIndex = index;
    updateLightbox();
    $("lightbox").classList.remove("hidden");
  }

  function updateLightbox() {
    const { lightboxPhotos, lightboxIndex } = state;
    $("lightboxImg").src = lightboxPhotos[lightboxIndex];
    const hasMultiple = lightboxPhotos.length > 1;
    $("lightboxPrevBtn").classList.toggle("hidden", !hasMultiple);
    $("lightboxNextBtn").classList.toggle("hidden", !hasMultiple);
    $("lightboxCounter").classList.toggle("hidden", !hasMultiple);
    $("lightboxCounter").textContent = `${lightboxIndex + 1} / ${lightboxPhotos.length}`;
  }

  function closeLightbox() {
    $("lightbox").classList.add("hidden");
  }

  /* Data & Backup Modal */
  async function openDataModal() {
    $("resetConfirmBox").classList.add("hidden");
    const info = await DB.getStorageInfo();
    $("storageSummary").innerHTML = `
      <strong>${info.itemCount}</strong> reports · <strong>${info.photoCount}</strong> stored photos ·
      <strong>${formatBytes(info.approxBytes)}</strong> used<br/>
      <span style="color:var(--text-muted);font-size:12px;">Storage engine: ${escapeHtml(info.engine)}</span>
    `;
    openModal($("dataModal"));
  }

  function exportBackup() {
    const payload = {
      app: "CampusFind",
      version: 1,
      exportedAt: new Date().toISOString(),
      items: state.items
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `campusfind-backup-${todayDateInputValue()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded as JSON.", "success");
  }

  async function importBackup(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const importedItems = Array.isArray(parsed) ? parsed : parsed.items;
      if (!Array.isArray(importedItems)) {
        throw new Error("Invalid backup file format.");
      }
      const valid = importedItems.filter((i) => i && i.id && i.title && i.type);
      const map = new Map(state.items.map((i) => [i.id, i]));
      valid.forEach((i) => map.set(i.id, i));
      const merged = Array.from(map.values());
      await DB.replaceAllItems(merged);
      state.items = merged;
      renderItems();
      closeModal($("dataModal"));
      showToast(`Imported ${valid.length} item(s) successfully.`, "success");
    } catch (err) {
      showToast(err.message || "Could not import backup file.", "error");
    } finally {
      $("importFileInput").value = "";
    }
  }

  /* Modal Helpers */
  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
    if (
      $("reportModal").classList.contains("hidden") &&
      $("detailModal").classList.contains("hidden") &&
      $("dataModal").classList.contains("hidden")
    ) {
      document.body.style.overflow = "";
    }
  }

  /* Event Binding */
  function bindEvents() {
    // Theme toggle
    $("themeToggleBtn").addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });

    // Brand home resets filters and scrolls top
    $("brandHomeBtn").addEventListener("click", () => {
      resetAllFilters();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Report triggers
    ["navReportLostBtn", "heroReportLostBtn", "emptyReportLostBtn", "mobileReportLostBtn"].forEach((id) => {
      $(id).addEventListener("click", () => openReportModal("lost"));
    });
    ["navReportFoundBtn", "heroReportFoundBtn", "emptyReportFoundBtn", "mobileReportFoundBtn"].forEach((id) => {
      $(id).addEventListener("click", () => openReportModal("found"));
    });

    // Search input (debounced)
    let searchTimer = null;
    const searchInput = $("heroSearchInput");
    searchInput.addEventListener("input", () => {
      $("searchClearBtn").classList.toggle("hidden", !searchInput.value);
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.query = searchInput.value;
        renderItems();
      }, 120);
    });
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        state.query = searchInput.value;
        renderItems();
        $("main-content").scrollIntoView({ behavior: "smooth" });
      }
    });
    $("heroSearchBtn").addEventListener("click", () => {
      state.query = searchInput.value;
      renderItems();
      $("main-content").scrollIntoView({ behavior: "smooth" });
    });
    $("searchClearBtn").addEventListener("click", () => {
      searchInput.value = "";
      state.query = "";
      $("searchClearBtn").classList.add("hidden");
      renderItems();
      searchInput.focus();
    });

    // Stat cards quick filter
    document.querySelectorAll("[data-quick-status]").forEach((card) => {
      card.addEventListener("click", () => {
        state.status = card.dataset.quickStatus;
        renderItems();
        $("main-content").scrollIntoView({ behavior: "smooth" });
      });
    });

    // Status tabs
    document.querySelectorAll(".status-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.status = tab.dataset.status;
        renderItems();
      });
    });

    // Category bar (delegated)
    $("categoryBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      state.category = btn.dataset.category;
      renderItems();
    });

    // Campus zones bar (delegated)
    $("campusZonesBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-location]");
      if (!btn) return;
      const loc = btn.dataset.location;
      state.location = state.location === loc ? "all" : loc;
      renderItems();
    });
    $("clearLocationChipBtn").addEventListener("click", () => {
      state.location = "all";
      renderItems();
    });

    // Dropdown filters
    $("locationFilter").addEventListener("change", (e) => {
      state.location = e.target.value;
      renderItems();
    });
    $("dateFilter").addEventListener("change", (e) => {
      state.dateRange = e.target.value;
      renderItems();
    });
    $("sortFilter").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderItems();
    });
    $("hasPhotoFilter").addEventListener("change", (e) => {
      state.hasPhoto = e.target.checked;
      renderItems();
    });

    // View toggle
    $("gridViewBtn").addEventListener("click", () => {
      state.view = "grid";
      localStorage.setItem(VIEW_KEY, "grid");
      renderItems();
    });
    $("listViewBtn").addEventListener("click", () => {
      state.view = "list";
      localStorage.setItem(VIEW_KEY, "list");
      renderItems();
    });

    // Active filter chip removal
    $("activeFilters").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-clear-filter]");
      if (!btn) return;
      const key = btn.dataset.clearFilter;
      if (key === "query") {
        state.query = "";
        $("heroSearchInput").value = "";
        $("searchClearBtn").classList.add("hidden");
      } else if (key === "status") {
        state.status = "all";
      } else if (key === "category") {
        state.category = "all";
      } else if (key === "location") {
        state.location = "all";
      } else if (key === "dateRange") {
        state.dateRange = "all";
        $("dateFilter").value = "all";
      } else if (key === "hasPhoto") {
        state.hasPhoto = false;
        $("hasPhotoFilter").checked = false;
      }
      renderItems();
    });

    $("resetFiltersBtn").addEventListener("click", resetAllFilters);

    // Clicking an item card
    $("itemsContainer").addEventListener("click", (e) => {
      const card = e.target.closest("[data-item-id]");
      if (!card) return;
      openDetailModal(card.dataset.itemId);
    });

    // Report Modal events
    $("closeReportModalBtn").addEventListener("click", () => closeModal($("reportModal")));
    $("cancelReportBtn").addEventListener("click", () => closeModal($("reportModal")));
    $("reportForm").addEventListener("submit", handleReportSubmit);

    document.querySelectorAll('input[name="itemType"]').forEach((radio) => {
      radio.addEventListener("change", (e) => updateReportFormMode(e.target.value));
    });

    $("itemLocation").addEventListener("change", (e) => {
      const isCustom = e.target.value === "__custom__";
      $("customLocationGroup").classList.toggle("hidden", !isCustom);
      if (isCustom) $("customLocationInput").focus();
    });

    $("itemDescription").addEventListener("input", updateDescriptionCounter);

    // Photo dropzone
    const dropzone = $("photoDropzone");
    const photoInput = $("photoInput");
    dropzone.addEventListener("click", () => photoInput.click());
    dropzone.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        photoInput.click();
      }
    });
    photoInput.addEventListener("change", () => {
      handleFiles(photoInput.files);
      photoInput.value = "";
    });
    ["dragenter", "dragover"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.add("dragover");
      });
    });
    ["dragleave", "drop"].forEach((evt) => {
      dropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
      });
    });
    dropzone.addEventListener("drop", (e) => {
      if (e.dataTransfer && e.dataTransfer.files) {
        handleFiles(e.dataTransfer.files);
      }
    });
    $("photoPreviewGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-remove-photo]");
      if (!btn) return;
      const idx = Number(btn.dataset.removePhoto);
      state.uploadedPhotos.splice(idx, 1);
      renderPhotoPreviews();
    });

    // Detail modal close
    $("closeDetailModalBtn").addEventListener("click", () => closeModal($("detailModal")));

    // Data modal
    $("dataMenuBtn").addEventListener("click", openDataModal);
    $("closeDataModalBtn").addEventListener("click", () => closeModal($("dataModal")));
    $("exportDataBtn").addEventListener("click", exportBackup);
    $("footerExportBtn").addEventListener("click", exportBackup);
    $("importDataBtn").addEventListener("click", () => $("importFileInput").click());
    $("footerImportBtn").addEventListener("click", () => $("importFileInput").click());
    $("importFileInput").addEventListener("change", (e) => importBackup(e.target.files[0]));
    $("resetDemoBtn").addEventListener("click", () => $("resetConfirmBox").classList.remove("hidden"));
    $("cancelResetBtn").addEventListener("click", () => $("resetConfirmBox").classList.add("hidden"));
    $("confirmResetBtn").addEventListener("click", async () => {
      const seed = getInitialItems();
      await DB.replaceAllItems(seed);
      state.items = seed;
      closeModal($("dataModal"));
      resetAllFilters();
      showToast("Demo campus items restored.", "success");
    });

    // Backdrop click closes modals
    [$("reportModal"), $("detailModal"), $("dataModal")].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Lightbox events
    $("lightboxCloseBtn").addEventListener("click", closeLightbox);
    $("lightbox").addEventListener("click", (e) => {
      if (e.target === $("lightbox")) closeLightbox();
    });
    $("lightboxPrevBtn").addEventListener("click", () => {
      state.lightboxIndex = (state.lightboxIndex - 1 + state.lightboxPhotos.length) % state.lightboxPhotos.length;
      updateLightbox();
    });
    $("lightboxNextBtn").addEventListener("click", () => {
      state.lightboxIndex = (state.lightboxIndex + 1) % state.lightboxPhotos.length;
      updateLightbox();
    });

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!$("lightbox").classList.contains("hidden")) closeLightbox();
        else if (!$("dataModal").classList.contains("hidden")) closeModal($("dataModal"));
        else if (!$("detailModal").classList.contains("hidden")) closeModal($("detailModal"));
        else if (!$("reportModal").classList.contains("hidden")) closeModal($("reportModal"));
      } else if (e.key === "ArrowLeft" && !$("lightbox").classList.contains("hidden")) {
        state.lightboxIndex = (state.lightboxIndex - 1 + state.lightboxPhotos.length) % state.lightboxPhotos.length;
        updateLightbox();
      } else if (e.key === "ArrowRight" && !$("lightbox").classList.contains("hidden")) {
        state.lightboxIndex = (state.lightboxIndex + 1) % state.lightboxPhotos.length;
        updateLightbox();
      } else if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) &&
        $("reportModal").classList.contains("hidden") &&
        $("detailModal").classList.contains("hidden")
      ) {
        e.preventDefault();
        $("heroSearchInput").focus();
      }
    });
  }

  /* Bootstrap */
  async function init() {
    Icons.hydrate();
    initTheme();
    populateSelectors();
    bindEvents();

    try {
      state.items = await DB.initAndSeed(getInitialItems);
    } catch (err) {
      console.error("Failed to load database:", err);
      state.items = getInitialItems();
      showToast("Running in temporary mode (storage unavailable).", "error");
    }

    renderItems();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
