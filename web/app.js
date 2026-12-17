(function () {
  "use strict";

  const PAGE_SIZE = 60;
  const STORAGE_SAVED_KEY = "arj_saved_v1";
  const STORAGE_THEME_KEY = "arj_theme_v1";
  const STORAGE_VIEW_KEY = "arj_view_v1";
  const DEFAULT_REPO_URL = "https://github.com/thanhlampro1012/remote-intern-finder";

  const LIVE_PRESETS = [
    { id: "all", label: "Tất cả tin đang mở" },
    { id: "intern", label: "Intern / Thực tập" },
    { id: "junior", label: "Junior / Fresher" },
    { id: "fullstack", label: "Fullstack Dev" },
    { id: "worldwide_apac", label: "Worldwide & APAC" },
    { id: "saved", label: "Đã lưu & Theo dõi" },
  ];

  const RESOURCE_PRESETS = [
    { id: "all", label: "Tất cả tài nguyên", categories: null },
    {
      id: "student_fullstack",
      label: "Thực tập & Fullstack (SV)",
      categories: ["Internships & Open Source Programs", "Fullstack & Interview Prep (SV)"],
    },
    {
      id: "jobs",
      label: "Tìm việc ngay",
      categories: ["Job boards", "Job boards aggregators"],
    },
    {
      id: "companies",
      label: "Công ty Remote DNA",
      categories: ['Companies with "remote DNA"'],
    },
    { id: "tools", label: "Công cụ làm việc", categories: ["Tools"] },
    {
      id: "learn",
      label: "Học & Phỏng vấn",
      categories: [
        "Articles & Posts",
        "Videos",
        "Books",
        "Interviewing",
        "Podcasts",
        "Newsletters",
      ],
    },
    { id: "saved", label: "Đã lưu & Theo dõi", categories: null },
  ];

  const STATUS_OPTIONS = [
    { id: "all", label: "Tất cả" },
    { id: "interested", label: "Quan tâm" },
    { id: "applied", label: "Đã nộp CV" },
    { id: "interview", label: "Phỏng vấn" },
    { id: "offer", label: "Offer" },
    { id: "ignored", label: "Bỏ qua" },
    { id: "none", label: "Chưa phân loại" },
  ];

  const STATUS_LABELS = {
    none: "Chưa phân loại",
    interested: "Quan tâm",
    applied: "Đã nộp CV",
    interview: "Phỏng vấn",
    offer: "Offer",
    ignored: "Bỏ qua",
  };

  const LINK_STATUS_LABELS = {
    alive: "Còn sống",
    blocked: "Chặn bot",
    dead: "Link hỏng",
    unknown: "Chưa kiểm tra",
  };

  const state = {
    resourcesData: null,
    liveData: null,
    tab: "live",
    query: "",
    // Live tab filters
    livePreset: "all",
    liveSource: null,
    liveRole: null,
    // Resources tab filters
    resPreset: "all",
    resCategory: null,
    resSubcategory: null,
    hideDeadLinks: true,
    onlyWithDesc: false,
    // Shared filters
    tags: [],
    showAllTags: false,
    savedStatusFilter: "all",
    sort: "newest",
    view: "grid",
    limit: PAGE_SIZE,
    savedMap: {},
    activeModalItemId: null,
  };

  const dom = {};

  function cacheDom() {
    dom.sidebar = document.getElementById("sidebar");
    dom.sidebarBackdrop = document.getElementById("sidebar-backdrop");
    dom.sidebarToggleBtn = document.getElementById("sidebar-toggle-btn");
    dom.sidebarCloseBtn = document.getElementById("sidebar-close-btn");
    dom.brandReset = document.getElementById("brand-reset");

    dom.searchInput = document.getElementById("search-input");
    dom.searchKbd = document.getElementById("search-kbd");
    dom.searchClearBtn = document.getElementById("search-clear-btn");

    dom.headerSavedBtn = document.getElementById("header-saved-btn");
    dom.savedCountBadge = document.getElementById("saved-count-badge");
    dom.contributeLink = document.getElementById("contribute-link");
    dom.themeToggleBtn = document.getElementById("theme-toggle-btn");

    dom.tabLiveBtn = document.getElementById("tab-live-btn");
    dom.tabResourcesBtn = document.getElementById("tab-resources-btn");
    dom.tabLiveCount = document.getElementById("tab-live-count");
    dom.tabResourcesCount = document.getElementById("tab-resources-count");
    dom.tabMetaInfo = document.getElementById("tab-meta-info");

    dom.presetsList = document.getElementById("presets-list");
    dom.primaryFilterSection = document.getElementById("primary-filter-section");
    dom.primaryFilterHeading = document.getElementById("primary-filter-heading");
    dom.primaryFilterList = document.getElementById("primary-filter-list");
    dom.secondaryFilterSection = document.getElementById("secondary-filter-section");
    dom.secondaryFilterHeading = document.getElementById("secondary-filter-heading");
    dom.secondaryFilterList = document.getElementById("secondary-filter-list");

    dom.resultsCountText = document.getElementById("results-count-text");
    dom.activeFilters = document.getElementById("active-filters");
    dom.wrapHideDead = document.getElementById("wrap-hide-dead");
    dom.hideDeadLinks = document.getElementById("hide-dead-links");
    dom.wrapOnlyDesc = document.getElementById("wrap-only-desc");
    dom.onlyWithDesc = document.getElementById("only-with-desc");
    dom.sortSelect = document.getElementById("sort-select");
    dom.viewGridBtn = document.getElementById("view-grid-btn");
    dom.viewListBtn = document.getElementById("view-list-btn");

    dom.savedToolbar = document.getElementById("saved-toolbar");
    dom.statusFilterPills = document.getElementById("status-filter-pills");
    dom.exportMdBtn = document.getElementById("export-md-btn");
    dom.exportCsvBtn = document.getElementById("export-csv-btn");

    dom.tagBarToggle = document.getElementById("tag-bar-toggle");
    dom.tagBarBody = document.getElementById("tag-bar-body");
    dom.selectedTagsBadge = document.getElementById("selected-tags-badge");
    dom.toggleMoreTagsBtn = document.getElementById("toggle-more-tags-btn");
    dom.clearTagsBtn = document.getElementById("clear-tags-btn");

    dom.statInternBtn = document.getElementById("stat-intern-btn");
    dom.statInternVal = document.getElementById("stat-intern-val");
    dom.statFullstackBtn = document.getElementById("stat-fullstack-btn");
    dom.statFullstackVal = document.getElementById("stat-fullstack-val");
    dom.statStudentBtn = document.getElementById("stat-student-btn");
    dom.statStudentVal = document.getElementById("stat-student-val");
    dom.statAliveBtn = document.getElementById("stat-alive-btn");
    dom.statAliveVal = document.getElementById("stat-alive-val");
    dom.primaryTagsGroup = document.getElementById("primary-tags-group");
    dom.primaryTagsLabel = document.getElementById("primary-tags-label");
    dom.primaryTagsContainer = document.getElementById("primary-tags-container");
    dom.secondaryTagsGroup = document.getElementById("secondary-tags-group");
    dom.secondaryTagsLabel = document.getElementById("secondary-tags-label");
    dom.secondaryTagsContainer = document.getElementById("secondary-tags-container");

    dom.resultsContainer = document.getElementById("results-container");
    dom.emptyState = document.getElementById("empty-state");
    dom.emptyResetBtn = document.getElementById("empty-reset-btn");
    dom.paginationBar = document.getElementById("pagination-bar");
    dom.loadMoreBtn = document.getElementById("load-more-btn");
    dom.showAllBtn = document.getElementById("show-all-btn");

    dom.detailModal = document.getElementById("detail-modal");
    dom.modalBackdrop = document.getElementById("modal-backdrop");
    dom.modalCloseBtn = document.getElementById("modal-close-btn");
    dom.modalCategoryBadge = document.getElementById("modal-category-badge");
    dom.modalTitle = document.getElementById("modal-title");
    dom.modalDomain = document.getElementById("modal-domain");
    dom.modalMetaRow = document.getElementById("modal-meta-row");
    dom.modalDescription = document.getElementById("modal-description");
    dom.modalTags = document.getElementById("modal-tags");
    dom.modalStatusSelect = document.getElementById("modal-status-select");
    dom.modalNoteInput = document.getElementById("modal-note-input");
    dom.modalBookmarkBtn = document.getElementById("modal-bookmark-btn");
    dom.modalCopyBtn = document.getElementById("modal-copy-btn");
    dom.modalReportLink = document.getElementById("modal-report-link");
    dom.modalOpenLink = document.getElementById("modal-open-link");

    dom.toast = document.getElementById("toast");
  }

  /* -------- Storage & Preferences -------- */

  function loadPreferences() {
    try {
      const rawSaved = localStorage.getItem(STORAGE_SAVED_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (parsed && typeof parsed === "object") {
          state.savedMap = parsed;
        }
      }
    } catch (_) {
      state.savedMap = {};
    }

    try {
      const savedView = localStorage.getItem(STORAGE_VIEW_KEY);
      if (savedView === "grid" || savedView === "list") {
        state.view = savedView;
      }
    } catch (_) {}

    let theme = "dark-dimmed";
    try {
      const storedTheme = localStorage.getItem(STORAGE_THEME_KEY);
      if (storedTheme === "dark-dimmed" || storedTheme === "light") {
        theme = storedTheme;
      } else if (storedTheme === "dark") {
        theme = "dark-dimmed";
      }
    } catch (_) {}
    applyTheme(theme, false);
  }

  function persistSavedMap() {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(state.savedMap));
    } catch (_) {}
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    const isDark = theme === "dark-dimmed";
    if (dom.themeToggleBtn) {
      dom.themeToggleBtn.setAttribute(
        "aria-label",
        isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện GitHub Dark Dimmed"
      );
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_THEME_KEY, theme);
      } catch (_) {}
    }
  }

  function applyView(view, persist) {
    state.view = view;
    if (dom.viewGridBtn && dom.viewListBtn) {
      const isGrid = view === "grid";
      dom.viewGridBtn.classList.toggle("is-active", isGrid);
      dom.viewGridBtn.setAttribute("aria-pressed", String(isGrid));
      dom.viewListBtn.classList.toggle("is-active", !isGrid);
      dom.viewListBtn.setAttribute("aria-pressed", String(!isGrid));
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_VIEW_KEY, view);
      } catch (_) {}
    }
  }

  function getSavedEntry(itemId) {
    return state.savedMap[itemId] || null;
  }

  function isItemSaved(itemId) {
    const entry = state.savedMap[itemId];
    return Boolean(
      entry && (entry.saved || (entry.note && entry.note.trim()) || (entry.status && entry.status !== "none"))
    );
  }

  function getAllKnownItems() {
    const list = [];
    if (state.liveData && Array.isArray(state.liveData.jobs)) {
      list.push(...state.liveData.jobs);
    }
    if (state.resourcesData && Array.isArray(state.resourcesData.items)) {
      list.push(...state.resourcesData.items);
    }
    return list;
  }

  function findItemById(itemId) {
    if (state.liveData) {
      const found = state.liveData.jobs.find((j) => j.id === itemId);
      if (found) return { kind: "live", item: found };
    }
    if (state.resourcesData) {
      const found = state.resourcesData.items.find((r) => r.id === itemId);
      if (found) return { kind: "resources", item: found };
    }
    return null;
  }

  function getSavedCountTotal() {
    let count = 0;
    for (const item of getAllKnownItems()) {
      if (isItemSaved(item.id)) count++;
    }
    return count;
  }

  function toggleBookmark(itemId) {
    const current = state.savedMap[itemId];
    const found = findItemById(itemId);
    if (isItemSaved(itemId)) {
      if (current && current.note && current.note.trim()) {
        state.savedMap[itemId] = { ...current, saved: false, updatedAt: Date.now() };
      } else {
        delete state.savedMap[itemId];
      }
      showToast("Đã bỏ khỏi danh sách theo dõi");
    } else {
      state.savedMap[itemId] = {
        saved: true,
        status: current?.status || "interested",
        note: current?.note || "",
        snapshot: found
          ? {
              kind: found.kind,
              title: found.item.title,
              url: found.item.url,
              company: found.item.company || found.item.category || "",
            }
          : current?.snapshot || null,
        updatedAt: Date.now(),
      };
      showToast("Đã lưu vào danh sách theo dõi");
    }
    persistSavedMap();
    renderAll();
  }

  function updateItemMeta(itemId, status, note) {
    const cleanNote = note.trim();
    const existing = state.savedMap[itemId];
    const found = findItemById(itemId);
    const shouldKeep = Boolean(existing?.saved || cleanNote || status !== "none");
    if (!shouldKeep) {
      delete state.savedMap[itemId];
    } else {
      state.savedMap[itemId] = {
        saved: existing?.saved ?? true,
        status,
        note: cleanNote,
        snapshot: found
          ? {
              kind: found.kind,
              title: found.item.title,
              url: found.item.url,
              company: found.item.company || found.item.category || "",
            }
          : existing?.snapshot || null,
        updatedAt: Date.now(),
      };
    }
    persistSavedMap();
    renderAll();
  }

  /* -------- URL State Sync -------- */

  function readStateFromUrl() {
    let rawSearch = "";
    if (window.location.protocol === "file:") {
      rawSearch = window.location.hash.startsWith("#?")
        ? window.location.hash.slice(1)
        : "";
    } else {
      rawSearch = window.location.search;
    }
    if (!rawSearch) return;
    const params = new URLSearchParams(rawSearch);
    const tabParam = params.get("tab");
    if (tabParam === "live" || tabParam === "resources") {
      state.tab = tabParam;
    }
    state.query = params.get("q") || "";
    if (state.tab === "live") {
      state.livePreset = params.get("preset") || "all";
      state.liveSource = params.get("source") || null;
      state.liveRole = params.get("role") || null;
    } else {
      state.resPreset = params.get("preset") || "all";
      state.resCategory = params.get("cat") || null;
      state.resSubcategory = params.get("sub") || null;
      state.onlyWithDesc = params.get("desc") === "1";
      if (params.get("dead") === "0") state.hideDeadLinks = false;
    }
    const tagsParam = params.get("tags");
    state.tags = tagsParam ? tagsParam.split(",").filter(Boolean) : [];
    const sortParam = params.get("sort");
    if (sortParam && ["newest", "relevance", "order", "az", "za"].includes(sortParam)) {
      state.sort = sortParam;
    }
  }

  function syncStateToUrl() {
    const params = new URLSearchParams();
    params.set("tab", state.tab);
    if (state.query.trim()) params.set("q", state.query.trim());

    if (state.tab === "live") {
      if (state.livePreset !== "all") params.set("preset", state.livePreset);
      if (state.liveSource) params.set("source", state.liveSource);
      if (state.liveRole) params.set("role", state.liveRole);
    } else {
      if (state.resPreset !== "all") params.set("preset", state.resPreset);
      if (state.resCategory) params.set("cat", state.resCategory);
      if (state.resSubcategory) params.set("sub", state.resSubcategory);
      if (state.onlyWithDesc) params.set("desc", "1");
      if (!state.hideDeadLinks) params.set("dead", "0");
    }

    if (state.tags.length > 0) params.set("tags", state.tags.join(","));
    if (state.sort !== (state.tab === "live" ? "newest" : "relevance")) {
      params.set("sort", state.sort);
    }

    const qs = params.toString();
    try {
      if (window.location.protocol === "file:") {
        const nextHash = qs ? `#?${qs}` : "";
        if (window.location.hash !== nextHash) {
          history.replaceState(null, "", nextHash || window.location.pathname);
        }
      } else {
        const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
        history.replaceState(null, "", nextUrl);
      }
    } catch (_) {}
  }

  /* -------- Search, Formatting & Safe Highlighting -------- */

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function getQueryTerms(query) {
    return query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }

  function highlightPlainText(text, terms) {
    const safe = escapeHtml(text);
    if (!terms.length || !safe) return safe;
    const sorted = [...terms].sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(${sorted.map(escapeRegExp).join("|")})`, "gi");
    return safe.replace(pattern, "<mark>$1</mark>");
  }

  function renderSafeDescription(rawDesc, terms) {
    if (!rawDesc) return "";
    const tokenRe = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|`([^`]+)`/g;
    let out = "";
    let lastIndex = 0;
    let match;

    while ((match = tokenRe.exec(rawDesc)) !== null) {
      if (match.index > lastIndex) {
        out += highlightPlainText(rawDesc.slice(lastIndex, match.index), terms);
      }
      if (match[1] && match[2]) {
        const safeLabel = highlightPlainText(match[1], terms);
        const safeHref = escapeHtml(match[2]);
        out += `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
      } else if (match[3]) {
        out += `<code>${highlightPlainText(match[3], terms)}</code>`;
      }
      lastIndex = tokenRe.lastIndex;
    }

    if (lastIndex < rawDesc.length) {
      out += highlightPlainText(rawDesc.slice(lastIndex), terms);
    }
    return out;
  }

  function formatRelativeTime(tsSeconds) {
    if (!tsSeconds) return "";
    const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - tsSeconds);
    const days = Math.floor(diffSec / 86400);
    if (days === 0) return "Hôm nay";
    if (days === 1) return "Hôm qua";
    if (days < 30) return `${days} ngày trước`;
    const months = Math.floor(days / 30);
    return `${months} tháng trước`;
  }

  function formatUpdatedTime(isoStr) {
    if (!isoStr) return "";
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  }

  function scoreItem(item, terms, isLive) {
    if (!terms.length) return 1;
    const titleLower = item.title.toLowerCase();
    const descLower = (item.description || "").toLowerCase();
    const domainLower = (item.domain || "").toLowerCase();
    const extraLower = isLive
      ? `${item.company || ""} ${item.location || ""} ${item.level || ""} ${item.roleFocus || ""} ${item.source || ""}`.toLowerCase()
      : `${item.category || ""} ${item.subcategory || ""}`.toLowerCase();
    const tagsLower = (item.tags || []).map((t) => t.toLowerCase());

    let totalScore = 0;
    for (const term of terms) {
      let termScore = 0;
      if (titleLower === term) termScore += 100;
      else if (titleLower.startsWith(term)) termScore += 60;
      else if (titleLower.includes(term)) termScore += 40;

      if (tagsLower.some((t) => t.includes(term))) termScore += 35;
      if (domainLower.includes(term)) termScore += 25;
      if (extraLower.includes(term)) termScore += 22;
      if (descLower.includes(term)) termScore += 15;

      if (termScore === 0) return 0;
      totalScore += termScore;
    }
    return totalScore;
  }

  /* -------- Filtering Logic -------- */

  function matchesLivePreset(job, presetId) {
    if (presetId === "all") return true;
    if (presetId === "intern") return job.level === "Intern";
    if (presetId === "junior") return job.level === "Junior" || job.level === "Intern";
    if (presetId === "fullstack") {
      return job.roleFocus === "Fullstack" || (job.tags || []).includes("Fullstack");
    }
    if (presetId === "worldwide_apac") {
      return job.region === "Worldwide" || job.region === "APAC";
    }
    if (presetId === "saved") {
      if (!isItemSaved(job.id)) return false;
      if (state.savedStatusFilter !== "all") {
        const st = getSavedEntry(job.id)?.status || "none";
        return st === state.savedStatusFilter;
      }
      return true;
    }
    return true;
  }

  function matchesLiveFilters(job, opts) {
    const o = opts || {};
    if (!o.skipTags && state.tags.length > 0) {
      for (const tag of state.tags) {
        if (!(job.tags || []).includes(tag)) return false;
      }
    }
    if (!o.skipPreset && !matchesLivePreset(job, state.livePreset)) {
      return false;
    }
    if (!o.skipSource && state.liveSource && job.source !== state.liveSource) {
      return false;
    }
    if (!o.skipRole && state.liveRole && job.roleFocus !== state.liveRole) {
      return false;
    }
    return true;
  }

  function matchesResourceFilters(item, opts) {
    const o = opts || {};
    if (state.hideDeadLinks && item.linkStatus === "dead") {
      return false;
    }
    if (state.onlyWithDesc && !item.description) {
      return false;
    }
    if (!o.skipTags && state.tags.length > 0) {
      for (const tag of state.tags) {
        if (!(item.tags || []).includes(tag)) return false;
      }
    }
    if (!o.skipCategory) {
      if (state.resPreset === "saved") {
        if (!isItemSaved(item.id)) return false;
        if (state.savedStatusFilter !== "all") {
          const st = getSavedEntry(item.id)?.status || "none";
          if (st !== state.savedStatusFilter) return false;
        }
      } else if (state.resCategory) {
        if (item.category !== state.resCategory) return false;
        if (state.resSubcategory && item.subcategory !== state.resSubcategory) return false;
      } else if (state.resPreset !== "all") {
        const p = RESOURCE_PRESETS.find((x) => x.id === state.resPreset);
        if (p && p.categories && !p.categories.includes(item.category)) {
          return false;
        }
      }
    }
    return true;
  }

  function getFilteredAndSorted() {
    const isLive = state.tab === "live";
    const terms = getQueryTerms(state.query);
    const sourceList = isLive ? state.liveData?.jobs || [] : state.resourcesData?.items || [];

    const matched = [];
    for (const item of sourceList) {
      const ok = isLive ? matchesLiveFilters(item) : matchesResourceFilters(item);
      if (!ok) continue;
      const score = scoreItem(item, terms, isLive);
      if (score > 0) {
        matched.push({ item, score });
      }
    }

    matched.sort((a, b) => {
      if (state.sort === "newest" && isLive) {
        const diff = (b.item.publishedTs || 0) - (a.item.publishedTs || 0);
        if (diff !== 0) return diff;
        return a.item.order - b.item.order;
      }
      if (state.sort === "relevance") {
        if (terms.length > 0 && b.score !== a.score) return b.score - a.score;
        return a.item.order - b.item.order;
      }
      if (state.sort === "order") {
        return a.item.order - b.item.order;
      }
      if (state.sort === "az") {
        return a.item.title.localeCompare(b.item.title, "en", { sensitivity: "base" });
      }
      if (state.sort === "za") {
        return b.item.title.localeCompare(a.item.title, "en", { sensitivity: "base" });
      }
      return a.item.order - b.item.order;
    });

    return matched.map((m) => m.item);
  }

  /* -------- Render Tabs, Sidebar, Tags, Status -------- */

  function renderTopTabs() {
    const liveCount = state.liveData ? state.liveData.totalJobs : 0;
    const resCount = state.resourcesData ? state.resourcesData.totalItems : 0;
    dom.tabLiveCount.textContent = String(liveCount);
    dom.tabResourcesCount.textContent = String(resCount);

    const isLive = state.tab === "live";
    dom.tabLiveBtn.classList.toggle("is-active", isLive);
    dom.tabLiveBtn.setAttribute("aria-selected", String(isLive));
    dom.tabResourcesBtn.classList.toggle("is-active", !isLive);
    dom.tabResourcesBtn.setAttribute("aria-selected", String(!isLive));

    if (isLive && state.liveData?.fetchedAt) {
      dom.tabMetaInfo.textContent = `Cập nhật: ${formatUpdatedTime(state.liveData.fetchedAt)}`;
    } else if (!isLive && state.resourcesData?.linkHealth?.checkedAt) {
      const lh = state.resourcesData.linkHealth;
      dom.tabMetaInfo.textContent = `Link sống: ${lh.alive}/${lh.total} (ẩn ${lh.dead} hỏng)`;
    } else {
      dom.tabMetaInfo.textContent = "";
    }

    // Update sort options availability
    const newestOpt = dom.sortSelect.querySelector('option[value="newest"]');
    if (newestOpt) {
      newestOpt.hidden = !isLive;
    }
    if (!isLive && state.sort === "newest") {
      state.sort = "relevance";
    }
  }

  function renderSidebar() {
    const terms = getQueryTerms(state.query);
    if (state.tab === "live") {
      const jobs = state.liveData?.jobs || [];
      const baseForPresets = jobs.filter(
        (j) => matchesLiveFilters(j, { skipPreset: true }) && scoreItem(j, terms, true) > 0
      );

      dom.presetsList.innerHTML = LIVE_PRESETS.map((p) => {
        const count =
          p.id === "saved"
            ? baseForPresets.filter((j) => isItemSaved(j.id)).length
            : baseForPresets.filter((j) => matchesLivePreset(j, p.id)).length;
        const isActive = !state.liveSource && !state.liveRole && state.livePreset === p.id;
        return `
          <button type="button" class="nav-item${isActive ? " is-active" : ""}" data-live-preset="${escapeHtml(p.id)}">
            <span class="nav-item-label">${escapeHtml(p.label)}</span>
            <span class="count-pill">${count}</span>
          </button>
        `;
      }).join("");

      dom.primaryFilterHeading.textContent = "Nguồn tuyển dụng";
      const baseForSources = jobs.filter(
        (j) => matchesLiveFilters(j, { skipSource: true }) && scoreItem(j, terms, true) > 0
      );
      const srcCounts = {};
      for (const j of baseForSources) {
        srcCounts[j.source] = (srcCounts[j.source] || 0) + 1;
      }
      dom.primaryFilterList.innerHTML = (state.liveData?.sources || [])
        .map((src) => {
          const isActive = state.liveSource === src.name;
          return `
            <button type="button" class="nav-item${isActive ? " is-active" : ""}" data-live-source="${escapeHtml(src.name)}">
              <span class="nav-item-label">${escapeHtml(src.name)}</span>
              <span class="count-pill">${srcCounts[src.name] || 0}</span>
            </button>
          `;
        })
        .join("");

      dom.secondaryFilterSection.hidden = false;
      dom.secondaryFilterHeading.textContent = "Mảng công việc";
      const baseForRoles = jobs.filter(
        (j) => matchesLiveFilters(j, { skipRole: true }) && scoreItem(j, terms, true) > 0
      );
      const roleCounts = {};
      for (const j of baseForRoles) {
        roleCounts[j.roleFocus] = (roleCounts[j.roleFocus] || 0) + 1;
      }
      dom.secondaryFilterList.innerHTML = (state.liveData?.roles || [])
        .map((r) => {
          const isActive = state.liveRole === r.name;
          return `
            <button type="button" class="nav-item${isActive ? " is-active" : ""}" data-live-role="${escapeHtml(r.name)}">
              <span class="nav-item-label">${escapeHtml(r.name)}</span>
              <span class="count-pill">${roleCounts[r.name] || 0}</span>
            </button>
          `;
        })
        .join("");
      return;
    }

    // Resources tab sidebar
    dom.secondaryFilterSection.hidden = true;
    dom.primaryFilterHeading.textContent = "Danh mục";

    const items = state.resourcesData?.items || [];
    const itemsForCounts = items.filter(
      (it) => matchesResourceFilters(it, { skipCategory: true }) && scoreItem(it, terms, false) > 0
    );
    const catCountMap = {};
    const subCountMap = {};
    for (const it of itemsForCounts) {
      catCountMap[it.category] = (catCountMap[it.category] || 0) + 1;
      if (it.subcategory) {
        const key = `${it.category}::${it.subcategory}`;
        subCountMap[key] = (subCountMap[key] || 0) + 1;
      }
    }

    dom.presetsList.innerHTML = RESOURCE_PRESETS.map((preset) => {
      let count = 0;
      if (preset.id === "all") count = itemsForCounts.length;
      else if (preset.id === "saved") count = itemsForCounts.filter((it) => isItemSaved(it.id)).length;
      else count = itemsForCounts.filter((it) => preset.categories.includes(it.category)).length;

      const isActive = !state.resCategory && state.resPreset === preset.id;
      return `
        <button type="button" class="nav-item${isActive ? " is-active" : ""}" data-res-preset="${escapeHtml(preset.id)}">
          <span class="nav-item-label">${escapeHtml(preset.label)}</span>
          <span class="count-pill">${count}</span>
        </button>
      `;
    }).join("");

    dom.primaryFilterList.innerHTML = (state.resourcesData?.categories || [])
      .map((cat) => {
        const count = catCountMap[cat.name] || 0;
        const isCatActive = state.resCategory === cat.name && !state.resSubcategory;
        let subHtml = "";
        if (cat.subcategories && cat.subcategories.length > 0) {
          const subItems = cat.subcategories
            .map((sub) => {
              const sCount = subCountMap[`${cat.name}::${sub.name}`] || 0;
              const isSubActive = state.resCategory === cat.name && state.resSubcategory === sub.name;
              return `
                <button
                  type="button"
                  class="nav-item nav-subitem${isSubActive ? " is-active" : ""}"
                  data-res-category="${escapeHtml(cat.name)}"
                  data-res-subcategory="${escapeHtml(sub.name)}"
                >
                  <span class="nav-item-label">${escapeHtml(sub.name)}</span>
                  <span class="count-pill">${sCount}</span>
                </button>
              `;
            })
            .join("");
          subHtml = `<div class="nav-sublist">${subItems}</div>`;
        }
        return `
          <div>
            <button
              type="button"
              class="nav-item${isCatActive ? " is-active" : ""}"
              data-res-category="${escapeHtml(cat.name)}"
            >
              <span class="nav-item-label">${escapeHtml(cat.name)}</span>
              <span class="count-pill">${count}</span>
            </button>
            ${subHtml}
          </div>
        `;
      })
      .join("");
  }

  function renderTagsBar() {
    const isLive = state.tab === "live";
    const terms = getQueryTerms(state.query);
    const list = isLive ? state.liveData?.jobs || [] : state.resourcesData?.items || [];
    const itemsForTags = list.filter((it) =>
      isLive
        ? matchesLiveFilters(it, { skipTags: true }) && scoreItem(it, terms, true) > 0
        : matchesResourceFilters(it, { skipTags: true }) && scoreItem(it, terms, false) > 0
    );

    const tagCounts = {};
    for (const it of itemsForTags) {
      for (const tag of it.tags || []) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    }

    function filterNonZero(tagsList) {
      return tagsList.filter((tag) => (tagCounts[tag] || 0) > 0 || state.tags.includes(tag));
    }

    function compactList(tagsList, maxCompact) {
      if (state.showAllTags || tagsList.length <= maxCompact) return tagsList;
      const head = tagsList.slice(0, maxCompact);
      const selectedExtra = tagsList.slice(maxCompact).filter((t) => state.tags.includes(t));
      return [...head, ...selectedExtra];
    }

    function renderGroup(tagsList) {
      return tagsList
        .map((tag) => {
          const count = tagCounts[tag] || 0;
          const isActive = state.tags.includes(tag);
          return `
            <button
              type="button"
              class="chip${isActive ? " is-active" : ""}"
              data-tag="${escapeHtml(tag)}"
              aria-pressed="${isActive}"
            >
              <span>${escapeHtml(tag)}</span>
              <span class="chip-count">${count}</span>
            </button>
          `;
        })
        .join("");
    }

    let fullPrimary = [];
    let fullSecondary = [];
    if (isLive) {
      const highlightTags = ["Intern", "Junior", "Fullstack", "Worldwide", "APAC"];
      const techTags = (state.liveData?.availableTags || []).filter((t) => !highlightTags.includes(t));
      dom.primaryTagsLabel.textContent = "Cấp bậc & Khu vực:";
      dom.secondaryTagsLabel.textContent = "Tech Stack:";
      fullPrimary = filterNonZero(highlightTags);
      fullSecondary = filterNonZero(techTags);
    } else {
      dom.primaryTagsLabel.textContent = "Hình thức & Khu vực:";
      dom.secondaryTagsLabel.textContent = "Tech Stack & Vai trò:";
      fullPrimary = filterNonZero(state.resourcesData?.tagGroups?.workStyle || []);
      fullSecondary = filterNonZero(state.resourcesData?.tagGroups?.tech || []);
    }

    const shownPrimary = compactList(fullPrimary, 6);
    const shownSecondary = compactList(fullSecondary, 7);

    dom.primaryTagsContainer.innerHTML = renderGroup(shownPrimary);
    dom.secondaryTagsContainer.innerHTML = renderGroup(shownSecondary);

    const hiddenCount =
      (fullPrimary.length - shownPrimary.length) +
      (fullSecondary.length - shownSecondary.length);

    if (state.showAllTags && (fullPrimary.length > 6 || fullSecondary.length > 7)) {
      dom.toggleMoreTagsBtn.hidden = false;
      dom.toggleMoreTagsBtn.textContent = "Thu gọn tags";
    } else if (hiddenCount > 0) {
      dom.toggleMoreTagsBtn.hidden = false;
      dom.toggleMoreTagsBtn.textContent = `Mở rộng (+${hiddenCount} tags)`;
    } else {
      dom.toggleMoreTagsBtn.hidden = true;
    }

    const hasTags = state.tags.length > 0;
    dom.selectedTagsBadge.textContent = String(state.tags.length);
    dom.selectedTagsBadge.hidden = !hasTags;
    dom.clearTagsBtn.hidden = !hasTags;
  }

  function renderHeroStats() {
    const jobs = state.liveData?.jobs || [];
    const items = state.resourcesData?.items || [];

    const internCount = jobs.filter((j) => j.level === "Intern").length;
    const fullstackCount = jobs.filter(
      (j) => j.roleFocus === "Fullstack" || (j.tags || []).includes("Fullstack")
    ).length;
    const studentCount = items.filter((it) => it.isCuratedIntern).length;
    const aliveCount = items.filter((it) => it.linkStatus !== "dead").length;

    dom.statInternVal.textContent = String(internCount);
    dom.statFullstackVal.textContent = String(fullstackCount);
    dom.statStudentVal.textContent = String(studentCount);
    dom.statAliveVal.textContent = String(aliveCount);

    dom.statInternBtn.classList.toggle(
      "is-active",
      state.tab === "live" && state.livePreset === "intern" && !state.liveSource && !state.liveRole
    );
    dom.statFullstackBtn.classList.toggle(
      "is-active",
      state.tab === "live" && state.livePreset === "fullstack" && !state.liveSource && !state.liveRole
    );
    dom.statStudentBtn.classList.toggle(
      "is-active",
      state.tab === "resources" && state.resPreset === "student_fullstack" && !state.resCategory
    );
    dom.statAliveBtn.classList.toggle(
      "is-active",
      state.tab === "resources" && state.resPreset === "all" && !state.resCategory && state.hideDeadLinks
    );
  }

  function renderStatusStrip(filteredCount) {
    const isLive = state.tab === "live";
    const total = isLive ? state.liveData?.totalJobs || 0 : state.resourcesData?.totalItems || 0;
    dom.resultsCountText.textContent = isLive
      ? `Hiển thị ${filteredCount} / ${total} tin tuyển dụng`
      : `Hiển thị ${filteredCount} / ${total} tài nguyên`;

    dom.wrapHideDead.hidden = isLive;
    dom.wrapOnlyDesc.hidden = isLive;
    dom.hideDeadLinks.checked = state.hideDeadLinks;
    dom.onlyWithDesc.checked = state.onlyWithDesc;

    const savedTotal = getSavedCountTotal();
    dom.savedCountBadge.textContent = String(savedTotal);

    const isSavedMode = isLive
      ? state.livePreset === "saved" && !state.liveSource && !state.liveRole
      : state.resPreset === "saved" && !state.resCategory;
    dom.headerSavedBtn.classList.toggle("is-active", isSavedMode);
    dom.headerSavedBtn.setAttribute("aria-pressed", String(isSavedMode));
    dom.savedToolbar.hidden = !isSavedMode;

    if (isSavedMode) {
      const sourceList = isLive ? state.liveData?.jobs || [] : state.resourcesData?.items || [];
      const savedInTab = sourceList.filter((it) => isItemSaved(it.id));
      const statusCounts = { all: savedInTab.length };
      for (const it of savedInTab) {
        const st = getSavedEntry(it.id)?.status || "none";
        statusCounts[st] = (statusCounts[st] || 0) + 1;
      }
      dom.statusFilterPills.innerHTML = STATUS_OPTIONS.map((opt) => {
        const cnt = statusCounts[opt.id] || 0;
        const active = state.savedStatusFilter === opt.id;
        return `
          <button type="button" class="chip${active ? " is-active" : ""}" data-status="${opt.id}">
            <span>${opt.label}</span>
            <span class="chip-count">${cnt}</span>
          </button>
        `;
      }).join("");
    }

    // Active filter pills
    const pills = [];
    if (state.query.trim()) {
      pills.push({ label: `Từ khóa: "${state.query.trim()}"`, type: "query" });
    }
    if (isLive) {
      if (state.liveSource) pills.push({ label: `Nguồn: ${state.liveSource}`, type: "liveSource" });
      if (state.liveRole) pills.push({ label: `Mảng: ${state.liveRole}`, type: "liveRole" });
      if (state.livePreset !== "all") {
        const p = LIVE_PRESETS.find((x) => x.id === state.livePreset);
        if (p) pills.push({ label: `Chế độ: ${p.label}`, type: "livePreset" });
      }
    } else {
      if (state.resCategory) {
        const catLabel = state.resSubcategory
          ? `${state.resCategory} › ${state.resSubcategory}`
          : state.resCategory;
        pills.push({ label: `Danh mục: ${catLabel}`, type: "resCategory" });
      } else if (state.resPreset !== "all") {
        const p = RESOURCE_PRESETS.find((x) => x.id === state.resPreset);
        if (p) pills.push({ label: `Chế độ: ${p.label}`, type: "resPreset" });
      }
      if (state.onlyWithDesc) pills.push({ label: "Chỉ mục có mô tả", type: "desc" });
    }

    for (const tag of state.tags) {
      pills.push({ label: `Tag: ${tag}`, type: "tag", value: tag });
    }

    if (pills.length === 0) {
      dom.activeFilters.innerHTML = "";
    } else {
      const pillsHtml = pills
        .map(
          (pill) => `
          <span class="filter-pill">
            <span>${escapeHtml(pill.label)}</span>
            <button
              type="button"
              data-clear-type="${escapeHtml(pill.type)}"
              data-clear-value="${escapeHtml(pill.value || "")}"
              aria-label="Xóa bộ lọc ${escapeHtml(pill.label)}"
            >×</button>
          </span>
        `
        )
        .join("");
      dom.activeFilters.innerHTML = `${pillsHtml}<button type="button" class="link-btn" id="clear-all-filters-btn">Xóa tất cả</button>`;
    }

    dom.sortSelect.value = state.sort;
    dom.searchClearBtn.hidden = state.query.length === 0;
    dom.searchKbd.hidden = state.query.length > 0;
  }

  function renderStatusBadgeHtml(savedEntry) {
    if (!savedEntry || !savedEntry.status || savedEntry.status === "none") return "";
    const label = STATUS_LABELS[savedEntry.status] || "";
    if (!label) return "";
    return `<span class="badge badge-status-${escapeHtml(savedEntry.status)}">${escapeHtml(label)}</span>`;
  }

  function renderLevelBadgeHtml(level) {
    if (level === "Intern") return `<span class="badge badge-level-intern">Intern</span>`;
    if (level === "Junior") return `<span class="badge badge-level-junior">Junior</span>`;
    return `<span class="badge badge-level-mid">${escapeHtml(level)}</span>`;
  }

  function getInitials(name) {
    const clean = String(name || "").trim();
    if (!clean) return "?";
    const parts = clean.split(/[\s./_-]+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  function getAvatarColorIndex(name) {
    let hash = 0;
    const str = String(name || "");
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % 6;
  }

  function renderItemAvatar(name, domain, small) {
    const initials = escapeHtml(getInitials(name));
    const colorIdx = getAvatarColorIndex(name);
    const sizeCls = small ? " is-sm" : "";
    const imgHtml = domain
      ? `<img class="avatar-img" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" alt="" loading="lazy" decoding="async" onerror="this.hidden=true">`
      : "";
    return `<span class="item-avatar avatar-c${colorIdx}${sizeCls}" aria-hidden="true"><span>${initials}</span>${imgHtml}</span>`;
  }

  function renderLinkHealthPill(item) {
    if (!item.linkStatus || item.linkStatus === "unknown") return "";
    const label = LINK_STATUS_LABELS[item.linkStatus] || "";
    const codeText = item.linkHttpCode ? ` (${item.linkHttpCode})` : "";
    return `
      <span class="link-health-pill" title="Trạng thái kiểm tra link gần nhất${escapeHtml(codeText)}">
        <span class="health-dot is-${escapeHtml(item.linkStatus)}" aria-hidden="true"></span>
        <span>${escapeHtml(label)}</span>
      </span>
    `;
  }

  function renderResults(filteredItems) {
    const total = filteredItems.length;
    if (total === 0) {
      dom.resultsContainer.innerHTML = "";
      dom.emptyState.hidden = false;
      dom.paginationBar.hidden = true;
      return;
    }

    dom.emptyState.hidden = true;
    const visibleItems = filteredItems.slice(0, state.limit);
    const terms = getQueryTerms(state.query);
    const isGrid = state.view === "grid";
    const isLive = state.tab === "live";

    dom.resultsContainer.className = isGrid ? "results-grid" : "results-list";

    const html = visibleItems
      .map((item) => {
        const saved = isItemSaved(item.id);
        const savedEntry = getSavedEntry(item.id);
        const titleHtml = highlightPlainText(item.title, terms);
        const descHtml = item.description ? renderSafeDescription(item.description, terms) : "";
        const statusBadge = renderStatusBadgeHtml(savedEntry);

        const bookmarkIcon = saved
          ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>'
          : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>';

        if (!isGrid) {
          const leftBadge = isLive
            ? `${renderLevelBadgeHtml(item.level)} <span class="badge">${escapeHtml(item.source)}</span>`
            : `<span class="badge">${escapeHtml(item.subcategory ? `${item.category} › ${item.subcategory}` : item.category)}</span>`;
          const subLine = isLive
            ? `${escapeHtml(item.company)} • ${escapeHtml(item.location)} • ${escapeHtml(formatRelativeTime(item.publishedTs))}`
            : escapeHtml(item.domain);

          const avatarName = isLive ? item.company || item.title : item.title;
          return `
            <article class="list-row" data-id="${escapeHtml(item.id)}">
              <div class="list-row-main">
                ${renderItemAvatar(avatarName, item.domain, true)}
                <div class="list-row-text">
                  <div class="list-row-title">
                    <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${titleHtml}</a>
                    ${leftBadge}
                    ${statusBadge}
                  </div>
                  <div class="card-domain">${subLine}</div>
                </div>
              </div>
              <div class="list-row-desc">${descHtml || '<span class="is-empty">Chưa có mô tả chi tiết</span>'}</div>
              <div class="list-row-actions">
                <button type="button" class="action-link" data-action="copy" data-id="${escapeHtml(item.id)}">Copy</button>
                <button type="button" class="action-link" data-action="detail" data-id="${escapeHtml(item.id)}">Ghi chú</button>
                <button
                  type="button"
                  class="bookmark-btn${saved ? " is-saved" : ""}"
                  data-action="bookmark"
                  data-id="${escapeHtml(item.id)}"
                  aria-label="${saved ? "Bỏ lưu" : "Lưu"} ${escapeHtml(item.title)}"
                  aria-pressed="${saved}"
                >${bookmarkIcon}</button>
              </div>
            </article>
          `;
        }

        const topBadges = isLive
          ? `
            ${renderLevelBadgeHtml(item.level)}
            ${item.roleFocus === "Fullstack" ? '<span class="badge badge-role-fullstack">Fullstack</span>' : `<span class="badge">${escapeHtml(item.roleFocus)}</span>`}
            <span class="badge">${escapeHtml(item.source)}</span>
            ${statusBadge}
          `
          : `
            <span class="badge">${escapeHtml(item.subcategory ? `${item.category} › ${item.subcategory}` : item.category)}</span>
            ${renderLinkHealthPill(item)}
            ${statusBadge}
          `;

        const metaLine = isLive
          ? `
            <div class="card-meta-line">
              <span class="card-company">${highlightPlainText(item.company, terms)}</span>
              <span>•</span>
              <span>${escapeHtml(item.location)}</span>
              ${item.publishedTs ? `<span>•</span><span>${escapeHtml(formatRelativeTime(item.publishedTs))}</span>` : ""}
              ${item.salary ? `<span>•</span><span class="card-salary">${escapeHtml(item.salary)}</span>` : ""}
            </div>
          `
          : `<span class="card-domain">${escapeHtml(item.domain)}</span>`;

        const visibleTags = (item.tags || []).slice(0, 4);
        const extraTagCount = (item.tags || []).length - visibleTags.length;
        const tagsHtml =
          visibleTags.length > 0
            ? `<div class="card-tags">
                ${visibleTags.map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`).join("")}
                ${extraTagCount > 0 ? `<span class="tag-pill">+${extraTagCount}</span>` : ""}
              </div>`
            : "";

        const noteHtml =
          savedEntry && savedEntry.note
            ? `<div class="card-note-preview"><strong>Ghi chú:</strong> ${escapeHtml(savedEntry.note)}</div>`
            : "";

        return `
          <article class="card" data-id="${escapeHtml(item.id)}">
            <div class="card-top">
              <div class="card-badges">${topBadges}</div>
              <button
                type="button"
                class="bookmark-btn${saved ? " is-saved" : ""}"
                data-action="bookmark"
                data-id="${escapeHtml(item.id)}"
                aria-label="${saved ? "Bỏ lưu" : "Lưu"} ${escapeHtml(item.title)}"
                aria-pressed="${saved}"
                title="${saved ? "Bỏ lưu" : "Lưu mục này"}"
              >${bookmarkIcon}</button>
            </div>

            <div class="card-head-row">
              ${renderItemAvatar(isLive ? item.company || item.title : item.title, item.domain, false)}
              <div class="card-title-group">
                <h3 class="card-title">
                  <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${titleHtml}</a>
                </h3>
                ${metaLine}
              </div>
            </div>

            <p class="card-desc${descHtml ? "" : " is-empty"}">
              ${descHtml || "Chưa có mô tả chi tiết."}
            </p>

            ${noteHtml}
            ${tagsHtml}

            <div class="card-footer">
              <div class="card-actions">
                <a class="action-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
                  <span>${isLive ? "Ứng tuyển" : "Mở trang"}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                </a>
                <button type="button" class="action-link" data-action="copy" data-id="${escapeHtml(item.id)}">Sao chép</button>
              </div>
              <button type="button" class="action-link" data-action="detail" data-id="${escapeHtml(item.id)}">
                ${savedEntry && savedEntry.note ? "Sửa ghi chú" : "Ghi chú"}
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    dom.resultsContainer.innerHTML = html;

    const remaining = total - visibleItems.length;
    if (remaining > 0) {
      dom.paginationBar.hidden = false;
      dom.loadMoreBtn.textContent = `Xem thêm (${Math.min(PAGE_SIZE, remaining)} / còn ${remaining})`;
      dom.showAllBtn.textContent = `Hiện tất cả (${total})`;
    } else {
      dom.paginationBar.hidden = true;
    }
  }

  function renderAll() {
    renderTopTabs();
    renderHeroStats();
    renderSidebar();
    renderTagsBar();
    const filtered = getFilteredAndSorted();
    renderStatusStrip(filtered.length);
    renderResults(filtered);
    syncStateToUrl();
  }

  /* -------- Modal & Export -------- */

  function buildIssueReportUrl(item) {
    const title = encodeURIComponent(`[Dead Link / Issue] ${item.title}`);
    const body = encodeURIComponent(
      `- **Mục:** ${item.title}\n- **URL:** ${item.url}\n- **Mô tả vấn đề:** Link không truy cập được / thông tin hết hạn.`
    );
    return `${DEFAULT_REPO_URL}/issues/new?title=${title}&body=${body}`;
  }

  function openDetailModal(itemId) {
    const found = findItemById(itemId);
    if (!found) return;
    const { kind, item } = found;

    state.activeModalItemId = itemId;
    const savedEntry = getSavedEntry(itemId);
    const saved = isItemSaved(itemId);

    dom.modalCategoryBadge.textContent =
      kind === "live"
        ? `${item.source} • ${item.level} • ${item.roleFocus}`
        : item.subcategory
        ? `${item.category} › ${item.subcategory}`
        : item.category;

    dom.modalTitle.textContent = item.title;
    dom.modalDomain.textContent = item.url;

    if (kind === "live") {
      dom.modalMetaRow.hidden = false;
      dom.modalMetaRow.innerHTML = `
        <span><strong>Công ty:</strong> ${escapeHtml(item.company)}</span>
        <span>•</span>
        <span><strong>Địa điểm:</strong> ${escapeHtml(item.location)}</span>
        ${item.salary ? `<span>•</span><span><strong>Lương:</strong> ${escapeHtml(item.salary)}</span>` : ""}
      `;
    } else {
      dom.modalMetaRow.hidden = true;
      dom.modalMetaRow.innerHTML = "";
    }

    dom.modalDescription.innerHTML = item.description
      ? renderSafeDescription(item.description, [])
      : '<span class="is-empty">Chưa có mô tả chi tiết.</span>';

    dom.modalTags.innerHTML = (item.tags || [])
      .map((t) => `<span class="tag-pill">${escapeHtml(t)}</span>`)
      .join("");

    dom.modalStatusSelect.value = savedEntry?.status || "none";
    dom.modalNoteInput.value = savedEntry?.note || "";
    dom.modalBookmarkBtn.textContent = saved ? "Đã lưu (Bấm để bỏ)" : "Lưu mục này";
    dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    dom.modalOpenLink.href = item.url;
    dom.modalReportLink.href = buildIssueReportUrl(item);

    dom.detailModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.modalStatusSelect.focus();
  }

  function closeDetailModal() {
    if (dom.detailModal.hidden) return;
    if (state.activeModalItemId) {
      updateItemMeta(
        state.activeModalItemId,
        dom.modalStatusSelect.value,
        dom.modalNoteInput.value
      );
    }
    state.activeModalItemId = null;
    dom.detailModal.hidden = true;
    document.body.style.overflow = "";
  }

  function exportSaved(format) {
    const allItems = getAllKnownItems();
    const savedRecords = [];
    for (const it of allItems) {
      if (!isItemSaved(it.id)) continue;
      const isLiveJob = Boolean(it.source);
      savedRecords.push({
        kind: isLiveJob ? "Live Job" : "Resource",
        title: it.title,
        url: it.url,
        group: isLiveJob ? `${it.company} (${it.level})` : `${it.category}${it.subcategory ? ` › ${it.subcategory}` : ""}`,
        tags: (it.tags || []).join("; "),
        description: it.description || "",
        entry: getSavedEntry(it.id) || {},
      });
    }

    if (savedRecords.length === 0) {
      showToast("Chưa có mục nào được lưu để xuất");
      return;
    }

    let content = "";
    let filename = "";
    let mime = "";

    if (format === "md") {
      const lines = ["# Danh sách Việc làm & Tài nguyên đã lưu", ""];
      for (const rec of savedRecords) {
        const statusLabel = STATUS_LABELS[rec.entry.status || "none"];
        lines.push(`- **[${rec.title}](${rec.url})** [${rec.kind}] (${rec.group}) — _${statusLabel}_`);
        if (rec.description) lines.push(`  - Mô tả: ${rec.description}`);
        if (rec.entry.note) lines.push(`  - Ghi chú: ${rec.entry.note}`);
      }
      content = lines.join("\n");
      filename = "remote_intern_saved.md";
      mime = "text/markdown;charset=utf-8";
    } else {
      const csvEscape = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
      const rows = [
        ["Type", "Title", "URL", "Company/Category", "Status", "Tags", "Description", "Note"]
          .map(csvEscape)
          .join(","),
      ];
      for (const rec of savedRecords) {
        rows.push(
          [
            rec.kind,
            rec.title,
            rec.url,
            rec.group,
            STATUS_LABELS[rec.entry.status || "none"],
            rec.tags,
            rec.description,
            rec.entry.note || "",
          ]
            .map(csvEscape)
            .join(",")
        );
      }
      content = "\uFEFF" + rows.join("\r\n");
      filename = "remote_intern_saved.csv";
      mime = "text/csv;charset=utf-8";
    }

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Đã tải xuống ${filename}`);
  }

  /* -------- Helpers & Events -------- */

  let toastTimer = null;
  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
    }, 2400);
  }

  async function copyUrl(url) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = url;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      showToast("Đã sao chép URL");
    } catch (_) {
      showToast("Không thể sao chép tự động");
    }
  }

  function openMobileSidebar() {
    dom.sidebar.classList.add("is-open");
    dom.sidebarBackdrop.hidden = false;
    dom.sidebarToggleBtn.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove("is-open");
    dom.sidebarBackdrop.hidden = true;
    dom.sidebarToggleBtn.setAttribute("aria-expanded", "false");
    if (dom.detailModal.hidden) {
      document.body.style.overflow = "";
    }
  }

  function resetCurrentTabFilters() {
    state.query = "";
    state.tags = [];
    state.savedStatusFilter = "all";
    state.limit = PAGE_SIZE;
    dom.searchInput.value = "";
    if (state.tab === "live") {
      state.livePreset = "all";
      state.liveSource = null;
      state.liveRole = null;
      state.sort = "newest";
    } else {
      state.resPreset = "all";
      state.resCategory = null;
      state.resSubcategory = null;
      state.onlyWithDesc = false;
      state.sort = "relevance";
    }
    renderAll();
  }

  function switchTab(nextTab) {
    if (state.tab === nextTab) return;
    state.tab = nextTab;
    state.tags = [];
    state.savedStatusFilter = "all";
    state.limit = PAGE_SIZE;
    if (nextTab === "live" && state.sort === "relevance" && !state.query.trim()) {
      state.sort = "newest";
    } else if (nextTab === "resources" && state.sort === "newest") {
      state.sort = "relevance";
    }
    renderAll();
  }

  function bindEvents() {
    let searchDebounce = null;
    dom.searchInput.addEventListener("input", () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        state.query = dom.searchInput.value;
        state.limit = PAGE_SIZE;
        if (state.query.trim() && state.tab === "live" && state.sort === "newest") {
          state.sort = "relevance";
        }
        renderAll();
      }, 90);
    });

    dom.searchClearBtn.addEventListener("click", () => {
      state.query = "";
      state.limit = PAGE_SIZE;
      dom.searchInput.value = "";
      dom.searchInput.focus();
      renderAll();
    });

    dom.brandReset.addEventListener("click", (e) => {
      e.preventDefault();
      resetCurrentTabFilters();
    });

    dom.themeToggleBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "dark-dimmed";
      applyTheme(current === "dark-dimmed" ? "light" : "dark-dimmed", true);
    });

    dom.tabLiveBtn.addEventListener("click", () => switchTab("live"));
    dom.tabResourcesBtn.addEventListener("click", () => switchTab("resources"));

    dom.headerSavedBtn.addEventListener("click", () => {
      if (state.tab === "live") {
        const isAlready = state.livePreset === "saved" && !state.liveSource && !state.liveRole;
        state.liveSource = null;
        state.liveRole = null;
        state.livePreset = isAlready ? "all" : "saved";
      } else {
        const isAlready = state.resPreset === "saved" && !state.resCategory;
        state.resCategory = null;
        state.resSubcategory = null;
        state.resPreset = isAlready ? "all" : "saved";
      }
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.sidebarToggleBtn.addEventListener("click", openMobileSidebar);
    dom.sidebarCloseBtn.addEventListener("click", closeMobileSidebar);
    dom.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    dom.presetsList.addEventListener("click", (e) => {
      const liveBtn = e.target.closest("[data-live-preset]");
      if (liveBtn) {
        state.livePreset = liveBtn.dataset.livePreset;
        state.liveSource = null;
        state.liveRole = null;
        state.limit = PAGE_SIZE;
        closeMobileSidebar();
        renderAll();
        return;
      }
      const resBtn = e.target.closest("[data-res-preset]");
      if (resBtn) {
        state.resPreset = resBtn.dataset.resPreset;
        state.resCategory = null;
        state.resSubcategory = null;
        state.limit = PAGE_SIZE;
        closeMobileSidebar();
        renderAll();
      }
    });

    dom.primaryFilterList.addEventListener("click", (e) => {
      const srcBtn = e.target.closest("[data-live-source]");
      if (srcBtn) {
        const src = srcBtn.dataset.liveSource;
        state.liveSource = state.liveSource === src ? null : src;
        state.livePreset = "all";
        state.limit = PAGE_SIZE;
        closeMobileSidebar();
        renderAll();
        return;
      }
      const catBtn = e.target.closest("[data-res-category]");
      if (catBtn) {
        state.resCategory = catBtn.dataset.resCategory;
        state.resSubcategory = catBtn.dataset.resSubcategory || null;
        state.resPreset = "all";
        state.limit = PAGE_SIZE;
        closeMobileSidebar();
        renderAll();
      }
    });

    dom.secondaryFilterList.addEventListener("click", (e) => {
      const roleBtn = e.target.closest("[data-live-role]");
      if (!roleBtn) return;
      const role = roleBtn.dataset.liveRole;
      state.liveRole = state.liveRole === role ? null : role;
      state.livePreset = "all";
      state.limit = PAGE_SIZE;
      closeMobileSidebar();
      renderAll();
    });

    dom.hideDeadLinks.addEventListener("change", () => {
      state.hideDeadLinks = dom.hideDeadLinks.checked;
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.onlyWithDesc.addEventListener("change", () => {
      state.onlyWithDesc = dom.onlyWithDesc.checked;
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.sortSelect.addEventListener("change", () => {
      state.sort = dom.sortSelect.value;
      renderAll();
    });

    dom.viewGridBtn.addEventListener("click", () => {
      applyView("grid", true);
      renderAll();
    });

    dom.viewListBtn.addEventListener("click", () => {
      applyView("list", true);
      renderAll();
    });

    dom.activeFilters.addEventListener("click", (e) => {
      if (e.target.id === "clear-all-filters-btn") {
        resetCurrentTabFilters();
        return;
      }
      const btn = e.target.closest("[data-clear-type]");
      if (!btn) return;
      const type = btn.dataset.clearType;
      const val = btn.dataset.clearValue;
      if (type === "query") {
        state.query = "";
        dom.searchInput.value = "";
      } else if (type === "liveSource") state.liveSource = null;
      else if (type === "liveRole") state.liveRole = null;
      else if (type === "livePreset") state.livePreset = "all";
      else if (type === "resCategory") {
        state.resCategory = null;
        state.resSubcategory = null;
      } else if (type === "resPreset") state.resPreset = "all";
      else if (type === "tag") state.tags = state.tags.filter((t) => t !== val);
      else if (type === "desc") state.onlyWithDesc = false;

      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.tagBarToggle.addEventListener("click", () => {
      const expanded = dom.tagBarToggle.getAttribute("aria-expanded") === "true";
      dom.tagBarToggle.setAttribute("aria-expanded", String(!expanded));
      dom.tagBarBody.hidden = expanded;
    });

    dom.clearTagsBtn.addEventListener("click", () => {
      state.tags = [];
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.toggleMoreTagsBtn.addEventListener("click", () => {
      state.showAllTags = !state.showAllTags;
      renderTagsBar();
    });

    dom.statInternBtn.addEventListener("click", () => {
      state.tab = "live";
      state.livePreset = "intern";
      state.liveSource = null;
      state.liveRole = null;
      state.tags = [];
      state.sort = "newest";
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.statFullstackBtn.addEventListener("click", () => {
      state.tab = "live";
      state.livePreset = "fullstack";
      state.liveSource = null;
      state.liveRole = null;
      state.tags = [];
      state.sort = "newest";
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.statStudentBtn.addEventListener("click", () => {
      state.tab = "resources";
      state.resPreset = "student_fullstack";
      state.resCategory = null;
      state.resSubcategory = null;
      state.tags = [];
      state.sort = "relevance";
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.statAliveBtn.addEventListener("click", () => {
      state.tab = "resources";
      state.resPreset = "all";
      state.resCategory = null;
      state.resSubcategory = null;
      state.hideDeadLinks = true;
      state.tags = [];
      state.sort = "relevance";
      state.limit = PAGE_SIZE;
      renderAll();
    });

    [dom.primaryTagsContainer, dom.secondaryTagsContainer].forEach((container) => {
      container.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-tag]");
        if (!chip) return;
        const tag = chip.dataset.tag;
        state.tags = state.tags.includes(tag)
          ? state.tags.filter((t) => t !== tag)
          : [...state.tags, tag];
        state.limit = PAGE_SIZE;
        renderAll();
      });
    });

    dom.statusFilterPills.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status]");
      if (!btn) return;
      state.savedStatusFilter = btn.dataset.status;
      state.limit = PAGE_SIZE;
      renderAll();
    });

    dom.exportMdBtn.addEventListener("click", () => exportSaved("md"));
    dom.exportCsvBtn.addEventListener("click", () => exportSaved("csv"));

    dom.resultsContainer.addEventListener("click", (e) => {
      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      const itemId = actionEl.dataset.id;
      const found = findItemById(itemId);
      if (!found) return;

      if (action === "bookmark") toggleBookmark(itemId);
      else if (action === "copy") copyUrl(found.item.url);
      else if (action === "detail") openDetailModal(itemId);
    });

    dom.emptyResetBtn.addEventListener("click", resetCurrentTabFilters);

    dom.loadMoreBtn.addEventListener("click", () => {
      state.limit += PAGE_SIZE;
      renderAll();
    });

    dom.showAllBtn.addEventListener("click", () => {
      const list = state.tab === "live" ? state.liveData?.jobs || [] : state.resourcesData?.items || [];
      state.limit = list.length;
      renderAll();
    });

    dom.modalCloseBtn.addEventListener("click", closeDetailModal);
    dom.modalBackdrop.addEventListener("click", closeDetailModal);

    dom.modalBookmarkBtn.addEventListener("click", () => {
      if (!state.activeModalItemId) return;
      toggleBookmark(state.activeModalItemId);
      const saved = isItemSaved(state.activeModalItemId);
      dom.modalBookmarkBtn.textContent = saved ? "Đã lưu (Bấm để bỏ)" : "Lưu mục này";
      dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    });

    dom.modalCopyBtn.addEventListener("click", () => {
      if (!state.activeModalItemId) return;
      const found = findItemById(state.activeModalItemId);
      if (found) copyUrl(found.item.url);
    });

    dom.modalStatusSelect.addEventListener("change", () => {
      if (!state.activeModalItemId) return;
      updateItemMeta(
        state.activeModalItemId,
        dom.modalStatusSelect.value,
        dom.modalNoteInput.value
      );
    });

    document.addEventListener("keydown", (e) => {
      const target = e.target;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.key === "/" && !isTyping) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) {
        e.preventDefault();
        dom.searchInput.focus();
        dom.searchInput.select();
        return;
      }

      if (e.key === "Escape") {
        if (!dom.detailModal.hidden) {
          closeDetailModal();
          return;
        }
        if (dom.sidebar.classList.contains("is-open")) {
          closeMobileSidebar();
          return;
        }
        if (document.activeElement === dom.searchInput && state.query) {
          state.query = "";
          state.limit = PAGE_SIZE;
          dom.searchInput.value = "";
          renderAll();
        }
      }
    });
  }

  /* -------- Bootstrap -------- */

  async function loadDatasets() {
    let resourcesData = window.AWESOME_REMOTE_DATA || null;
    if (!resourcesData) {
      try {
        const resp = await fetch("./data.json");
        if (resp.ok) resourcesData = await resp.json();
      } catch (_) {}
    }

    let liveData = window.LIVE_JOBS_DATA || null;
    if (!liveData) {
      try {
        const resp = await fetch("./live_jobs.json");
        if (resp.ok) liveData = await resp.json();
      } catch (_) {}
    }
    return { resourcesData, liveData };
  }

  async function init() {
    cacheDom();
    loadPreferences();
    readStateFromUrl();

    const { resourcesData, liveData } = await loadDatasets();
    state.resourcesData = resourcesData;
    state.liveData = liveData;

    if (!state.liveData || !state.liveData.jobs || state.liveData.jobs.length === 0) {
      state.tab = "resources";
      state.sort = "relevance";
    }

    dom.searchInput.value = state.query;
    applyView(state.view, false);
    bindEvents();

    if (!state.resourcesData && !state.liveData) {
      dom.resultsCountText.textContent = "Không tải được dữ liệu.";
      dom.resultsContainer.innerHTML = `
        <div class="empty-state">
          <h3>Chưa có dữ liệu</h3>
          <p>Chạy <code>python web/fetch_live_jobs.py</code> và <code>python web/build_data.py</code> rồi tải lại trang.</p>
        </div>
      `;
      return;
    }

    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
