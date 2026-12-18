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
      id: "vn_apac",
      label: "Thực tập VN & APAC",
      categories: ["Vietnam & APAC Tech Internships"],
    },
    {
      id: "student_fullstack",
      label: "Thực tập & Fullstack (SV)",
      categories: [
        "Vietnam & APAC Tech Internships",
        "Internships & Open Source Programs",
        "Fullstack & Interview Prep (SV)",
      ],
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

  const KANBAN_STAGES = [
    { id: "interested", label: "Quan tâm" },
    { id: "applied", label: "Đã nộp CV" },
    { id: "interview", label: "Phỏng vấn" },
    { id: "offer", label: "Offer" },
  ];

  const DRAWER_STAGE_ORDER = ["interested", "applied", "interview", "offer", "ignored", "none"];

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
    lastBrowseView: "grid",
    limit: PAGE_SIZE,
    savedMap: {},
    activeModalItemId: null,
    lastFocusedEl: null,
    lastAuthFocusedEl: null,
    draggedItemId: null,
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
    dom.authOpenBtn = document.getElementById("auth-open-btn");
    dom.authBtnDot = document.getElementById("auth-btn-dot");
    dom.authBtnLabel = document.getElementById("auth-btn-label");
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
    dom.viewKanbanBtn = document.getElementById("view-kanban-btn");

    dom.savedToolbar = document.getElementById("saved-toolbar");
    dom.statusFilterPills = document.getElementById("status-filter-pills");
    dom.savedKanbanHint = document.getElementById("saved-kanban-hint");
    dom.exportMdBtn = document.getElementById("export-md-btn");
    dom.exportCsvBtn = document.getElementById("export-csv-btn");
    dom.exportJsonBtn = document.getElementById("export-json-btn");
    dom.importJsonBtn = document.getElementById("import-json-btn");
    dom.importJsonInput = document.getElementById("import-json-input");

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
    dom.modalAvatar = document.getElementById("modal-avatar");
    dom.modalCategoryBadge = document.getElementById("modal-category-badge");
    dom.modalTitle = document.getElementById("modal-title");
    dom.modalDomain = document.getElementById("modal-domain");
    dom.modalMetaRow = document.getElementById("modal-meta-row");
    dom.modalDescription = document.getElementById("modal-description");
    dom.modalTags = document.getElementById("modal-tags");
    dom.modalStagePills = document.getElementById("modal-stage-pills");
    dom.modalStatusSelect = document.getElementById("modal-status-select");
    dom.modalNoteInput = document.getElementById("modal-note-input");
    dom.modalSaveStatus = document.getElementById("modal-save-status");
    dom.modalBookmarkBtn = document.getElementById("modal-bookmark-btn");
    dom.modalCopyBtn = document.getElementById("modal-copy-btn");
    dom.modalReportLink = document.getElementById("modal-report-link");
    dom.modalOpenLink = document.getElementById("modal-open-link");

    dom.authModal = document.getElementById("auth-modal");
    dom.authModalBackdrop = document.getElementById("auth-modal-backdrop");
    dom.authModalCloseBtn = document.getElementById("auth-modal-close-btn");
    dom.authPanelSetup = document.getElementById("auth-panel-setup");
    dom.supabaseQuickForm = document.getElementById("supabase-quick-form");
    dom.supabaseUrlInput = document.getElementById("supabase-url-input");
    dom.supabaseKeyInput = document.getElementById("supabase-key-input");
    dom.supabaseConnectBtn = document.getElementById("supabase-connect-btn");
    dom.authSetupMsg = document.getElementById("auth-setup-msg");
    dom.authPanelLogin = document.getElementById("auth-panel-login");
    dom.authGithubBtn = document.getElementById("auth-github-btn");
    dom.authGithubDivider = document.getElementById("auth-github-divider");
    dom.authMagicForm = document.getElementById("auth-magic-form");
    dom.authEmailInput = document.getElementById("auth-email-input");
    dom.authMagicSubmitBtn = document.getElementById("auth-magic-submit-btn");
    dom.authLoginMsg = document.getElementById("auth-login-msg");
    dom.authChangeConfigBtn = document.getElementById("auth-change-config-btn");
    dom.authPanelAccount = document.getElementById("auth-panel-account");
    dom.authUserEmail = document.getElementById("auth-user-email");
    dom.authSyncStatus = document.getElementById("auth-sync-status");
    dom.authSyncNowBtn = document.getElementById("auth-sync-now-btn");
    dom.authLogoutBtn = document.getElementById("auth-logout-btn");
    dom.alertPrefsForm = document.getElementById("alert-prefs-form");
    dom.alertEnabledCheckbox = document.getElementById("alert-enabled-checkbox");
    dom.alertKeywordsInput = document.getElementById("alert-keywords-input");
    dom.alertSaveBtn = document.getElementById("alert-save-btn");
    dom.alertSaveMsg = document.getElementById("alert-save-msg");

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
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute("content", isDark ? "#22272e" : "#f6f8fa");
    }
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
    const nextView = view === "grid" || view === "list" || view === "kanban" ? view : "grid";
    state.view = nextView;
    if (nextView === "grid" || nextView === "list") {
      state.lastBrowseView = nextView;
    }
    if (dom.viewGridBtn && dom.viewListBtn && dom.viewKanbanBtn) {
      const isGrid = nextView === "grid";
      const isList = nextView === "list";
      const isKanban = nextView === "kanban";
      dom.viewGridBtn.classList.toggle("is-active", isGrid);
      dom.viewGridBtn.setAttribute("aria-pressed", String(isGrid));
      dom.viewListBtn.classList.toggle("is-active", isList);
      dom.viewListBtn.setAttribute("aria-pressed", String(isList));
      dom.viewKanbanBtn.classList.toggle("is-active", isKanban);
      dom.viewKanbanBtn.setAttribute("aria-pressed", String(isKanban));
    }
    if (persist && (nextView === "grid" || nextView === "list")) {
      try {
        localStorage.setItem(STORAGE_VIEW_KEY, nextView);
      } catch (_) {}
    }
  }

  function isSavedModeActive() {
    return state.tab === "live"
      ? state.livePreset === "saved" && !state.liveSource && !state.liveRole
      : state.resPreset === "saved" && !state.resCategory;
  }

  function exitKanbanIfNeeded() {
    if (state.view === "kanban") {
      applyView(state.lastBrowseView, false);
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

  function extractDomainSafe(url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch (_) {
      return "";
    }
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
    const snap = state.savedMap[itemId]?.snapshot;
    if (snap && snap.title) {
      const kind = snap.kind === "resources" ? "resources" : "live";
      return {
        kind,
        item: {
          id: itemId,
          title: snap.title,
          url: snap.url || "#",
          company: kind === "live" ? snap.company || "" : "",
          category: kind === "resources" ? snap.company || "Đã lưu" : "",
          domain: extractDomainSafe(snap.url || ""),
          description:
            "Tin tuyển dụng này đã đóng hoặc không còn trong danh sách hôm nay (hiển thị từ bản chụp đã lưu).",
          tags: [],
          level: "Saved",
          roleFocus: "",
          source: "Đã lưu",
          location: "",
          order: 999999,
          isSnapshot: true,
        },
      };
    }
    return null;
  }

  function getSavedCountTotal() {
    let count = 0;
    for (const itemId of Object.keys(state.savedMap)) {
      if (isItemSaved(itemId)) count++;
    }
    return count;
  }

  function collectAllSavedRecords() {
    const records = [];
    const seen = new Set();

    if (state.liveData && Array.isArray(state.liveData.jobs)) {
      for (const job of state.liveData.jobs) {
        if (isItemSaved(job.id) && !seen.has(job.id)) {
          seen.add(job.id);
          records.push({ kind: "live", item: job });
        }
      }
    }
    if (state.resourcesData && Array.isArray(state.resourcesData.items)) {
      for (const it of state.resourcesData.items) {
        if (isItemSaved(it.id) && !seen.has(it.id)) {
          seen.add(it.id);
          records.push({ kind: "resources", item: it });
        }
      }
    }
    for (const itemId of Object.keys(state.savedMap)) {
      if (!seen.has(itemId) && isItemSaved(itemId)) {
        const snapFound = findItemById(itemId);
        if (snapFound) {
          seen.add(itemId);
          records.push(snapFound);
        }
      }
    }

    records.sort((a, b) => {
      const tA = getSavedEntry(a.item.id)?.updatedAt || 0;
      const tB = getSavedEntry(b.item.id)?.updatedAt || 0;
      return tB - tA;
    });
    return records;
  }

  function getAllSavedItemsForKanban() {
    const allSaved = collectAllSavedRecords();
    const terms = getQueryTerms(state.query);
    return allSaved.filter(({ kind, item }) => {
      if (state.tags.length > 0) {
        for (const tag of state.tags) {
          if (!(item.tags || []).includes(tag)) return false;
        }
      }
      if (terms.length > 0 && scoreItem(item, terms, kind === "live") === 0) {
        return false;
      }
      return true;
    });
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
      if (window.CloudSync) {
        window.CloudSync.trackEvent("bookmark", { kind: found?.kind || "unknown" });
      }
    }
    persistSavedMap();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      const updated = state.savedMap[itemId];
      if (updated) {
        window.CloudSync.upsertItem(itemId, updated);
      } else {
        window.CloudSync.deleteItem(itemId);
      }
    }
    renderAll();
  }

  function updateItemMeta(itemId, status, note, skipRender) {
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
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      const updated = state.savedMap[itemId];
      if (updated) {
        window.CloudSync.upsertItem(itemId, updated);
      } else {
        window.CloudSync.deleteItem(itemId);
      }
    }
    if (!skipRender) {
      renderAll();
    } else {
      dom.savedCountBadge.textContent = String(getSavedCountTotal());
    }
  }

  function updateItemStage(itemId, stage) {
    const existing = state.savedMap[itemId];
    const found = findItemById(itemId);
    state.savedMap[itemId] = {
      saved: true,
      status: stage,
      note: existing?.note || "",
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
    persistSavedMap();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      window.CloudSync.upsertItem(itemId, state.savedMap[itemId]);
    }
    showToast(`Đã chuyển sang "${STATUS_LABELS[stage] || stage}"`);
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
    const viewParam = params.get("view");
    if (viewParam === "kanban") {
      state.view = "kanban";
      state.savedStatusFilter = "all";
      if (state.tab === "live") {
        state.livePreset = "saved";
        state.liveSource = null;
        state.liveRole = null;
      } else {
        state.resPreset = "saved";
        state.resCategory = null;
        state.resSubcategory = null;
      }
    } else if (viewParam === "grid" || viewParam === "list") {
      state.view = viewParam;
      state.lastBrowseView = viewParam;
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
    if (state.view === "kanban") {
      params.set("view", "kanban");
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
    const isKanban = state.view === "kanban";
    const total = isLive ? state.liveData?.totalJobs || 0 : state.resourcesData?.totalItems || 0;
    const savedTotal = getSavedCountTotal();

    if (isKanban) {
      const hasFilter = Boolean(state.query.trim() || state.tags.length > 0);
      dom.resultsCountText.textContent = hasFilter
        ? `Bảng Kanban: ${filteredCount} / ${savedTotal} mục đang theo dõi`
        : `Bảng Kanban: ${filteredCount} mục đang theo dõi`;
    } else {
      dom.resultsCountText.textContent = isLive
        ? `Hiển thị ${filteredCount} / ${total} tin tuyển dụng`
        : `Hiển thị ${filteredCount} / ${total} tài nguyên`;
    }

    dom.wrapHideDead.hidden = isLive || isKanban;
    dom.wrapOnlyDesc.hidden = isLive || isKanban;
    dom.hideDeadLinks.checked = state.hideDeadLinks;
    dom.onlyWithDesc.checked = state.onlyWithDesc;

    dom.savedCountBadge.textContent = String(savedTotal);

    const isSavedMode = isSavedModeActive() || isKanban;
    dom.headerSavedBtn.classList.toggle("is-active", isSavedMode);
    dom.headerSavedBtn.setAttribute("aria-pressed", String(isSavedMode));
    dom.savedToolbar.hidden = !isSavedMode;
    dom.statusFilterPills.hidden = isKanban;
    dom.savedKanbanHint.hidden = !isKanban;

    if (isSavedMode && !isKanban) {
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

  function renderLinkHealthInline(item) {
    if (!item.linkStatus || item.linkStatus === "unknown") return "";
    const label = LINK_STATUS_LABELS[item.linkStatus] || "";
    const codeText = item.linkHttpCode ? ` (${item.linkHttpCode})` : "";
    return `
      <span class="health-inline is-${escapeHtml(item.linkStatus)}" title="Trạng thái kiểm tra link gần nhất${escapeHtml(codeText)}">
        <span class="health-dot is-${escapeHtml(item.linkStatus)}" aria-hidden="true"></span>
        <span>${escapeHtml(label)}</span>
      </span>
    `;
  }

  function renderKanbanCardHtml(rec, terms) {
    const { kind, item } = rec;
    const entry = getSavedEntry(item.id) || {};
    const currentStage = entry.status || "none";
    const avatarName = kind === "live" ? item.company || item.title : item.title;
    const metaLabel = kind === "live" ? item.company || item.domain : item.category || item.domain;
    const stageOptionsHtml = DRAWER_STAGE_ORDER.map(
      (st) =>
        `<option value="${st}"${currentStage === st ? " selected" : ""}>${escapeHtml(STATUS_LABELS[st])}</option>`
    ).join("");

    return `
      <article class="kanban-card" draggable="true" data-kanban-id="${escapeHtml(item.id)}">
        <div class="kanban-card-head">
          <div class="kanban-card-main">
            ${renderItemAvatar(avatarName, item.domain, true)}
            <h4 class="kanban-card-title">
              <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${highlightPlainText(item.title, terms)}</a>
            </h4>
          </div>
          <button
            type="button"
            class="bookmark-btn is-saved"
            data-action="bookmark"
            data-id="${escapeHtml(item.id)}"
            aria-label="Bỏ lưu ${escapeHtml(item.title)}"
            aria-pressed="true"
            title="Bỏ lưu mục này"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
          </button>
        </div>

        <div class="kanban-card-meta">
          <span>${escapeHtml(metaLabel)}</span>
          <span class="kanban-kind-tag">${kind === "live" ? "Live" : "Tài nguyên"}</span>
        </div>

        ${entry.note ? `<div class="kanban-card-note">${escapeHtml(entry.note)}</div>` : ""}

        <div class="kanban-card-footer">
          <select
            class="select-control kanban-stage-select"
            data-action="kanban-stage"
            data-id="${escapeHtml(item.id)}"
            aria-label="Chuyển trạng thái cho ${escapeHtml(item.title)}"
          >
            ${stageOptionsHtml}
          </select>
          <button type="button" class="action-link" data-action="detail" data-id="${escapeHtml(item.id)}">Chi tiết</button>
        </div>
      </article>
    `;
  }

  function renderKanbanBoard(records) {
    dom.emptyState.hidden = true;
    dom.paginationBar.hidden = true;
    dom.resultsContainer.className = "results-kanban";

    const totalSaved = getSavedCountTotal();
    if (records.length === 0) {
      if (totalSaved === 0) {
        dom.resultsContainer.innerHTML = `
          <div class="kanban-empty-board">
            <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="5" height="18" rx="1"></rect>
              <rect x="10" y="3" width="5" height="12" rx="1"></rect>
              <rect x="17" y="3" width="4" height="15" rx="1"></rect>
            </svg>
            <h3>Bảng Kanban đang trống</h3>
            <p>Bấm nút Bookmark trên bất kỳ tin tuyển dụng hoặc tài nguyên nào để đưa vào pipeline theo dõi từ Quan tâm đến Offer.</p>
            <div class="kanban-empty-actions">
              <button type="button" class="btn btn-primary btn-sm" data-kanban-suggest="intern">Xem Thực tập đang mở</button>
              <button type="button" class="btn btn-outline btn-sm" data-kanban-suggest="student">Xem Lộ trình &amp; Kênh SV</button>
            </div>
          </div>
        `;
      } else {
        dom.resultsContainer.innerHTML = `
          <div class="kanban-empty-board">
            <h3>Không có mục đã lưu nào khớp bộ lọc hiện tại</h3>
            <p>Thử xóa từ khóa hoặc bỏ bớt tag đang chọn để xem toàn bộ ${totalSaved} mục bạn đã lưu.</p>
            <div class="kanban-empty-actions">
              <button type="button" class="btn btn-primary btn-sm" data-kanban-suggest="clear">Xóa bộ lọc tìm kiếm</button>
            </div>
          </div>
        `;
      }
      return;
    }

    const terms = getQueryTerms(state.query);
    const groups = {
      interested: [],
      applied: [],
      interview: [],
      offer: [],
      other: [],
    };

    for (const rec of records) {
      const st = getSavedEntry(rec.item.id)?.status || "none";
      if (groups[st]) {
        groups[st].push(rec);
      } else {
        groups.other.push(rec);
      }
    }

    const colsHtml = KANBAN_STAGES.map((stage) => {
      const list = groups[stage.id];
      const cardsHtml =
        list.length > 0
          ? list.map((rec) => renderKanbanCardHtml(rec, terms)).join("")
          : '<div class="kanban-empty">Kéo thẻ vào đây</div>';
      return `
        <div class="kanban-col" data-kanban-stage="${stage.id}">
          <div class="kanban-col-header">
            <span class="kanban-col-title">
              <span class="kanban-dot is-${stage.id}" aria-hidden="true"></span>
              <span>${escapeHtml(stage.label)}</span>
            </span>
            <span class="count-pill">${list.length}</span>
          </div>
          <div class="kanban-col-body">${cardsHtml}</div>
        </div>
      `;
    }).join("");

    const otherHtml =
      groups.other.length > 0
        ? `
          <div class="kanban-other-tray">
            <div class="kanban-other-header">
              <span>Chưa phân loại / Bỏ qua (${groups.other.length})</span>
            </div>
            <div class="kanban-other-grid">
              ${groups.other.map((rec) => renderKanbanCardHtml(rec, terms)).join("")}
            </div>
          </div>
        `
        : "";

    dom.resultsContainer.innerHTML = `<div class="kanban-board">${colsHtml}</div>${otherHtml}`;
  }

  function renderResults(filteredItems) {
    if (state.view === "kanban") {
      renderKanbanBoard(filteredItems);
      return;
    }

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
        const detailBtnLabel = savedEntry && savedEntry.note ? "Sửa ghi chú" : "Chi tiết";

        const bookmarkIcon = saved
          ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>'
          : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>';

        if (!isGrid) {
          const leftBadge = isLive
            ? `${renderLevelBadgeHtml(item.level)} ${statusBadge}`
            : `<span class="badge">${escapeHtml(item.subcategory ? `${item.category} › ${item.subcategory}` : item.category)}</span> ${renderLinkHealthInline(item)} ${statusBadge}`;
          const subLine = isLive
            ? `${escapeHtml(item.company)} • ${item.roleFocus ? `${escapeHtml(item.roleFocus)} · ` : ""}${escapeHtml(item.source)} • ${escapeHtml(item.location)}${item.publishedTs ? ` • ${escapeHtml(formatRelativeTime(item.publishedTs))}` : ""}`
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
                  </div>
                  <div class="card-domain">${subLine}</div>
                </div>
              </div>
              <div class="list-row-desc">${descHtml || '<span class="is-empty">Chưa có mô tả chi tiết</span>'}</div>
              <div class="list-row-actions">
                <button type="button" class="action-link" data-action="copy" data-id="${escapeHtml(item.id)}">Copy</button>
                <button type="button" class="action-link" data-action="detail" data-id="${escapeHtml(item.id)}">${detailBtnLabel}</button>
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
            <span class="card-source-meta">
              ${item.roleFocus ? `<span class="${item.roleFocus === "Fullstack" ? "role-highlight" : ""}">${escapeHtml(item.roleFocus)}</span><span aria-hidden="true">·</span>` : ""}
              <span>${escapeHtml(item.source)}</span>
            </span>
            ${statusBadge}
          `
          : `
            <span class="badge">${escapeHtml(item.subcategory ? `${item.category} › ${item.subcategory}` : item.category)}</span>
            ${renderLinkHealthInline(item)}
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

        const visibleTags = (item.tags || []).slice(0, 3);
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
                ${detailBtnLabel}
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
    if (state.view === "kanban") {
      const kanbanRecords = getAllSavedItemsForKanban();
      renderStatusStrip(kanbanRecords.length);
      renderResults(kanbanRecords);
    } else {
      const filtered = getFilteredAndSorted();
      renderStatusStrip(filtered.length);
      renderResults(filtered);
    }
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

  let noteSaveTimer = null;

  function renderModalStagePills(activeStage) {
    if (!dom.modalStagePills) return;
    dom.modalStagePills.innerHTML = DRAWER_STAGE_ORDER.map((stage) => {
      const isActive = activeStage === stage;
      return `
        <button
          type="button"
          class="stage-pill${isActive ? " is-active" : ""}"
          data-stage="${stage}"
          aria-pressed="${isActive}"
        >${escapeHtml(STATUS_LABELS[stage])}</button>
      `;
    }).join("");
  }

  function openDetailModal(itemId) {
    const found = findItemById(itemId);
    if (!found) return;
    const { kind, item } = found;

    clearTimeout(noteSaveTimer);
    state.lastFocusedEl = document.activeElement;
    state.activeModalItemId = itemId;
    const savedEntry = getSavedEntry(itemId);
    const saved = isItemSaved(itemId);
    const currentStage = savedEntry?.status || "none";

    if (dom.modalAvatar) {
      const avatarName = kind === "live" ? item.company || item.title : item.title;
      dom.modalAvatar.innerHTML = renderItemAvatar(avatarName, item.domain, false);
    }

    dom.modalCategoryBadge.textContent =
      kind === "live"
        ? `${item.source}${item.level ? ` • ${item.level}` : ""}${item.roleFocus ? ` • ${item.roleFocus}` : ""}`
        : item.subcategory
        ? `${item.category} › ${item.subcategory}`
        : item.category;

    dom.modalTitle.textContent = item.title;
    dom.modalDomain.textContent = item.url;

    if (kind === "live") {
      dom.modalMetaRow.hidden = false;
      dom.modalMetaRow.innerHTML = `
        <span><strong>Công ty:</strong> ${escapeHtml(item.company || "—")}</span>
        ${item.location ? `<span>•</span><span><strong>Địa điểm:</strong> ${escapeHtml(item.location)}</span>` : ""}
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

    dom.modalStatusSelect.value = currentStage;
    renderModalStagePills(currentStage);
    dom.modalNoteInput.value = savedEntry?.note || "";
    if (dom.modalSaveStatus) {
      dom.modalSaveStatus.textContent = "Ghi chú được lưu tự động trên trình duyệt.";
    }
    dom.modalBookmarkBtn.textContent = saved ? "Đã lưu (Bấm để bỏ)" : "Lưu mục này";
    dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    dom.modalOpenLink.href = item.url;
    dom.modalReportLink.href = buildIssueReportUrl(item);

    dom.detailModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.modalCloseBtn.focus();
  }

  function closeDetailModal() {
    if (dom.detailModal.hidden) return;
    clearTimeout(noteSaveTimer);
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
    if (
      state.lastFocusedEl &&
      typeof state.lastFocusedEl.focus === "function" &&
      document.contains(state.lastFocusedEl)
    ) {
      state.lastFocusedEl.focus();
    }
    state.lastFocusedEl = null;
  }

  function exportSaved(format) {
    const savedRecords = collectAllSavedRecords().map(({ kind, item }) => {
      const isLiveJob = kind === "live";
      return {
        kind: isLiveJob ? "Live Job" : "Resource",
        title: item.title,
        url: item.url,
        group: isLiveJob
          ? `${item.company || item.domain} (${item.level || "Saved"})`
          : `${item.category}${item.subcategory ? ` › ${item.subcategory}` : ""}`,
        tags: (item.tags || []).join("; "),
        description: item.description || "",
        entry: getSavedEntry(item.id) || {},
      };
    });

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

    downloadTextFile(content, filename, mime);
    showToast(`Đã tải xuống ${filename}`);
  }

  function downloadTextFile(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function exportSavedJson() {
    if (getSavedCountTotal() === 0) {
      showToast("Chưa có mục nào được lưu để sao lưu");
      return;
    }
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      savedMap: state.savedMap,
    };
    const filename = "remote_intern_backup.json";
    downloadTextFile(JSON.stringify(payload, null, 2), filename, "application/json;charset=utf-8");
    showToast(`Đã tải xuống ${filename}`);
  }

  async function importSavedJson(file) {
    if (!file) return;
    try {
      const rawText = await file.text();
      const parsed = JSON.parse(rawText);
      const rawMap =
        parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.savedMap && typeof parsed.savedMap === "object"
          ? parsed.savedMap
          : parsed;

      if (!rawMap || typeof rawMap !== "object" || Array.isArray(rawMap)) {
        showToast("File JSON sao lưu không hợp lệ");
        return;
      }

      let restoredCount = 0;
      for (const [itemId, entry] of Object.entries(rawMap)) {
        if (!itemId || !entry || typeof entry !== "object" || Array.isArray(entry)) continue;
        const status = Object.prototype.hasOwnProperty.call(STATUS_LABELS, entry.status)
          ? entry.status
          : "interested";
        const note = typeof entry.note === "string" ? entry.note : "";
        const saved = Boolean(entry.saved ?? (note.trim() || status !== "none"));
        if (!saved && !note.trim() && status === "none") continue;

        const updatedAt =
          typeof entry.updatedAt === "number" && Number.isFinite(entry.updatedAt)
            ? entry.updatedAt
            : Date.now();
        const existing = state.savedMap[itemId];
        if (existing && (existing.updatedAt || 0) > updatedAt) {
          continue;
        }

        const snap =
          entry.snapshot &&
          typeof entry.snapshot === "object" &&
          typeof entry.snapshot.title === "string" &&
          typeof entry.snapshot.url === "string"
            ? {
                kind: entry.snapshot.kind === "resources" ? "resources" : "live",
                title: entry.snapshot.title,
                url: entry.snapshot.url,
                company: typeof entry.snapshot.company === "string" ? entry.snapshot.company : "",
              }
            : existing?.snapshot || null;

        state.savedMap[itemId] = {
          saved,
          status,
          note,
          snapshot: snap,
          updatedAt,
        };
        restoredCount++;
      }

      if (restoredCount === 0) {
        showToast("File JSON không có mục mới hợp lệ để khôi phục");
        return;
      }

      persistSavedMap();
      renderAll();
      if (window.CloudSync && window.CloudSync.isSignedIn()) {
        window.CloudSync.syncNow(state.savedMap).catch(() => {});
      }
      showToast(`Đã khôi phục ${restoredCount} mục theo dõi`);
    } catch (_) {
      showToast("File JSON sao lưu không hợp lệ");
    }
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
    if (dom.detailModal.hidden && (!dom.authModal || dom.authModal.hidden)) {
      document.body.style.overflow = "";
    }
  }

  /* -------- Auth & Cloud Sync UI -------- */

  function setAuthMsg(el, text, isError) {
    if (!el) return;
    if (!text) {
      el.hidden = true;
      el.textContent = "";
      el.classList.remove("is-error");
      return;
    }
    el.hidden = false;
    el.textContent = text;
    el.classList.toggle("is-error", Boolean(isError));
  }

  function updateAuthButtonHeader() {
    if (!window.CloudSync || !dom.authOpenBtn) return;
    const user = window.CloudSync.getUser();
    const signedIn = Boolean(user);
    dom.authBtnDot.hidden = !signedIn;
    dom.authOpenBtn.classList.toggle("is-active", signedIn);
    if (signedIn) {
      const shortName = user.email ? user.email.split("@")[0] : "Cloud";
      dom.authBtnLabel.textContent = shortName;
    } else if (window.CloudSync.isConfigured()) {
      dom.authBtnLabel.textContent = "Đăng nhập";
    } else {
      dom.authBtnLabel.textContent = "Đồng bộ Cloud";
    }
  }

  function renderAuthModalState() {
    if (!window.CloudSync || !dom.authModal) return;
    const configured = window.CloudSync.isConfigured();
    const user = window.CloudSync.getUser();

    dom.authPanelSetup.hidden = configured;
    dom.authPanelLogin.hidden = !configured || Boolean(user);
    dom.authPanelAccount.hidden = !configured || !user;

    const githubEnabled = window.CloudSync.isGithubAuthEnabled();
    if (dom.authGithubBtn) dom.authGithubBtn.hidden = !githubEnabled;
    if (dom.authGithubDivider) dom.authGithubDivider.hidden = !githubEnabled;

    if (dom.authChangeConfigBtn) {
      dom.authChangeConfigBtn.hidden = !window.CloudSync.hasLocalOverride();
    }
    if (user) {
      dom.authUserEmail.textContent = user.email || user.user_metadata?.user_name || "Đã đăng nhập";
    }
    updateAuthButtonHeader();
  }

  async function refreshAlertPrefsForm() {
    if (!window.CloudSync || !window.CloudSync.isSignedIn()) return;
    try {
      const prefs = await window.CloudSync.loadAlertSubscription();
      dom.alertEnabledCheckbox.checked = Boolean(prefs.enabled);
      dom.alertKeywordsInput.value = prefs.keywords || "";
      dom.alertPrefsForm.querySelectorAll('input[name="alert-level"]').forEach((cb) => {
        cb.checked = prefs.levels.includes(cb.value);
      });
      dom.alertPrefsForm.querySelectorAll('input[name="alert-role"]').forEach((cb) => {
        cb.checked = prefs.roles.includes(cb.value);
      });
      setAuthMsg(dom.alertSaveMsg, "", false);
    } catch (err) {
      setAuthMsg(dom.alertSaveMsg, err?.message || "Không tải được cài đặt email.", true);
    }
  }

  function openAuthModal() {
    if (!dom.authModal) return;
    state.lastAuthFocusedEl = document.activeElement;
    setAuthMsg(dom.authSetupMsg, "", false);
    setAuthMsg(dom.authLoginMsg, "", false);
    setAuthMsg(dom.alertSaveMsg, "", false);
    renderAuthModalState();
    dom.authModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.authModalCloseBtn.focus();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      refreshAlertPrefsForm();
    }
  }

  function closeAuthModal() {
    if (!dom.authModal || dom.authModal.hidden) return;
    dom.authModal.hidden = true;
    if (dom.detailModal.hidden) {
      document.body.style.overflow = "";
    }
    if (
      state.lastAuthFocusedEl &&
      typeof state.lastAuthFocusedEl.focus === "function" &&
      document.contains(state.lastAuthFocusedEl)
    ) {
      state.lastAuthFocusedEl.focus();
    }
    state.lastAuthFocusedEl = null;
  }

  function resetCurrentTabFilters() {
    exitKanbanIfNeeded();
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
    exitKanbanIfNeeded();
    state.tab = nextTab;
    state.tags = [];
    state.savedStatusFilter = "all";
    state.limit = PAGE_SIZE;
    if (nextTab === "live" && state.sort === "relevance" && !state.query.trim()) {
      state.sort = "newest";
    } else if (nextTab === "resources" && state.sort === "newest") {
      state.sort = "relevance";
    }
    if (window.CloudSync) {
      window.CloudSync.trackEvent("tab_switch", { tab: nextTab });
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
        if (isAlready) {
          state.livePreset = "all";
          exitKanbanIfNeeded();
        } else {
          state.livePreset = "saved";
        }
      } else {
        const isAlready = state.resPreset === "saved" && !state.resCategory;
        state.resCategory = null;
        state.resSubcategory = null;
        if (isAlready) {
          state.resPreset = "all";
          exitKanbanIfNeeded();
        } else {
          state.resPreset = "saved";
        }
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
        const nextPreset = liveBtn.dataset.livePreset;
        if (nextPreset !== "saved") exitKanbanIfNeeded();
        state.livePreset = nextPreset;
        state.liveSource = null;
        state.liveRole = null;
        state.limit = PAGE_SIZE;
        closeMobileSidebar();
        renderAll();
        return;
      }
      const resBtn = e.target.closest("[data-res-preset]");
      if (resBtn) {
        const nextPreset = resBtn.dataset.resPreset;
        if (nextPreset !== "saved") exitKanbanIfNeeded();
        state.resPreset = nextPreset;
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
        exitKanbanIfNeeded();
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
        exitKanbanIfNeeded();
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
      exitKanbanIfNeeded();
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

    dom.viewKanbanBtn.addEventListener("click", () => {
      if (state.tab === "live") {
        state.livePreset = "saved";
        state.liveSource = null;
        state.liveRole = null;
      } else {
        state.resPreset = "saved";
        state.resCategory = null;
        state.resSubcategory = null;
      }
      state.savedStatusFilter = "all";
      applyView("kanban", false);
      if (window.CloudSync) {
        window.CloudSync.trackEvent("kanban_open", { savedCount: getSavedCountTotal() });
      }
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
      else if (type === "livePreset") {
        state.livePreset = "all";
        exitKanbanIfNeeded();
      } else if (type === "resCategory") {
        state.resCategory = null;
        state.resSubcategory = null;
      } else if (type === "resPreset") {
        state.resPreset = "all";
        exitKanbanIfNeeded();
      } else if (type === "tag") state.tags = state.tags.filter((t) => t !== val);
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
      exitKanbanIfNeeded();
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
      exitKanbanIfNeeded();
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
      exitKanbanIfNeeded();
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
      exitKanbanIfNeeded();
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
    dom.exportJsonBtn.addEventListener("click", exportSavedJson);
    dom.importJsonBtn.addEventListener("click", () => {
      dom.importJsonInput.click();
    });
    dom.importJsonInput.addEventListener("change", async () => {
      const file = dom.importJsonInput.files && dom.importJsonInput.files[0];
      await importSavedJson(file);
      dom.importJsonInput.value = "";
    });

    dom.resultsContainer.addEventListener("click", (e) => {
      const suggestBtn = e.target.closest("[data-kanban-suggest]");
      if (suggestBtn) {
        const kind = suggestBtn.dataset.kanbanSuggest;
        if (kind === "intern") {
          exitKanbanIfNeeded();
          state.tab = "live";
          state.livePreset = "intern";
          state.liveSource = null;
          state.liveRole = null;
          state.tags = [];
          state.sort = "newest";
        } else if (kind === "student") {
          exitKanbanIfNeeded();
          state.tab = "resources";
          state.resPreset = "student_fullstack";
          state.resCategory = null;
          state.resSubcategory = null;
          state.tags = [];
          state.sort = "relevance";
        } else if (kind === "clear") {
          state.query = "";
          state.tags = [];
          dom.searchInput.value = "";
        }
        state.limit = PAGE_SIZE;
        renderAll();
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === "kanban-stage") return;
      const itemId = actionEl.dataset.id;
      const found = findItemById(itemId);
      if (!found) return;

      if (action === "bookmark") toggleBookmark(itemId);
      else if (action === "copy") copyUrl(found.item.url);
      else if (action === "detail") openDetailModal(itemId);
    });

    dom.resultsContainer.addEventListener("change", (e) => {
      const stageSelect = e.target.closest('[data-action="kanban-stage"]');
      if (!stageSelect) return;
      const itemId = stageSelect.dataset.id;
      if (itemId) {
        updateItemStage(itemId, stageSelect.value);
      }
    });

    dom.resultsContainer.addEventListener("dragstart", (e) => {
      const card = e.target.closest(".kanban-card[data-kanban-id]");
      if (!card) return;
      const itemId = card.dataset.kanbanId;
      state.draggedItemId = itemId;
      card.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.setData("text/plain", itemId);
        e.dataTransfer.effectAllowed = "move";
      }
    });

    dom.resultsContainer.addEventListener("dragend", () => {
      state.draggedItemId = null;
      dom.resultsContainer.querySelectorAll(".kanban-card.is-dragging").forEach((el) => {
        el.classList.remove("is-dragging");
      });
      dom.resultsContainer.querySelectorAll(".kanban-col.is-drag-over").forEach((el) => {
        el.classList.remove("is-drag-over");
      });
    });

    dom.resultsContainer.addEventListener("dragover", (e) => {
      const col = e.target.closest(".kanban-col[data-kanban-stage]");
      if (!col) return;
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "move";
      }
      col.classList.add("is-drag-over");
    });

    dom.resultsContainer.addEventListener("dragleave", (e) => {
      const col = e.target.closest(".kanban-col[data-kanban-stage]");
      if (!col) return;
      if (!e.relatedTarget || !col.contains(e.relatedTarget)) {
        col.classList.remove("is-drag-over");
      }
    });

    dom.resultsContainer.addEventListener("drop", (e) => {
      const col = e.target.closest(".kanban-col[data-kanban-stage]");
      if (!col) return;
      e.preventDefault();
      col.classList.remove("is-drag-over");
      const stage = col.dataset.kanbanStage;
      const itemId =
        state.draggedItemId || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : "");
      state.draggedItemId = null;
      if (itemId && stage) {
        updateItemStage(itemId, stage);
      }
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

    dom.authOpenBtn.addEventListener("click", openAuthModal);
    dom.authModalCloseBtn.addEventListener("click", closeAuthModal);
    dom.authModalBackdrop.addEventListener("click", closeAuthModal);

    dom.supabaseQuickForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!window.CloudSync) return;
      dom.supabaseConnectBtn.disabled = true;
      setAuthMsg(dom.authSetupMsg, "Đang kết nối Supabase...", false);
      try {
        await window.CloudSync.saveLocalConfig(dom.supabaseUrlInput.value, dom.supabaseKeyInput.value);
        setAuthMsg(dom.authSetupMsg, "", false);
        renderAuthModalState();
        showToast("Đã kết nối Supabase thành công");
      } catch (err) {
        setAuthMsg(dom.authSetupMsg, err?.message || "Kết nối Supabase thất bại.", true);
      } finally {
        dom.supabaseConnectBtn.disabled = false;
      }
    });

    dom.authChangeConfigBtn.addEventListener("click", () => {
      if (!window.CloudSync) return;
      window.CloudSync.clearLocalConfig();
      renderAuthModalState();
    });

    dom.authGithubBtn.addEventListener("click", async () => {
      if (!window.CloudSync) return;
      setAuthMsg(dom.authLoginMsg, "", false);
      try {
        await window.CloudSync.signInWithGithub();
      } catch (err) {
        setAuthMsg(dom.authLoginMsg, err?.message || "Không thể đăng nhập bằng GitHub.", true);
      }
    });

    dom.authMagicForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!window.CloudSync) return;
      dom.authMagicSubmitBtn.disabled = true;
      setAuthMsg(dom.authLoginMsg, "Đang gửi Magic Link...", false);
      try {
        await window.CloudSync.signInWithMagicLink(dom.authEmailInput.value);
        setAuthMsg(dom.authLoginMsg, "Đã gửi liên kết đăng nhập. Hãy kiểm tra hộp thư email của bạn.", false);
      } catch (err) {
        setAuthMsg(dom.authLoginMsg, err?.message || "Không gửi được liên kết đăng nhập.", true);
      } finally {
        dom.authMagicSubmitBtn.disabled = false;
      }
    });

    dom.authSyncNowBtn.addEventListener("click", async () => {
      if (!window.CloudSync || !window.CloudSync.isSignedIn()) return;
      try {
        await window.CloudSync.syncNow(state.savedMap);
        showToast("Đã đồng bộ Kanban & ghi chú với Cloud");
      } catch (err) {
        showToast(err?.message || "Đồng bộ Cloud thất bại");
      }
    });

    dom.authLogoutBtn.addEventListener("click", async () => {
      if (!window.CloudSync) return;
      try {
        await window.CloudSync.signOut();
        renderAuthModalState();
        showToast("Đã đăng xuất");
      } catch (err) {
        showToast(err?.message || "Lỗi khi đăng xuất");
      }
    });

    dom.alertPrefsForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!window.CloudSync) return;
      const levels = Array.from(dom.alertPrefsForm.querySelectorAll('input[name="alert-level"]:checked')).map(
        (el) => el.value
      );
      const roles = Array.from(dom.alertPrefsForm.querySelectorAll('input[name="alert-role"]:checked')).map(
        (el) => el.value
      );
      dom.alertSaveBtn.disabled = true;
      setAuthMsg(dom.alertSaveMsg, "Đang lưu cài đặt...", false);
      try {
        await window.CloudSync.saveAlertSubscription({
          enabled: dom.alertEnabledCheckbox.checked,
          levels,
          roles,
          keywords: dom.alertKeywordsInput.value,
        });
        setAuthMsg(dom.alertSaveMsg, "Đã lưu cài đặt thông báo email lúc 07:00 sáng.", false);
        showToast("Đã lưu cài đặt thông báo email");
      } catch (err) {
        setAuthMsg(dom.alertSaveMsg, err?.message || "Lưu cài đặt thất bại.", true);
      } finally {
        dom.alertSaveBtn.disabled = false;
      }
    });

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

    dom.modalStagePills.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-stage]");
      if (!pill || !state.activeModalItemId) return;
      const nextStage = pill.dataset.stage;
      dom.modalStatusSelect.value = nextStage;
      renderModalStagePills(nextStage);
      updateItemMeta(state.activeModalItemId, nextStage, dom.modalNoteInput.value);
      const saved = isItemSaved(state.activeModalItemId);
      dom.modalBookmarkBtn.textContent = saved ? "Đã lưu (Bấm để bỏ)" : "Lưu mục này";
      dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    });

    dom.modalStatusSelect.addEventListener("change", () => {
      if (!state.activeModalItemId) return;
      const nextStage = dom.modalStatusSelect.value;
      renderModalStagePills(nextStage);
      updateItemMeta(
        state.activeModalItemId,
        nextStage,
        dom.modalNoteInput.value
      );
      const saved = isItemSaved(state.activeModalItemId);
      dom.modalBookmarkBtn.textContent = saved ? "Đã lưu (Bấm để bỏ)" : "Lưu mục này";
      dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    });

    dom.modalNoteInput.addEventListener("input", () => {
      if (!state.activeModalItemId) return;
      if (dom.modalSaveStatus) {
        dom.modalSaveStatus.textContent = "Đang lưu...";
      }
      clearTimeout(noteSaveTimer);
      noteSaveTimer = setTimeout(() => {
        if (!state.activeModalItemId) return;
        updateItemMeta(
          state.activeModalItemId,
          dom.modalStatusSelect.value,
          dom.modalNoteInput.value,
          true
        );
        const saved = isItemSaved(state.activeModalItemId);
        dom.modalBookmarkBtn.textContent = saved ? "Đã lưu (Bấm để bỏ)" : "Lưu mục này";
        dom.modalBookmarkBtn.classList.toggle("is-active", saved);
        if (dom.modalSaveStatus) {
          dom.modalSaveStatus.textContent = "Đã lưu ghi chú";
        }
      }, 250);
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
        if (dom.authModal && !dom.authModal.hidden) {
          closeAuthModal();
          return;
        }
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
    updateAuthButtonHeader();

    if (window.CloudSync) {
      let sentInSession = false;
      try {
        sentInSession = sessionStorage.getItem("arj_pv_sent_v1") === "1";
        if (!sentInSession) sessionStorage.setItem("arj_pv_sent_v1", "1");
      } catch (_) {}
      if (!sentInSession) {
        let refHost = "";
        try {
          if (document.referrer) refHost = new URL(document.referrer).hostname;
        } catch (_) {}
        window.CloudSync.trackEvent("pageview", { tab: state.tab, ref: refHost });
      }

      window.CloudSync.init({
        onAuthChange: (user) => {
          renderAuthModalState();
          if (user) {
            window.CloudSync.syncNow(state.savedMap).catch(() => {});
            if (dom.authModal && !dom.authModal.hidden) {
              refreshAlertPrefsForm();
            }
          }
        },
        onRemoteDataMerged: (mergedMap) => {
          state.savedMap = mergedMap || {};
          persistSavedMap();
          renderAll();
        },
        onSyncStateChange: ({ message }) => {
          if (dom.authSyncStatus && message) {
            dom.authSyncStatus.textContent = message;
          }
        },
      });
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
