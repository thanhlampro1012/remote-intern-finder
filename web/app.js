(function () {
  "use strict";

  const PAGE_SIZE = 60;
  const STORAGE_SAVED_KEY = "arj_saved_v1";
  const STORAGE_THEME_KEY = "arj_theme_v1";
  const STORAGE_VIEW_KEY = "arj_view_v1";
  const STORAGE_LAST_UID_KEY = "arj_last_uid_v1";
  const STORAGE_VISITED_KEY = "arj_visited_v1";
  const STORAGE_HIDDEN_KEY = "arj_hidden_v1";
  const DEFAULT_REPO_URL = "https://github.com/thanhlampro1012/remote-intern-finder";

  const GENERIC_PLATFORM_DOMAINS = new Set([
    "greenhouse.io",
    "boards.greenhouse.io",
    "job-boards.greenhouse.io",
    "lever.co",
    "jobs.lever.co",
    "ashbyhq.com",
    "jobs.ashbyhq.com",
    "myworkdayjobs.com",
    "smartrecruiters.com",
    "jobs.smartrecruiters.com",
    "workable.com",
    "apply.workable.com",
    "icims.com",
    "jobvite.com",
    "bamboohr.com",
    "rippling.com",
    "ats.rippling.com",
    "remoteok.com",
    "jobicy.com",
    "weworkremotely.com",
    "remotive.com",
    "arbeitnow.com",
    "himalayas.app",
    "simplify.jobs",
    "linkedin.com",
    "indeed.com",
    "wellfound.com",
  ]);

  const LIVE_PRESETS = [
    { id: "all", label: "Tất cả tin đang mở" },
    { id: "vietnam", label: "Tuyển tại Việt Nam" },
    { id: "intern", label: "Intern / Thực tập" },
    { id: "junior", label: "Junior / New Grad" },
    { id: "fullstack", label: "Fullstack Dev" },
    { id: "worldwide_apac", label: "VN / APAC & Worldwide" },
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

  const INTERVIEW_CHECKLIST_ITEMS = [
    { id: "jd", label: "Đọc kỹ JD & đối chiếu yêu cầu cốt lõi" },
    { id: "cv", label: "Cập nhật CV nổi bật dự án / tech stack phù hợp" },
    { id: "company", label: "Tìm hiểu sản phẩm, blog kỹ thuật & văn hóa công ty" },
    { id: "questions", label: "Chuẩn bị 3 câu hỏi hay cho HR / Interviewer" },
    { id: "thankyou", label: "Gửi email cảm ơn sau khi nộp / phỏng vấn" },
  ];
  const VALID_CHECKLIST_IDS = new Set(INTERVIEW_CHECKLIST_ITEMS.map((x) => x.id));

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
    vnFriendly: false,
    hideUsAuth: false,
    onlyWithSalary: false,
    onlyNewSinceVisit: false,
    newCutoffTs: 0,
    savedSearches: [],
    maxAgeDays: 0,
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
    visitedSet: new Set(),
    hiddenSet: new Set(),
    activeModalItemId: null,
    activeModalStage: "none",
    lastFocusedEl: null,
    lastAuthFocusedEl: null,
    lastCustomFocusedEl: null,
    lastInsightsFocusedEl: null,
    lastShortcutsFocusedEl: null,
    draggedItemId: null,
    resourcesLoading: false,
    pendingOpenAlerts: false,
    reminderDismissed: false,
    emailTemplateLang: "vi",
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
    dom.insightsOpenBtn = document.getElementById("insights-open-btn");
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
    dom.wrapVnFriendly = document.getElementById("wrap-vn-friendly");
    dom.filterVnFriendly = document.getElementById("filter-vn-friendly");
    dom.wrapHideUsAuth = document.getElementById("wrap-hide-us-auth");
    dom.filterHideUsAuth = document.getElementById("filter-hide-us-auth");
    dom.wrapHasSalary = document.getElementById("wrap-has-salary");
    dom.filterHasSalary = document.getElementById("filter-has-salary");
    dom.wrapOnlyNew = document.getElementById("wrap-only-new");
    dom.filterOnlyNew = document.getElementById("filter-only-new");
    dom.newJobsCountBadge = document.getElementById("new-jobs-count-badge");
    dom.wrapAgeFilter = document.getElementById("wrap-age-filter");
    dom.filterAgeSelect = document.getElementById("filter-age-select");
    dom.wrapHideDead = document.getElementById("wrap-hide-dead");
    dom.hideDeadLinks = document.getElementById("hide-dead-links");
    dom.wrapOnlyDesc = document.getElementById("wrap-only-desc");
    dom.onlyWithDesc = document.getElementById("only-with-desc");
    dom.sortSelect = document.getElementById("sort-select");
    dom.viewGridBtn = document.getElementById("view-grid-btn");
    dom.viewListBtn = document.getElementById("view-list-btn");
    dom.viewKanbanBtn = document.getElementById("view-kanban-btn");
    dom.saveSearchBtn = document.getElementById("save-search-btn");
    dom.shareFilterBtn = document.getElementById("share-filter-btn");
    dom.savedSearchesBar = document.getElementById("saved-searches-bar");
    dom.savedSearchesList = document.getElementById("saved-searches-list");

    dom.savedToolbar = document.getElementById("saved-toolbar");
    dom.statusFilterPills = document.getElementById("status-filter-pills");
    dom.savedKanbanHint = document.getElementById("saved-kanban-hint");
    dom.addCustomJobBtn = document.getElementById("add-custom-job-btn");
    dom.exportMenuBtn = document.getElementById("export-menu-btn");
    dom.exportMenuPanel = document.getElementById("export-menu-panel");
    dom.exportMdBtn = document.getElementById("export-md-btn");
    dom.exportCsvBtn = document.getElementById("export-csv-btn");
    dom.exportJsonBtn = document.getElementById("export-json-btn");
    dom.importJsonBtn = document.getElementById("import-json-btn");
    dom.importJsonInput = document.getElementById("import-json-input");

    dom.heroStats = document.getElementById("hero-stats");
    dom.reminderBanner = document.getElementById("reminder-banner");
    dom.reminderBannerList = document.getElementById("reminder-banner-list");
    dom.reminderDismissBtn = document.getElementById("reminder-dismiss-btn");
    dom.tagBar = document.getElementById("tag-bar");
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
    dom.emptyQuickSuggestions = document.getElementById("empty-quick-suggestions");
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
    dom.modalTrustBanner = document.getElementById("modal-trust-banner");
    dom.modalStagePills = document.getElementById("modal-stage-pills");
    dom.modalAppliedDate = document.getElementById("modal-applied-date");
    dom.modalDeadlineDate = document.getElementById("modal-deadline-date");
    dom.modalInterviewDate = document.getElementById("modal-interview-date");
    dom.modalIcsRow = document.getElementById("modal-ics-row");
    dom.modalExportIcsBtn = document.getElementById("modal-export-ics-btn");
    dom.modalNoteInput = document.getElementById("modal-note-input");
    dom.modalSaveStatus = document.getElementById("modal-save-status");
    dom.modalChecklistPanel = document.getElementById("modal-checklist-panel");
    dom.modalChecklistProgress = document.getElementById("modal-checklist-progress");
    dom.modalChecklistBar = document.getElementById("modal-checklist-bar");
    dom.modalChecklistItems = document.getElementById("modal-checklist-items");
    dom.modalEmailPanel = document.getElementById("modal-email-panel");
    dom.modalEmailLangVi = document.getElementById("modal-email-lang-vi");
    dom.modalEmailLangEn = document.getElementById("modal-email-lang-en");
    dom.modalEmailCopyBtn = document.getElementById("modal-email-copy-btn");
    dom.modalEmailPreview = document.getElementById("modal-email-preview");
    dom.modalBookmarkBtn = document.getElementById("modal-bookmark-btn");
    dom.modalHideBtn = document.getElementById("modal-hide-btn");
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

    dom.customJobModal = document.getElementById("custom-job-modal");
    dom.customJobBackdrop = document.getElementById("custom-job-backdrop");
    dom.customJobCloseBtn = document.getElementById("custom-job-close-btn");
    dom.customJobForm = document.getElementById("custom-job-form");
    dom.customJobTitle = document.getElementById("custom-job-title");
    dom.customJobCompany = document.getElementById("custom-job-company");
    dom.customJobStage = document.getElementById("custom-job-stage");
    dom.customJobUrl = document.getElementById("custom-job-url");
    dom.customJobAppliedDate = document.getElementById("custom-job-applied-date");
    dom.customJobDeadlineDate = document.getElementById("custom-job-deadline-date");
    dom.customJobInterviewDate = document.getElementById("custom-job-interview-date");
    dom.customJobNote = document.getElementById("custom-job-note");
    dom.customJobCancelBtn = document.getElementById("custom-job-cancel-btn");

    dom.insightsModal = document.getElementById("insights-modal");
    dom.insightsBackdrop = document.getElementById("insights-backdrop");
    dom.insightsCloseBtn = document.getElementById("insights-close-btn");
    dom.insightsSubtitle = document.getElementById("insights-subtitle");
    dom.insightsBody = document.getElementById("insights-body");

    dom.footerSourcePills = document.getElementById("footer-source-pills");
    dom.footerMetaText = document.getElementById("footer-meta-text");
    dom.pwaInstallBtn = document.getElementById("pwa-install-btn");
    dom.shortcutsOpenBtn = document.getElementById("shortcuts-open-btn");
    dom.shortcutsModal = document.getElementById("shortcuts-modal");
    dom.shortcutsBackdrop = document.getElementById("shortcuts-backdrop");
    dom.shortcutsCloseBtn = document.getElementById("shortcuts-close-btn");
    dom.backToTopBtn = document.getElementById("back-to-top-btn");

    dom.toast = document.getElementById("toast");
    dom.toastText = document.getElementById("toast-text");
    dom.toastUndoBtn = document.getElementById("toast-undo-btn");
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

    try {
      const rawVisited = localStorage.getItem(STORAGE_VISITED_KEY);
      if (rawVisited) {
        const arr = JSON.parse(rawVisited);
        if (Array.isArray(arr)) state.visitedSet = new Set(arr.filter((x) => typeof x === "string"));
      }
    } catch (_) {}

    try {
      const rawHidden = localStorage.getItem(STORAGE_HIDDEN_KEY);
      if (rawHidden) {
        const arr = JSON.parse(rawHidden);
        if (Array.isArray(arr)) state.hiddenSet = new Set(arr.filter((x) => typeof x === "string"));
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

  function markItemVisited(itemId) {
    if (!itemId || state.visitedSet.has(itemId)) return;
    state.visitedSet.add(itemId);
    const trimmed = Array.from(state.visitedSet).slice(-500);
    state.visitedSet = new Set(trimmed);
    try {
      localStorage.setItem(STORAGE_VISITED_KEY, JSON.stringify(trimmed));
    } catch (_) {}
    const cardEl = dom.resultsContainer?.querySelector(`[data-id="${CSS.escape(itemId)}"]`);
    if (cardEl) cardEl.classList.add("is-visited");
  }

  function toggleHideItem(itemId) {
    if (!itemId) return;
    if (state.hiddenSet.has(itemId)) {
      state.hiddenSet.delete(itemId);
      try {
        localStorage.setItem(STORAGE_HIDDEN_KEY, JSON.stringify(Array.from(state.hiddenSet)));
      } catch (_) {}
      showToast("Đã bỏ ẩn tin này");
      renderAll();
      return;
    }

    state.hiddenSet.add(itemId);
    try {
      localStorage.setItem(STORAGE_HIDDEN_KEY, JSON.stringify(Array.from(state.hiddenSet)));
    } catch (_) {}
    renderAll();
    showToast("Đã ẩn tin không phù hợp", () => {
      state.hiddenSet.delete(itemId);
      try {
        localStorage.setItem(STORAGE_HIDDEN_KEY, JSON.stringify(Array.from(state.hiddenSet)));
      } catch (_) {}
      renderAll();
    });
  }

  function clearHiddenItems() {
    state.hiddenSet.clear();
    try {
      localStorage.removeItem(STORAGE_HIDDEN_KEY);
    } catch (_) {}
    showToast("Đã khôi phục tất cả tin đã ẩn");
    renderAll();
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

  function sanitizeHttpUrl(rawUrl) {
    const str = String(rawUrl || "").trim();
    if (!str) return "";
    try {
      const parsed = new URL(str);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
    } catch (_) {}
    return "";
  }

  function normalizeUrlKey(rawUrl) {
    const safe = sanitizeHttpUrl(rawUrl);
    if (!safe) return "";
    try {
      const parsed = new URL(safe);
      const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
      const path = parsed.pathname.replace(/\/+$/, "") || "/";
      return `${parsed.protocol}//${host}${path}`;
    } catch (_) {
      return "";
    }
  }

  function sanitizeDateInput(val) {
    const str = String(val || "").trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(str) ? str : "";
  }

  function todayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function isTombstone(entry) {
    return Boolean(entry && (entry.deleted === true || entry.snapshot?.deleted === true));
  }

  function getSavedEntry(itemId) {
    const entry = state.savedMap[itemId];
    if (!entry || isTombstone(entry)) return null;
    return entry;
  }

  function isItemSaved(itemId) {
    const entry = state.savedMap[itemId];
    if (!entry || isTombstone(entry)) return false;
    return Boolean(
      entry.saved ||
        (entry.note && entry.note.trim()) ||
        (entry.status && entry.status !== "none") ||
        entry.snapshot?.kind === "custom"
    );
  }

  function extractDomainSafe(url) {
    const safe = sanitizeHttpUrl(url);
    if (!safe) return "";
    try {
      return new URL(safe).hostname.replace(/^www\./, "");
    } catch (_) {
      return "";
    }
  }

  function sanitizeChecklist(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    for (const id of rawList) {
      if (typeof id === "string" && VALID_CHECKLIST_IDS.has(id) && !seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
    return out;
  }

  function buildSnapshot(found, existingSnap, extraDates) {
    const base = existingSnap && !existingSnap.deleted ? existingSnap : {};
    const dates = extraDates || {};
    const appliedAt =
      dates.appliedAt !== undefined ? sanitizeDateInput(dates.appliedAt) : sanitizeDateInput(base.appliedAt);
    const deadline =
      dates.deadline !== undefined ? sanitizeDateInput(dates.deadline) : sanitizeDateInput(base.deadline);
    const interviewDate =
      dates.interviewDate !== undefined
        ? sanitizeDateInput(dates.interviewDate)
        : sanitizeDateInput(base.interviewDate);
    const checklist =
      dates.checklist !== undefined ? sanitizeChecklist(dates.checklist) : sanitizeChecklist(base.checklist);

    if (found) {
      return {
        kind: found.kind,
        title: found.item.title || base.title || "",
        url: sanitizeHttpUrl(found.item.url || base.url || ""),
        company:
          found.kind === "resources"
            ? found.item.category || base.company || ""
            : found.item.company || base.company || "",
        appliedAt,
        deadline,
        interviewDate,
        checklist,
      };
    }
    if (base.title) {
      return {
        kind: base.kind === "resources" ? "resources" : base.kind === "custom" ? "custom" : "live",
        title: base.title,
        url: sanitizeHttpUrl(base.url || ""),
        company: base.company || "",
        appliedAt,
        deadline,
        interviewDate,
        checklist,
      };
    }
    return null;
  }

  function migrateLegacySavedIds() {
    const urlToId = new Map();
    if (state.liveData && Array.isArray(state.liveData.jobs)) {
      for (const j of state.liveData.jobs) {
        const key = normalizeUrlKey(j.url);
        if (key) urlToId.set(key, j.id);
      }
    }
    if (state.resourcesData && Array.isArray(state.resourcesData.items)) {
      for (const r of state.resourcesData.items) {
        const key = normalizeUrlKey(r.url);
        if (key && !urlToId.has(key)) urlToId.set(key, r.id);
      }
    }

    const legacySequentialRe = /^(?:live|[a-z0-9-]+)-\d{4}$/;
    let changed = false;
    for (const oldId of Object.keys(state.savedMap)) {
      if (!legacySequentialRe.test(oldId)) continue;
      const entry = state.savedMap[oldId];
      if (!entry || isTombstone(entry)) continue;
      const snapUrlKey = normalizeUrlKey(entry.snapshot?.url || "");
      if (!snapUrlKey) continue;
      const mappedId = urlToId.get(snapUrlKey);
      if (mappedId && mappedId !== oldId) {
        const existingTarget = state.savedMap[mappedId];
        if (!existingTarget || (entry.updatedAt || 0) >= (existingTarget.updatedAt || 0)) {
          state.savedMap[mappedId] = entry;
        }
        delete state.savedMap[oldId];
        changed = true;
      }
    }
    if (changed) {
      persistSavedMap();
    }
  }

  function findItemById(itemId) {
    if (state.liveData && Array.isArray(state.liveData.jobs)) {
      const found = state.liveData.jobs.find((j) => j.id === itemId);
      if (found) return { kind: "live", item: found };
    }
    if (state.resourcesData && Array.isArray(state.resourcesData.items)) {
      const found = state.resourcesData.items.find((r) => r.id === itemId);
      if (found) return { kind: "resources", item: found };
    }
    const entry = getSavedEntry(itemId);
    const snap = entry?.snapshot;
    if (snap && snap.title) {
      const kind = snap.kind === "resources" ? "resources" : snap.kind === "custom" ? "custom" : "live";
      const safeUrl = sanitizeHttpUrl(snap.url || "");
      return {
        kind,
        item: {
          id: itemId,
          title: snap.title,
          url: safeUrl,
          company: kind === "resources" ? "" : snap.company || "",
          category: kind === "resources" ? snap.company || "Đã lưu" : kind === "custom" ? "Tự nhập" : "",
          domain: extractDomainSafe(safeUrl),
          description:
            kind === "custom"
              ? "Cơ hội do bạn tự thêm vào bảng Kanban cá nhân."
              : "Tin tuyển dụng này đã đóng hoặc không còn trong danh sách hôm nay (hiển thị từ bản chụp đã lưu).",
          tags: [],
          level: kind === "custom" ? "Tự nhập" : "Saved",
          roleFocus: "",
          source: kind === "custom" ? "Tự nhập" : "Đã lưu",
          location: "",
          order: 999999,
          isSnapshot: kind !== "custom",
          isCustom: kind === "custom",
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
      if (terms.length > 0 && scoreItem(item, terms, kind !== "resources") === 0) {
        return false;
      }
      return true;
    });
  }

  function removeSavedItem(itemId, skipConfirm) {
    const current = getSavedEntry(itemId);
    if (!current) return false;
    const hasImportantProgress = Boolean(
      current.snapshot?.kind === "custom" ||
        (current.note && current.note.trim()) ||
        ["applied", "interview", "offer"].includes(current.status)
    );
    if (!skipConfirm && hasImportantProgress) {
      const ok = window.confirm(
        "Mục này đang có ghi chú hoặc tiến độ ứng tuyển. Bạn chắc chắn muốn xóa khỏi danh sách theo dõi?"
      );
      if (!ok) return false;
    }

    const previousBackup = JSON.parse(JSON.stringify(current));
    const nowTs = Date.now();
    state.savedMap[itemId] = {
      deleted: true,
      saved: false,
      status: "none",
      note: "",
      snapshot: { deleted: true },
      updatedAt: nowTs,
    };
    persistSavedMap();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      window.CloudSync.markDeleted(itemId, nowTs);
    }
    renderAll();
    showToast("Đã bỏ khỏi danh sách theo dõi", () => {
      state.savedMap[itemId] = { ...previousBackup, updatedAt: Date.now() };
      persistSavedMap();
      if (window.CloudSync && window.CloudSync.isSignedIn()) {
        window.CloudSync.upsertItem(itemId, state.savedMap[itemId]);
      }
      renderAll();
    });
    return true;
  }

  function toggleBookmark(itemId) {
    if (isItemSaved(itemId)) {
      removeSavedItem(itemId, false);
      return;
    }
    const found = findItemById(itemId);
    const nowTs = Date.now();
    state.savedMap[itemId] = {
      saved: true,
      status: "interested",
      note: "",
      snapshot: buildSnapshot(found, null, {}),
      updatedAt: nowTs,
    };
    showToast("Đã lưu vào danh sách theo dõi");
    if (window.CloudSync) {
      window.CloudSync.trackEvent("bookmark", { kind: found?.kind || "unknown" });
    }
    persistSavedMap();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      window.CloudSync.upsertItem(itemId, state.savedMap[itemId]);
    }
    renderAll();
  }

  function updateItemMeta(itemId, status, note, skipRender, extraDates) {
    const cleanNote = String(note || "").trim();
    const existing = getSavedEntry(itemId);
    const found = findItemById(itemId);
    const dates = extraDates || {};
    const hasDates = Boolean(
      sanitizeDateInput(dates.appliedAt ?? existing?.snapshot?.appliedAt) ||
        sanitizeDateInput(dates.deadline ?? existing?.snapshot?.deadline) ||
        sanitizeDateInput(dates.interviewDate ?? existing?.snapshot?.interviewDate)
    );
    const hasChecklist =
      sanitizeChecklist(dates.checklist !== undefined ? dates.checklist : existing?.snapshot?.checklist).length > 0;
    const isCustom = existing?.snapshot?.kind === "custom";
    const shouldKeep = Boolean(existing?.saved || cleanNote || status !== "none" || hasDates || hasChecklist || isCustom);

    if (!shouldKeep) {
      if (state.savedMap[itemId] && !isTombstone(state.savedMap[itemId])) {
        const nowTs = Date.now();
        state.savedMap[itemId] = {
          deleted: true,
          saved: false,
          status: "none",
          note: "",
          snapshot: { deleted: true },
          updatedAt: nowTs,
        };
        persistSavedMap();
        if (window.CloudSync && window.CloudSync.isSignedIn()) {
          window.CloudSync.markDeleted(itemId, nowTs);
        }
      }
    } else {
      const nextDates = { ...dates };
      if (status === "applied" && !sanitizeDateInput(nextDates.appliedAt ?? existing?.snapshot?.appliedAt)) {
        nextDates.appliedAt = todayIsoDate();
      }
      state.savedMap[itemId] = {
        saved: existing?.saved ?? true,
        status,
        note: cleanNote,
        snapshot: buildSnapshot(found, existing?.snapshot, nextDates),
        updatedAt: Date.now(),
      };
      persistSavedMap();
      if (window.CloudSync && window.CloudSync.isSignedIn()) {
        window.CloudSync.upsertItem(itemId, state.savedMap[itemId]);
      }
    }

    if (!skipRender) {
      renderAll();
    } else {
      dom.savedCountBadge.textContent = String(getSavedCountTotal());
    }
  }

  function updateItemStage(itemId, stage) {
    const existing = getSavedEntry(itemId);
    const found = findItemById(itemId);
    const extraDates = {};
    if (stage === "applied" && !sanitizeDateInput(existing?.snapshot?.appliedAt)) {
      extraDates.appliedAt = todayIsoDate();
    }
    state.savedMap[itemId] = {
      saved: true,
      status: stage,
      note: existing?.note || "",
      snapshot: buildSnapshot(found, existing?.snapshot, extraDates),
      updatedAt: Date.now(),
    };
    persistSavedMap();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      window.CloudSync.upsertItem(itemId, state.savedMap[itemId]);
    }
    showToast(`Đã chuyển sang "${STATUS_LABELS[stage] || stage}"`);
    renderAll();
  }

  function addCustomJob(payload) {
    const title = String(payload.title || "").trim();
    const company = String(payload.company || "").trim();
    if (!title || !company) return null;

    const stage = Object.prototype.hasOwnProperty.call(STATUS_LABELS, payload.stage)
      ? payload.stage
      : "applied";
    const safeUrl = sanitizeHttpUrl(payload.url || "");
    const appliedAt =
      sanitizeDateInput(payload.appliedAt) || (stage === "applied" ? todayIsoDate() : "");
    const deadline = sanitizeDateInput(payload.deadline);
    const interviewDate = sanitizeDateInput(payload.interviewDate);
    const note = String(payload.note || "").trim();

    const itemId = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    state.savedMap[itemId] = {
      saved: true,
      status: stage,
      note,
      snapshot: {
        kind: "custom",
        title,
        company,
        url: safeUrl,
        appliedAt,
        deadline,
        interviewDate,
      },
      updatedAt: Date.now(),
    };
    persistSavedMap();
    if (window.CloudSync && window.CloudSync.isSignedIn()) {
      window.CloudSync.upsertItem(itemId, state.savedMap[itemId]);
    }
    if (window.CloudSync) {
      window.CloudSync.trackEvent("bookmark", { kind: "custom" });
    }
    showToast(`Đã thêm "${title}" vào Kanban`);
    renderAll();
    return itemId;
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
      state.vnFriendly = params.get("vn") === "1";
      state.hideUsAuth = params.get("nous") === "1";
      state.onlyWithSalary = params.get("sal") === "1";
      state.onlyNewSinceVisit = params.get("new") === "1";
      const ageVal = Number(params.get("age") || "0");
      state.maxAgeDays = [1, 7, 30].includes(ageVal) ? ageVal : 0;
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
    if (params.get("open") === "alerts") {
      state.pendingOpenAlerts = true;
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
      if (state.vnFriendly) params.set("vn", "1");
      if (state.hideUsAuth) params.set("nous", "1");
      if (state.onlyWithSalary) params.set("sal", "1");
      if (state.onlyNewSinceVisit) params.set("new", "1");
      if (state.maxAgeDays > 0) params.set("age", String(state.maxAgeDays));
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
    if (window.AppTrust && typeof window.AppTrust.escapeHtml === "function") {
      return window.AppTrust.escapeHtml(str);
    }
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

  function foldVi(str) {
    if (window.AppTrust && typeof window.AppTrust.foldVi === "function") {
      return window.AppTrust.foldVi(str);
    }
    return String(str || "")
      .replace(/[đĐ]/g, (ch) => (ch === "Đ" ? "D" : "d"))
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function getQueryTerms(query) {
    return foldVi(query)
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function highlightPlainText(text, terms) {
    const raw = String(text || "");
    if (!terms.length || !raw) return escapeHtml(raw);

    // Build folded string alongside character index map back to raw text (for Vietnamese diacritic-insensitive highlight)
    let folded = "";
    const rawIndexMap = [];
    for (let i = 0; i < raw.length; i++) {
      const foldedChar = foldVi(raw[i]);
      for (let j = 0; j < foldedChar.length; j++) {
        folded += foldedChar[j];
        rawIndexMap.push(i);
      }
    }

    const sorted = [...terms].sort((a, b) => b.length - a.length);
    const pattern = new RegExp(`(${sorted.map(escapeRegExp).join("|")})`, "g");
    const ranges = [];
    let m;
    while ((m = pattern.exec(folded)) !== null) {
      if (!m[0].length) break;
      const startRaw = rawIndexMap[m.index];
      const endRaw = rawIndexMap[m.index + m[0].length - 1] + 1;
      if (ranges.length > 0 && startRaw <= ranges[ranges.length - 1][1]) {
        ranges[ranges.length - 1][1] = Math.max(ranges[ranges.length - 1][1], endRaw);
      } else {
        ranges.push([startRaw, endRaw]);
      }
    }

    if (ranges.length === 0) return escapeHtml(raw);
    let out = "";
    let cursor = 0;
    for (const [start, end] of ranges) {
      if (start > cursor) out += escapeHtml(raw.slice(cursor, start));
      out += `<mark>${escapeHtml(raw.slice(start, end))}</mark>`;
      cursor = end;
    }
    if (cursor < raw.length) out += escapeHtml(raw.slice(cursor));
    return out;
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
    const titleFolded = foldVi(item.title);
    const descFolded = foldVi(item.description || "");
    const domainFolded = foldVi(item.domain || "");
    const extraFolded = foldVi(
      isLive
        ? `${item.company || ""} ${item.location || ""} ${item.level || ""} ${item.roleFocus || ""} ${item.source || ""} ${item.workAuth || ""}`
        : `${item.category || ""} ${item.subcategory || ""}`
    );
    const tagsFolded = (item.tags || []).map((t) => foldVi(t));

    let totalScore = 0;
    for (const term of terms) {
      let termScore = 0;
      if (titleFolded === term) termScore += 100;
      else if (titleFolded.startsWith(term)) termScore += 60;
      else if (titleFolded.includes(term)) termScore += 40;

      if (tagsFolded.some((t) => t.includes(term))) termScore += 35;
      if (domainFolded.includes(term)) termScore += 25;
      if (extraFolded.includes(term)) termScore += 22;
      if (descFolded.includes(term)) termScore += 15;

      if (termScore === 0) return 0;
      totalScore += termScore;
    }
    return totalScore;
  }

  /* -------- Filtering Logic -------- */

  function matchesLivePreset(job, presetId) {
    if (presetId === "all") return true;
    if (presetId === "vietnam") {
      return job.region === "Vietnam" || (job.tags || []).includes("Vietnam");
    }
    if (presetId === "intern") return job.level === "Intern";
    if (presetId === "junior") return job.level === "Junior" || job.level === "Intern";
    if (presetId === "fullstack") {
      return job.roleFocus === "Fullstack" || (job.tags || []).includes("Fullstack");
    }
    if (presetId === "worldwide_apac") {
      return job.region === "Vietnam" || job.region === "Worldwide" || job.region === "APAC";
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
    if (state.livePreset !== "saved" && state.hiddenSet.has(job.id)) {
      return false;
    }
    if (state.vnFriendly) {
      const isVnOrGlobal =
        job.region === "Vietnam" ||
        job.region === "Worldwide" ||
        job.region === "APAC" ||
        (job.tags || []).includes("Vietnam");
      if (!isVnOrGlobal || Boolean(job.workAuth)) return false;
    }
    if (state.hideUsAuth && Boolean(job.workAuth)) {
      return false;
    }
    if (state.onlyWithSalary && !(job.salary && job.salary.trim())) {
      return false;
    }
    if (state.onlyNewSinceVisit) {
      const isNew = window.AppSavedSearches
        ? window.AppSavedSearches.isJobNew(job, state.newCutoffTs)
        : Boolean(job.publishedTs && state.newCutoffTs && job.publishedTs > state.newCutoffTs);
      if (!isNew) return false;
    }
    if (state.maxAgeDays > 0) {
      const nowSec = Math.floor(Date.now() / 1000);
      if (!job.publishedTs || nowSec - job.publishedTs > state.maxAgeDays * 86400) {
        return false;
      }
    }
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
    if (state.resPreset !== "saved" && state.hiddenSet.has(item.id)) {
      return false;
    }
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
    const resCount = state.resourcesData ? state.resourcesData.totalItems : null;
    dom.tabLiveCount.textContent = String(liveCount);
    dom.tabResourcesCount.textContent = resCount !== null ? String(resCount) : "…";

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
    } else if (!isLive && state.resourcesLoading) {
      dom.tabMetaInfo.textContent = "Đang tải kho tài nguyên...";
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
    const studentCount = state.resourcesData ? items.filter((it) => it.isCuratedIntern).length : null;
    const aliveCount = state.resourcesData ? items.filter((it) => it.linkStatus !== "dead").length : null;

    dom.statInternVal.textContent = String(internCount);
    dom.statFullstackVal.textContent = String(fullstackCount);
    dom.statStudentVal.textContent = studentCount !== null ? String(studentCount) : "…";
    dom.statAliveVal.textContent = aliveCount !== null ? String(aliveCount) : "…";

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

    if (dom.wrapVnFriendly) dom.wrapVnFriendly.hidden = !isLive || isKanban;
    if (dom.wrapHideUsAuth) dom.wrapHideUsAuth.hidden = !isLive || isKanban;
    if (dom.wrapHasSalary) dom.wrapHasSalary.hidden = !isLive || isKanban;
    if (dom.wrapOnlyNew) dom.wrapOnlyNew.hidden = !isLive || isKanban;
    if (dom.wrapAgeFilter) dom.wrapAgeFilter.hidden = !isLive || isKanban;
    if (dom.filterVnFriendly) dom.filterVnFriendly.checked = state.vnFriendly;
    if (dom.filterHideUsAuth) dom.filterHideUsAuth.checked = state.hideUsAuth;
    if (dom.filterHasSalary) dom.filterHasSalary.checked = state.onlyWithSalary;
    if (dom.filterOnlyNew) dom.filterOnlyNew.checked = state.onlyNewSinceVisit;
    if (dom.newJobsCountBadge && isLive) {
      const newCount = (state.liveData?.jobs || []).filter((j) =>
        window.AppSavedSearches
          ? window.AppSavedSearches.isJobNew(j, state.newCutoffTs)
          : Boolean(j.publishedTs && state.newCutoffTs && j.publishedTs > state.newCutoffTs)
      ).length;
      dom.newJobsCountBadge.textContent = String(newCount);
      dom.newJobsCountBadge.hidden = newCount === 0;
    }
    if (dom.saveSearchBtn) {
      const canSave =
        isLive &&
        !isKanban &&
        Boolean(window.AppSavedSearches && window.AppSavedSearches.hasActiveLiveCriteria(state));
      dom.saveSearchBtn.hidden = !canSave;
    }
    renderSavedSearchesBar(isLive && !isKanban);
    if (dom.filterAgeSelect) dom.filterAgeSelect.value = String(state.maxAgeDays);

    dom.wrapHideDead.hidden = isLive || isKanban;
    dom.wrapOnlyDesc.hidden = isLive || isKanban;
    dom.hideDeadLinks.checked = state.hideDeadLinks;
    dom.onlyWithDesc.checked = state.onlyWithDesc;

    if (dom.heroStats) dom.heroStats.hidden = isKanban;
    if (dom.tagBar) dom.tagBar.hidden = isKanban;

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
      if (state.vnFriendly) pills.push({ label: "Phù hợp từ VN", type: "vnFriendly" });
      if (state.hideUsAuth) pills.push({ label: "Ẩn US Work Auth", type: "hideUsAuth" });
      if (state.onlyWithSalary) pills.push({ label: "Có công khai lương", type: "onlyWithSalary" });
      if (state.onlyNewSinceVisit) pills.push({ label: "Tin mới từ lần xem trước", type: "onlyNewSinceVisit" });
      if (state.maxAgeDays > 0) {
        const ageLabels = { 1: "24 giờ qua", 7: "7 ngày qua", 30: "30 ngày qua" };
        pills.push({ label: `Đăng: ${ageLabels[state.maxAgeDays] || `${state.maxAgeDays} ngày`}`, type: "maxAgeDays" });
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
    if (state.hiddenSet.size > 0 && !isKanban) {
      pills.push({ label: `Đang ẩn ${state.hiddenSet.size} tin`, type: "unhideAll" });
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

  function renderSavedSearchesBar(visible) {
    if (!dom.savedSearchesBar || !dom.savedSearchesList) return;
    const list = state.savedSearches || [];
    if (!visible || list.length === 0) {
      dom.savedSearchesBar.hidden = true;
      dom.savedSearchesList.innerHTML = "";
      return;
    }
    dom.savedSearchesBar.hidden = false;
    dom.savedSearchesList.innerHTML = list
      .map(
        (entry) => `
        <span class="saved-search-chip">
          <button type="button" class="saved-search-apply" data-saved-search-apply="${escapeHtml(entry.id)}" title="Áp dụng bộ lọc đã lưu">${escapeHtml(entry.label)}</button>
          <button type="button" class="saved-search-remove" data-saved-search-remove="${escapeHtml(entry.id)}" aria-label="Xóa bộ lọc ${escapeHtml(entry.label)}" title="Xóa bộ lọc này">×</button>
        </span>
      `
      )
      .join("");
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

  function isGenericPlatformDomain(domain) {
    const d = String(domain || "").toLowerCase();
    if (!d) return true;
    if (GENERIC_PLATFORM_DOMAINS.has(d)) return true;
    return (
      d.endsWith(".myworkdayjobs.com") ||
      d.endsWith(".greenhouse.io") ||
      d.endsWith(".lever.co") ||
      d.endsWith(".ashbyhq.com") ||
      d.endsWith(".workable.com") ||
      d.endsWith(".icims.com") ||
      d.endsWith(".bamboohr.com")
    );
  }

  function renderItemAvatar(name, domain, small) {
    const initials = escapeHtml(getInitials(name));
    const colorIdx = getAvatarColorIndex(name);
    const sizeCls = small ? " is-sm" : "";
    const useFavicon = domain && !isGenericPlatformDomain(domain);
    const imgHtml = useFavicon
      ? `<img class="avatar-img" src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" alt="" loading="lazy" decoding="async">`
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

  function formatShortDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return "";
    const [, m, d] = isoDate.split("-");
    return `${d}/${m}`;
  }

  function daysUntilDate(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
    const target = new Date(`${isoDate}T00:00:00`);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((target.getTime() - todayStart.getTime()) / 86400000);
  }

  function renderKanbanDatesHtml(entry) {
    const snap = entry?.snapshot || {};
    const pills = [];
    if (snap.interviewDate) {
      const diff = daysUntilDate(snap.interviewDate);
      const label =
        diff === 0 ? "PV hôm nay" : diff === 1 ? "PV ngày mai" : `PV ${formatShortDate(snap.interviewDate)}`;
      pills.push(`<span class="date-pill is-interview" title="Lịch phỏng vấn: ${escapeHtml(snap.interviewDate)}">${escapeHtml(label)}</span>`);
    }
    if (snap.deadline) {
      const diff = daysUntilDate(snap.deadline);
      let cls = "";
      let label = `Hạn ${formatShortDate(snap.deadline)}`;
      if (diff !== null && diff < 0) {
        cls = " is-overdue";
        label = `Quá hạn ${formatShortDate(snap.deadline)}`;
      } else if (diff !== null && diff <= 3) {
        cls = " is-soon";
        label = diff === 0 ? "Hạn hôm nay!" : `Còn ${diff} ngày`;
      }
      pills.push(`<span class="date-pill${cls}" title="Hạn nộp: ${escapeHtml(snap.deadline)}">${escapeHtml(label)}</span>`);
    }
    if (snap.appliedAt) {
      pills.push(`<span class="date-pill" title="Ngày nộp CV: ${escapeHtml(snap.appliedAt)}">Nộp ${escapeHtml(formatShortDate(snap.appliedAt))}</span>`);
    }
    const doneSteps = sanitizeChecklist(snap.checklist).length;
    if (doneSteps > 0) {
      pills.push(`<span class="date-pill is-checklist" title="Tiến độ checklist chuẩn bị">✓ ${doneSteps}/${INTERVIEW_CHECKLIST_ITEMS.length}</span>`);
    }
    return pills.length > 0 ? `<div class="kanban-dates-row">${pills.join("")}</div>` : "";
  }

  function renderKanbanFunnelHtml(groups) {
    const cInt = groups.interested.length;
    const cApp = groups.applied.length;
    const cIv = groups.interview.length;
    const cOff = groups.offer.length;
    const totalAppliedOrBeyond = cApp + cIv + cOff;
    const interviewRate = totalAppliedOrBeyond > 0 ? Math.round(((cIv + cOff) / totalAppliedOrBeyond) * 100) : 0;

    let urgentDeadlines = 0;
    let upcomingInterviews = 0;
    const activeRecords = [...groups.interested, ...groups.applied, ...groups.interview, ...groups.offer];
    for (const rec of activeRecords) {
      const snap = getSavedEntry(rec.item.id)?.snapshot || {};
      const dlDays = daysUntilDate(snap.deadline);
      if (dlDays !== null && dlDays >= 0 && dlDays <= 3) urgentDeadlines++;
      const ivDays = daysUntilDate(snap.interviewDate);
      if (ivDays !== null && ivDays >= 0 && ivDays <= 7) upcomingInterviews++;
    }

    return `
      <div class="kanban-funnel" aria-label="Thống kê tiến độ ứng tuyển">
        <div class="funnel-stages">
          <span class="funnel-step"><span class="kanban-dot is-interested"></span>Quan tâm <strong>${cInt}</strong></span>
          <span class="funnel-arrow" aria-hidden="true">→</span>
          <span class="funnel-step"><span class="kanban-dot is-applied"></span>Đã nộp <strong>${cApp}</strong></span>
          <span class="funnel-arrow" aria-hidden="true">→</span>
          <span class="funnel-step"><span class="kanban-dot is-interview"></span>Phỏng vấn <strong>${cIv}</strong></span>
          <span class="funnel-arrow" aria-hidden="true">→</span>
          <span class="funnel-step"><span class="kanban-dot is-offer"></span>Offer <strong>${cOff}</strong></span>
        </div>
        <div class="funnel-metrics">
          ${totalAppliedOrBeyond > 0 ? `<span class="funnel-badge">Tỷ lệ vào PV: ${interviewRate}%</span>` : ""}
          ${upcomingInterviews > 0 ? `<span class="funnel-badge is-alert">${upcomingInterviews} lịch PV tuần này</span>` : ""}
          ${urgentDeadlines > 0 ? `<span class="funnel-badge is-urgent">${urgentDeadlines} hạn nộp ≤ 3 ngày</span>` : ""}
        </div>
      </div>
    `;
  }

  function renderKanbanCardHtml(rec, terms) {
    const { kind, item } = rec;
    const entry = getSavedEntry(item.id) || {};
    const currentStage = entry.status || "none";
    const avatarName = kind === "resources" ? item.title : item.company || item.title;
    const metaLabel = kind === "resources" ? item.category || item.domain : item.company || item.domain;
    const kindLabel = kind === "custom" ? "Tự nhập" : kind === "live" ? "Live" : "Tài nguyên";
    const safeHref = sanitizeHttpUrl(item.url);
    const titleInner = safeHref
      ? `<a href="${escapeHtml(safeHref)}" target="_blank" rel="noopener noreferrer">${highlightPlainText(item.title, terms)}</a>`
      : `<span>${highlightPlainText(item.title, terms)}</span>`;

    const stageOptionsHtml = DRAWER_STAGE_ORDER.map(
      (st) =>
        `<option value="${st}"${currentStage === st ? " selected" : ""}>${escapeHtml(STATUS_LABELS[st])}</option>`
    ).join("");

    const stageIdx = KANBAN_STAGES.findIndex((s) => s.id === currentStage);
    const prevStage = stageIdx > 0 ? KANBAN_STAGES[stageIdx - 1].id : "";
    const nextStage = stageIdx >= 0 && stageIdx < KANBAN_STAGES.length - 1 ? KANBAN_STAGES[stageIdx + 1].id : "";

    return `
      <article class="kanban-card" draggable="true" data-kanban-id="${escapeHtml(item.id)}">
        <div class="kanban-card-head">
          <div class="kanban-card-main">
            ${renderItemAvatar(avatarName, item.domain, true)}
            <h4 class="kanban-card-title">${titleInner}</h4>
          </div>
          <button
            type="button"
            class="bookmark-btn is-saved"
            data-action="bookmark"
            data-id="${escapeHtml(item.id)}"
            aria-label="Xóa ${escapeHtml(item.title)} khỏi theo dõi"
            aria-pressed="true"
            title="Xóa khỏi theo dõi"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
          </button>
        </div>

        <div class="kanban-card-meta">
          <span>${escapeHtml(metaLabel)}</span>
          <span class="kanban-kind-tag">${kindLabel}</span>
        </div>

        ${renderKanbanDatesHtml(entry)}
        ${entry.note ? `<div class="kanban-card-note">${escapeHtml(entry.note)}</div>` : ""}

        <div class="kanban-card-footer">
          <div class="kanban-step-actions">
            ${
              stageIdx >= 0
                ? `<button type="button" class="kanban-step-btn" data-action="kanban-step" data-id="${escapeHtml(item.id)}" data-target-stage="${prevStage}" aria-label="Chuyển về bước trước" title="Bước trước"${!prevStage ? " disabled" : ""}>←</button>
                   <button type="button" class="kanban-step-btn" data-action="kanban-step" data-id="${escapeHtml(item.id)}" data-target-stage="${nextStage}" aria-label="Chuyển sang bước tiếp theo" title="Bước tiếp theo"${!nextStage ? " disabled" : ""}>→</button>`
                : ""
            }
            <select
              class="select-control kanban-stage-select"
              data-action="kanban-stage"
              data-id="${escapeHtml(item.id)}"
              aria-label="Chuyển trạng thái cho ${escapeHtml(item.title)}"
            >
              ${stageOptionsHtml}
            </select>
          </div>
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
            <p>Bấm nút Bookmark trên bất kỳ tin tuyển dụng nào hoặc tự thêm vị trí bạn nộp trên TopCV/ITviec/LinkedIn để theo dõi từ Quan tâm đến Offer.</p>
            <div class="kanban-empty-actions">
              <button type="button" class="btn btn-primary btn-sm" data-kanban-suggest="custom">+ Thêm job tự nhập</button>
              <button type="button" class="btn btn-outline btn-sm" data-kanban-suggest="intern">Xem Thực tập đang mở</button>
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

    const funnelHtml = renderKanbanFunnelHtml(groups);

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

    dom.resultsContainer.innerHTML = `${funnelHtml}<div class="kanban-board">${colsHtml}</div>${otherHtml}`;
  }

  function renderResults(filteredItems) {
    if (state.view === "kanban") {
      renderKanbanBoard(filteredItems);
      return;
    }

    if (state.tab === "resources" && !state.resourcesData && state.resourcesLoading) {
      dom.emptyState.hidden = true;
      dom.paginationBar.hidden = true;
      dom.resultsContainer.className = "results-list";
      dom.resultsContainer.innerHTML = `<div class="resources-loading-state">Đang tải kho công ty &amp; tài nguyên...</div>`;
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

        const safeUrl = sanitizeHttpUrl(item.url) || "#";
        const visited = state.visitedSet.has(item.id);
        const visitedBadge = visited ? `<span class="visited-tag">Đã xem</span>` : "";
        const isNewJob =
          isLive &&
          !visited &&
          (window.AppSavedSearches
            ? window.AppSavedSearches.isJobNew(item, state.newCutoffTs)
            : Boolean(item.publishedTs && state.newCutoffTs && item.publishedTs > state.newCutoffTs));
        const newBadge = isNewJob ? `<span class="badge badge-new" title="Tin mới đăng gần đây">Mới</span>` : "";
        const verifiedBadge =
          isLive && (window.AppTrust ? window.AppTrust.isVerifiedAtsItem(item) : item.trustTier === "verified_ats")
            ? `<span class="badge badge-verified" title="Link trực tiếp tới cổng tuyển dụng chính hãng (ATS)">ATS ✓</span>`
            : "";
        const workAuthBadge =
          isLive && item.workAuth
            ? `<span class="badge badge-workauth" title="Lưu ý yêu cầu giấy phép lao động">${escapeHtml(item.workAuth)}</span>`
            : "";

        if (!isGrid) {
          const leftBadge = isLive
            ? `${renderLevelBadgeHtml(item.level)} ${newBadge} ${verifiedBadge} ${workAuthBadge} ${statusBadge} ${visitedBadge}`
            : `<span class="badge">${escapeHtml(item.subcategory ? `${item.category} › ${item.subcategory}` : item.category)}</span> ${renderLinkHealthInline(item)} ${statusBadge} ${visitedBadge}`;
          const subLine = isLive
            ? `${escapeHtml(item.company)} • ${item.roleFocus ? `${escapeHtml(item.roleFocus)} · ` : ""}${escapeHtml(item.source)} • ${escapeHtml(item.location)}${item.publishedTs ? ` • ${escapeHtml(formatRelativeTime(item.publishedTs))}` : ""}`
            : escapeHtml(item.domain);

          const avatarName = isLive ? item.company || item.title : item.title;
          return `
            <article class="list-row${visited ? " is-visited" : ""}" data-id="${escapeHtml(item.id)}">
              <div class="list-row-main">
                ${renderItemAvatar(avatarName, item.domain, true)}
                <div class="list-row-text">
                  <div class="list-row-title">
                    <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" data-visit-id="${escapeHtml(item.id)}">${titleHtml}</a>
                    ${leftBadge}
                  </div>
                  <div class="card-domain">${subLine}</div>
                </div>
              </div>
              <div class="list-row-desc">${descHtml || '<span class="is-empty">Chưa có mô tả chi tiết</span>'}</div>
              <div class="list-row-actions">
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
            ${newBadge}
            ${verifiedBadge}
            <span class="card-source-meta">
              ${item.roleFocus ? `<span class="${item.roleFocus === "Fullstack" ? "role-highlight" : ""}">${escapeHtml(item.roleFocus)}</span><span aria-hidden="true">·</span>` : ""}
              <span>${escapeHtml(item.source)}</span>
            </span>
            ${workAuthBadge}
            ${statusBadge}
            ${visitedBadge}
          `
          : `
            <span class="badge">${escapeHtml(item.subcategory ? `${item.category} › ${item.subcategory}` : item.category)}</span>
            ${renderLinkHealthInline(item)}
            ${statusBadge}
            ${visitedBadge}
          `;

        const metaLine = isLive
          ? `
            <div class="card-meta-line">
              <span class="card-company">${highlightPlainText(item.company, terms)}</span>
              <span>•</span>
              <span>${escapeHtml(item.location)}</span>
              ${item.publishedTs ? `<span>•</span><span>${escapeHtml(formatRelativeTime(item.publishedTs))}</span>` : ""}
              ${item.salary ? `<span class="card-salary-pill">${escapeHtml(item.salary)}</span>` : ""}
            </div>
          `
          : `<span class="card-domain">${escapeHtml(item.domain)}</span>`;

        const visibleTags = (item.tags || []).slice(0, 3);
        const extraTagCount = (item.tags || []).length - visibleTags.length;
        const tagsHtml =
          visibleTags.length > 0
            ? `<div class="card-tags">
                ${visibleTags
                  .map((t) => {
                    const active = state.tags.includes(t);
                    return `<button type="button" class="tag-pill tag-pill-btn${active ? " is-active" : ""}" data-action="tag-filter" data-tag="${escapeHtml(t)}" aria-pressed="${active}" title="Lọc theo tag ${escapeHtml(t)}">${escapeHtml(t)}</button>`;
                  })
                  .join("")}
                ${extraTagCount > 0 ? `<span class="tag-pill">+${extraTagCount}</span>` : ""}
              </div>`
            : "";

        const noteHtml =
          savedEntry && savedEntry.note
            ? `<div class="card-note-preview"><strong>Ghi chú:</strong> ${escapeHtml(savedEntry.note)}</div>`
            : "";

        const hideBtnHtml = !isSavedModeActive()
          ? `<button type="button" class="card-hide-btn" data-action="hide" data-id="${escapeHtml(item.id)}" aria-label="Ẩn ${escapeHtml(item.title)}" title="Ẩn tin không phù hợp">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path>
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
            </button>`
          : "";

        return `
          <article class="card${visited ? " is-visited" : ""}" data-id="${escapeHtml(item.id)}">
            <div class="card-top">
              <div class="card-badges">${topBadges}</div>
              <div class="card-top-actions">
                ${hideBtnHtml}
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
            </div>

            <div class="card-head-row">
              ${renderItemAvatar(isLive ? item.company || item.title : item.title, item.domain, false)}
              <div class="card-title-group">
                <h3 class="card-title">
                  <a href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" data-visit-id="${escapeHtml(item.id)}">${titleHtml}</a>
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
                <a class="action-link is-primary" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer" data-visit-id="${escapeHtml(item.id)}">
                  <span>${isLive ? "Ứng tuyển" : "Mở trang"}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                    <polyline points="15 3 21 3 21 9"></polyline>
                    <line x1="10" y1="14" x2="21" y2="3"></line>
                  </svg>
                </a>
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

  function renderFooter() {
    if (!dom.footerSourcePills) return;
    const statuses = state.liveData?.sourceStatus || [];
    if (statuses.length > 0) {
      dom.footerSourcePills.innerHTML = statuses
        .map((s) => {
          const isErr = Boolean(s.error);
          return `<span class="source-dot-pill" title="${escapeHtml(isErr ? `Lỗi: ${s.error}` : `${s.name}: ${s.count} tin`)}"><span class="source-dot${isErr ? " is-err" : ""}" aria-hidden="true"></span>${escapeHtml(s.name)} (${s.count})</span>`;
        })
        .join("");
    }
    if (dom.footerMetaText) {
      const liveDate = state.liveData?.fetchedAt ? formatUpdatedTime(state.liveData.fetchedAt) : "—";
      const resCount = state.resourcesData ? state.resourcesData.totalItems : "…";
      dom.footerMetaText.textContent = `Remote & Intern Finder · Cập nhật tự động 07:00 sáng VN (lần cuối: ${liveDate}) · ${state.liveData?.totalJobs || 0} tin live & ${resCount} tài nguyên.`;
    }
  }

  function renderReminderBanner() {
    if (!dom.reminderBanner || !dom.reminderBannerList) return;
    if (state.reminderDismissed) {
      dom.reminderBanner.hidden = true;
      return;
    }

    const alerts = [];
    for (const rec of collectAllSavedRecords()) {
      const entry = getSavedEntry(rec.item.id);
      if (!entry || entry.status === "ignored" || entry.status === "offer") continue;
      const snap = entry.snapshot || {};
      const ivDays = daysUntilDate(snap.interviewDate);
      if (ivDays !== null && ivDays >= 0 && ivDays <= 3) {
        alerts.push({
          id: rec.item.id,
          kind: "interview",
          days: ivDays,
          whenLabel: ivDays === 0 ? "PV hôm nay" : ivDays === 1 ? "PV ngày mai" : `PV còn ${ivDays} ngày`,
          title: rec.item.company ? `${rec.item.title} @ ${rec.item.company}` : rec.item.title,
        });
      }
      const dlDays = daysUntilDate(snap.deadline);
      if (dlDays !== null && dlDays >= 0 && dlDays <= 2) {
        alerts.push({
          id: rec.item.id,
          kind: "deadline",
          days: dlDays,
          whenLabel: dlDays === 0 ? "Hạn hôm nay!" : dlDays === 1 ? "Hạn ngày mai" : `Hạn còn ${dlDays} ngày`,
          title: rec.item.company ? `${rec.item.title} @ ${rec.item.company}` : rec.item.title,
        });
      }
    }

    if (alerts.length === 0) {
      dom.reminderBanner.hidden = true;
      dom.reminderBannerList.innerHTML = "";
      return;
    }

    alerts.sort((a, b) => a.days - b.days || (a.kind === "interview" ? -1 : 1));
    dom.reminderBannerList.innerHTML = alerts
      .slice(0, 4)
      .map(
        (al) => `
          <button
            type="button"
            class="reminder-chip${al.kind === "interview" ? " is-interview" : ""}"
            data-reminder-id="${escapeHtml(al.id)}"
            title="Mở chi tiết để xem ghi chú & lịch trình"
          >
            <strong>${escapeHtml(al.whenLabel)}</strong>
            <span>${escapeHtml(al.title.length > 42 ? `${al.title.slice(0, 41)}…` : al.title)}</span>
          </button>
        `
      )
      .join("");
    dom.reminderBanner.hidden = false;
  }

  function renderAll() {
    renderTopTabs();
    renderReminderBanner();
    renderHeroStats();
    renderSidebar();
    renderTagsBar();
    renderFooter();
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

  function buildIssueReportUrl(item, kind) {
    if (window.AppTrust && typeof window.AppTrust.buildSuspiciousReportUrl === "function") {
      return window.AppTrust.buildSuspiciousReportUrl(DEFAULT_REPO_URL, item, kind);
    }
    const title = encodeURIComponent(`[Báo lỗi / Đáng ngờ] ${item.title}`);
    const body = encodeURIComponent(
      `- **Mục:** ${item.title}\n- **URL:** ${item.url}\n- **Mô tả vấn đề:** Link không truy cập được / tin đáng ngờ.`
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

  function updateModalIcsVisibility() {
    if (!dom.modalIcsRow) return;
    const hasEventDate = Boolean(
      (dom.modalInterviewDate && sanitizeDateInput(dom.modalInterviewDate.value)) ||
        (dom.modalDeadlineDate && sanitizeDateInput(dom.modalDeadlineDate.value))
    );
    dom.modalIcsRow.hidden = !hasEventDate;
  }

  function icsEscape(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");
  }

  function nextDayYmdCompact(isoDate) {
    const dt = new Date(`${isoDate}T00:00:00Z`);
    dt.setUTCDate(dt.getUTCDate() + 1);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    return `${y}${m}${d}`;
  }

  function exportItemCalendarIcs(itemId) {
    const found = findItemById(itemId);
    if (!found) return;
    const { item } = found;
    const dates = getModalDateValues();
    const ivDate = sanitizeDateInput(dates.interviewDate);
    const dlDate = sanitizeDateInput(dates.deadline);
    if (!ivDate && !dlDate) {
      showToast("Hãy chọn Hạn nộp hoặc Lịch phỏng vấn trước khi xuất lịch");
      return;
    }

    const nowStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const safeUrl = sanitizeHttpUrl(item.url);
    const companyText = item.company ? ` @ ${item.company}` : "";
    const noteText = (dom.modalNoteInput?.value || getSavedEntry(itemId)?.note || "").trim();
    const descLines = [];
    if (safeUrl) descLines.push(`Link: ${safeUrl}`);
    if (noteText) descLines.push(`Ghi chú: ${noteText}`);
    const descEsc = icsEscape(descLines.join("\n"));

    const events = [];
    if (ivDate) {
      const ymd = ivDate.replace(/-/g, "");
      events.push(
        [
          "BEGIN:VEVENT",
          `UID:iv-${itemId}-${ymd}@remote-intern-finder`,
          `DTSTAMP:${nowStamp}`,
          `DTSTART:${ymd}T090000`,
          `DTEND:${ymd}T100000`,
          `SUMMARY:${icsEscape(`[Phỏng vấn] ${item.title}${companyText}`)}`,
          descEsc ? `DESCRIPTION:${descEsc}` : "",
          safeUrl ? `URL:${safeUrl}` : "",
          "BEGIN:VALARM",
          "TRIGGER:-PT1H",
          "ACTION:DISPLAY",
          `DESCRIPTION:${icsEscape(`Sắp phỏng vấn: ${item.title}${companyText}`)}`,
          "END:VALARM",
          "END:VEVENT",
        ]
          .filter(Boolean)
          .join("\r\n")
      );
    }
    if (dlDate) {
      const ymd = dlDate.replace(/-/g, "");
      const endYmd = nextDayYmdCompact(dlDate);
      events.push(
        [
          "BEGIN:VEVENT",
          `UID:dl-${itemId}-${ymd}@remote-intern-finder`,
          `DTSTAMP:${nowStamp}`,
          `DTSTART;VALUE=DATE:${ymd}`,
          `DTEND;VALUE=DATE:${endYmd}`,
          `SUMMARY:${icsEscape(`[Hạn nộp CV] ${item.title}${companyText}`)}`,
          descEsc ? `DESCRIPTION:${descEsc}` : "",
          safeUrl ? `URL:${safeUrl}` : "",
          "BEGIN:VALARM",
          "TRIGGER:-PT12H",
          "ACTION:DISPLAY",
          `DESCRIPTION:${icsEscape(`Sắp hết hạn nộp: ${item.title}${companyText}`)}`,
          "END:VALARM",
          "END:VEVENT",
        ]
          .filter(Boolean)
          .join("\r\n")
      );
    }

    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Remote & Intern Finder//Schedule//VI",
      "CALSCALE:GREGORIAN",
      ...events,
      "END:VCALENDAR",
      "",
    ].join("\r\n");

    const safeSlug = foldVi(item.company || item.title)
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 32) || "job";
    downloadTextFile(icsContent, `${safeSlug}_schedule.ics`, "text/calendar;charset=utf-8");
    showToast("Đã tải file lịch .ics (mở để thêm vào Google / Apple Calendar)");
  }

  function buildColdEmailText(item, lang) {
    const roleTitle = item.title || "Software Engineer / Intern";
    const companyName = item.company || "Quý công ty";
    const techList = (item.tags || [])
      .filter((t) => !["Intern", "Junior", "Worldwide", "APAC", "Vietnam"].includes(t))
      .slice(0, 4);
    const stackText = techList.length > 0 ? techList.join(", ") : "React, Node.js, TypeScript, SQL";

    if (lang === "en") {
      return [
        `Subject: Application for ${roleTitle} — [Your Full Name]`,
        "",
        `Hi ${companyName} Hiring Team,`,
        "",
        `I am writing to express my interest in the ${roleTitle} position at ${companyName}. I have hands-on experience building full-stack web projects with ${stackText}, and I am eager to contribute to your engineering team.`,
        "",
        `Here are quick links to my profile:`,
        `- GitHub: https://github.com/[your-username]`,
        `- Portfolio / LinkedIn: [your-link]`,
        "",
        `I have attached my resume for your review and would love the opportunity to discuss how I can add value to ${companyName}.`,
        "",
        `Best regards,`,
        `[Your Full Name]`,
        `[Your Phone / Email]`,
      ].join("\n");
    }

    return [
      `Tiêu đề: Ứng tuyển vị trí ${roleTitle} — [Họ và tên của bạn]`,
      "",
      `Chào anh/chị bộ phận Tuyển dụng ${companyName},`,
      "",
      `Em là [Họ tên], sinh viên/lập trình viên ngành CNTT. Qua thông tin tuyển dụng, em rất quan tâm đến vị trí ${roleTitle} tại ${companyName}.`,
      "",
      `Em đã có kinh nghiệm thực hành qua các dự án thực tế với ${stackText}, quen thuộc quy trình Git/GitHub và làm việc nhóm linh hoạt. Em đính kèm CV bên dưới để anh/chị tiện xem xét:`,
      `- GitHub: https://github.com/[username]`,
      `- Dự án nổi bật / Portfolio: [link-dự-án]`,
      "",
      `Em rất mong có cơ hội trao đổi thêm cùng anh/chị về vị trí này. Em cảm ơn anh/chị đã dành thời gian!`,
      "",
      `Trân trọng,`,
      `[Họ và tên] — [SĐT / Email]`,
    ].join("\n");
  }

  function renderModalChecklist(checkedIds) {
    if (!dom.modalChecklistItems) return;
    const set = new Set(sanitizeChecklist(checkedIds));
    const total = INTERVIEW_CHECKLIST_ITEMS.length;
    const done = set.size;
    if (dom.modalChecklistProgress) {
      dom.modalChecklistProgress.textContent = `${done}/${total}`;
    }
    if (dom.modalChecklistBar) {
      dom.modalChecklistBar.style.width = `${Math.round((done / total) * 100)}%`;
    }
    dom.modalChecklistItems.innerHTML = INTERVIEW_CHECKLIST_ITEMS.map((step) => {
      const checked = set.has(step.id);
      return `
        <label class="checklist-item${checked ? " is-checked" : ""}">
          <input type="checkbox" data-checklist-id="${step.id}"${checked ? " checked" : ""}>
          <span>${escapeHtml(step.label)}</span>
        </label>
      `;
    }).join("");
  }

  function renderModalEmailTemplate(item) {
    if (!dom.modalEmailPreview) return;
    const isEn = state.emailTemplateLang === "en";
    if (dom.modalEmailLangVi) {
      dom.modalEmailLangVi.classList.toggle("is-active", !isEn);
      dom.modalEmailLangVi.setAttribute("aria-pressed", String(!isEn));
    }
    if (dom.modalEmailLangEn) {
      dom.modalEmailLangEn.classList.toggle("is-active", isEn);
      dom.modalEmailLangEn.setAttribute("aria-pressed", String(isEn));
    }
    dom.modalEmailPreview.value = buildColdEmailText(item, state.emailTemplateLang);
  }

  function getModalDateValues() {
    return {
      appliedAt: dom.modalAppliedDate ? dom.modalAppliedDate.value : "",
      deadline: dom.modalDeadlineDate ? dom.modalDeadlineDate.value : "",
      interviewDate: dom.modalInterviewDate ? dom.modalInterviewDate.value : "",
    };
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
    state.activeModalStage = currentStage;

    if (dom.modalAvatar) {
      const avatarName = kind === "resources" ? item.title : item.company || item.title;
      dom.modalAvatar.innerHTML = renderItemAvatar(avatarName, item.domain, false);
    }

    dom.modalCategoryBadge.textContent =
      kind === "custom"
        ? "Kanban Cá Nhân • Tự nhập"
        : kind === "live"
        ? `${item.source}${item.level ? ` • ${item.level}` : ""}${item.roleFocus ? ` • ${item.roleFocus}` : ""}`
        : item.subcategory
        ? `${item.category} › ${item.subcategory}`
        : item.category;

    const safeUrl = sanitizeHttpUrl(item.url);
    dom.modalTitle.textContent = item.title;
    dom.modalDomain.textContent = safeUrl || (item.company || "Không có URL gốc");

    if (kind === "live" || kind === "custom") {
      dom.modalMetaRow.hidden = false;
      dom.modalMetaRow.innerHTML = `
        <span><strong>Công ty:</strong> ${escapeHtml(item.company || "—")}</span>
        ${item.location ? `<span>•</span><span><strong>Địa điểm:</strong> ${escapeHtml(item.location)}</span>` : ""}
        ${item.salary ? `<span>•</span><span><strong>Lương:</strong> ${escapeHtml(item.salary)}</span>` : ""}
        ${item.workAuth ? `<span>•</span><span class="badge badge-workauth">${escapeHtml(item.workAuth)}</span>` : ""}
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

    if (dom.modalTrustBanner && window.AppTrust) {
      const trust = window.AppTrust.getTrustSummary(item, kind);
      dom.modalTrustBanner.className = `trust-banner is-${trust.tier}`;
      dom.modalTrustBanner.innerHTML = `
        <div class="trust-banner-head">
          <span class="trust-banner-badge">${escapeHtml(trust.badge)}</span>
          <span>${escapeHtml(trust.label)}</span>
        </div>
        <p class="trust-safety-tip">An toàn ứng tuyển: Không bao giờ đóng phí phỏng vấn, chuyển tiền đặt cọc hay cung cấp OTP / mật khẩu ngân hàng.</p>
      `;
      dom.modalTrustBanner.hidden = false;
    }

    renderModalStagePills(currentStage);
    const snap = savedEntry?.snapshot || {};
    if (dom.modalAppliedDate) dom.modalAppliedDate.value = sanitizeDateInput(snap.appliedAt);
    if (dom.modalDeadlineDate) dom.modalDeadlineDate.value = sanitizeDateInput(snap.deadline);
    if (dom.modalInterviewDate) dom.modalInterviewDate.value = sanitizeDateInput(snap.interviewDate);
    updateModalIcsVisibility();

    dom.modalNoteInput.value = savedEntry?.note || "";
    if (dom.modalSaveStatus) {
      dom.modalSaveStatus.textContent = "Ghi chú & mốc ngày được lưu tự động.";
    }

    const showJobToolkit = kind === "live" || kind === "custom";
    if (dom.modalChecklistPanel) {
      dom.modalChecklistPanel.hidden = !showJobToolkit;
      if (showJobToolkit) {
        const checkedList = sanitizeChecklist(snap.checklist);
        renderModalChecklist(checkedList);
        dom.modalChecklistPanel.open = checkedList.length > 0;
      }
    }
    if (dom.modalEmailPanel) {
      dom.modalEmailPanel.hidden = !showJobToolkit;
      dom.modalEmailPanel.open = false;
      if (showJobToolkit) {
        renderModalEmailTemplate(item);
      }
    }
    dom.modalBookmarkBtn.textContent = saved ? "Xóa khỏi theo dõi" : "Lưu mục này";
    dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    if (dom.modalHideBtn) {
      const isHidden = state.hiddenSet.has(itemId);
      dom.modalHideBtn.textContent = isHidden ? "Bỏ ẩn tin" : "Ẩn tin";
      dom.modalHideBtn.hidden = kind === "custom" || saved;
    }
    dom.modalOpenLink.href = safeUrl || "#";
    dom.modalOpenLink.hidden = !safeUrl;
    dom.modalCopyBtn.hidden = !safeUrl;
    dom.modalReportLink.href = safeUrl ? buildIssueReportUrl(item, kind) : "#";
    dom.modalReportLink.hidden = !safeUrl || kind === "custom";

    dom.detailModal.hidden = false;
    document.body.style.overflow = "hidden";
    dom.modalCloseBtn.focus();
  }

  function closeDetailModal() {
    if (dom.detailModal.hidden) return;
    clearTimeout(noteSaveTimer);
    if (state.activeModalItemId) {
      const dates = getModalDateValues();
      const hasInput = Boolean(
        isItemSaved(state.activeModalItemId) ||
          state.activeModalStage !== "none" ||
          dom.modalNoteInput.value.trim() ||
          dates.appliedAt ||
          dates.deadline ||
          dates.interviewDate
      );
      if (hasInput) {
        updateItemMeta(
          state.activeModalItemId,
          state.activeModalStage,
          dom.modalNoteInput.value,
          false,
          dates
        );
      }
    }
    state.activeModalItemId = null;
    dom.detailModal.hidden = true;
    if (
      (!dom.authModal || dom.authModal.hidden) &&
      (!dom.customJobModal || dom.customJobModal.hidden) &&
      (!dom.insightsModal || dom.insightsModal.hidden)
    ) {
      document.body.style.overflow = "";
    }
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
      const entry = getSavedEntry(item.id) || {};
      const snap = entry.snapshot || {};
      const isLiveJob = kind === "live";
      return {
        kind: kind === "custom" ? "Custom Job" : isLiveJob ? "Live Job" : "Resource",
        title: item.title,
        url: sanitizeHttpUrl(item.url),
        group:
          kind === "custom"
            ? item.company || "Tự nhập"
            : isLiveJob
            ? `${item.company || item.domain} (${item.level || "Saved"})`
            : `${item.category}${item.subcategory ? ` › ${item.subcategory}` : ""}`,
        tags: (item.tags || []).join("; "),
        description: item.description || "",
        appliedAt: sanitizeDateInput(snap.appliedAt),
        deadline: sanitizeDateInput(snap.deadline),
        interviewDate: sanitizeDateInput(snap.interviewDate),
        entry,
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
        const titleMd = rec.url ? `**[${rec.title}](${rec.url})**` : `**${rec.title}**`;
        lines.push(`- ${titleMd} [${rec.kind}] (${rec.group}) — _${statusLabel}_`);
        const dates = [];
        if (rec.appliedAt) dates.push(`Nộp CV: ${rec.appliedAt}`);
        if (rec.deadline) dates.push(`Hạn nộp: ${rec.deadline}`);
        if (rec.interviewDate) dates.push(`Phỏng vấn: ${rec.interviewDate}`);
        if (dates.length > 0) lines.push(`  - Lịch trình: ${dates.join(" | ")}`);
        if (rec.description) lines.push(`  - Mô tả: ${rec.description}`);
        if (rec.entry.note) lines.push(`  - Ghi chú: ${rec.entry.note}`);
      }
      content = lines.join("\n");
      filename = "remote_intern_saved.md";
      mime = "text/markdown;charset=utf-8";
    } else {
      const csvEscape = (val) => `"${String(val || "").replace(/"/g, '""')}"`;
      const rows = [
        ["Type", "Title", "URL", "Company/Category", "Status", "AppliedAt", "Deadline", "InterviewDate", "Tags", "Description", "Note"]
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
            rec.appliedAt,
            rec.deadline,
            rec.interviewDate,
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
    const cleanSavedMap = {};
    for (const [id, entry] of Object.entries(state.savedMap)) {
      if (isItemSaved(id)) {
        cleanSavedMap[id] = entry;
      }
    }
    const payload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      savedMap: cleanSavedMap,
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
        if (entry.deleted || entry.snapshot?.deleted) continue;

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
        if (existing && !isTombstone(existing) && (existing.updatedAt || 0) > updatedAt) {
          continue;
        }

        let snap = existing && !isTombstone(existing) ? existing.snapshot || null : null;
        if (
          entry.snapshot &&
          typeof entry.snapshot === "object" &&
          typeof entry.snapshot.title === "string" &&
          entry.snapshot.title.trim()
        ) {
          const safeSnapUrl = sanitizeHttpUrl(entry.snapshot.url || "");
          const snapKind =
            entry.snapshot.kind === "resources"
              ? "resources"
              : entry.snapshot.kind === "custom"
              ? "custom"
              : "live";
          snap = {
            kind: snapKind,
            title: entry.snapshot.title.trim().slice(0, 200),
            url: safeSnapUrl,
            company: typeof entry.snapshot.company === "string" ? entry.snapshot.company.trim().slice(0, 120) : "",
            appliedAt: sanitizeDateInput(entry.snapshot.appliedAt),
            deadline: sanitizeDateInput(entry.snapshot.deadline),
            interviewDate: sanitizeDateInput(entry.snapshot.interviewDate),
            checklist: sanitizeChecklist(entry.snapshot.checklist),
          };
        }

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

      migrateLegacySavedIds();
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
  let activeToastUndo = null;
  function showToast(message, undoAction) {
    if (!dom.toast) return;
    activeToastUndo = typeof undoAction === "function" ? undoAction : null;
    if (dom.toastText) {
      dom.toastText.textContent = message;
    } else {
      dom.toast.textContent = message;
    }
    if (dom.toastUndoBtn) {
      dom.toastUndoBtn.hidden = !activeToastUndo;
    }
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.hidden = true;
      activeToastUndo = null;
      if (dom.toastUndoBtn) dom.toastUndoBtn.hidden = true;
    }, activeToastUndo ? 4500 : 2400);
  }

  function hasAnyModalOpen() {
    return Boolean(
      (dom.detailModal && !dom.detailModal.hidden) ||
        (dom.authModal && !dom.authModal.hidden) ||
        (dom.customJobModal && !dom.customJobModal.hidden) ||
        (dom.insightsModal && !dom.insightsModal.hidden) ||
        (dom.shortcutsModal && !dom.shortcutsModal.hidden)
    );
  }

  function syncBodyScrollLock() {
    const sidebarOpen = Boolean(dom.sidebar && dom.sidebar.classList.contains("is-open"));
    document.body.style.overflow = hasAnyModalOpen() || sidebarOpen ? "hidden" : "";
  }

  function openShortcutsModal() {
    if (!dom.shortcutsModal) return;
    state.lastShortcutsFocusedEl = document.activeElement;
    dom.shortcutsModal.hidden = false;
    syncBodyScrollLock();
    if (dom.shortcutsCloseBtn) dom.shortcutsCloseBtn.focus();
  }

  function closeShortcutsModal() {
    if (!dom.shortcutsModal || dom.shortcutsModal.hidden) return;
    dom.shortcutsModal.hidden = true;
    syncBodyScrollLock();
    if (
      state.lastShortcutsFocusedEl &&
      typeof state.lastShortcutsFocusedEl.focus === "function" &&
      document.contains(state.lastShortcutsFocusedEl)
    ) {
      state.lastShortcutsFocusedEl.focus();
    }
    state.lastShortcutsFocusedEl = null;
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
    if (
      dom.detailModal.hidden &&
      (!dom.authModal || dom.authModal.hidden) &&
      (!dom.customJobModal || dom.customJobModal.hidden) &&
      (!dom.insightsModal || dom.insightsModal.hidden)
    ) {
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

  function trapFocusInModal(modalEl, event) {
    if (!modalEl || modalEl.hidden || event.key !== "Tab") return false;
    const focusables = Array.from(
      modalEl.querySelectorAll(
        'a[href]:not([hidden]), button:not([disabled]):not([hidden]), input:not([disabled]):not([hidden]), select:not([disabled]):not([hidden]), textarea:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"]):not([hidden])'
      )
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return false;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey) {
      if (document.activeElement === first || !modalEl.contains(document.activeElement)) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last || !modalEl.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
    return true;
  }

  function openCustomJobModal() {
    if (!dom.customJobModal) return;
    state.lastCustomFocusedEl = document.activeElement;
    if (dom.customJobForm) dom.customJobForm.reset();
    if (dom.customJobStage) dom.customJobStage.value = "applied";
    if (dom.customJobAppliedDate) dom.customJobAppliedDate.value = todayIsoDate();
    dom.customJobModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (dom.customJobTitle) dom.customJobTitle.focus();
  }

  function closeCustomJobModal() {
    if (!dom.customJobModal || dom.customJobModal.hidden) return;
    dom.customJobModal.hidden = true;
    if (
      dom.detailModal.hidden &&
      (!dom.authModal || dom.authModal.hidden) &&
      (!dom.insightsModal || dom.insightsModal.hidden)
    ) {
      document.body.style.overflow = "";
    }
    if (
      state.lastCustomFocusedEl &&
      typeof state.lastCustomFocusedEl.focus === "function" &&
      document.contains(state.lastCustomFocusedEl)
    ) {
      state.lastCustomFocusedEl.focus();
    }
    state.lastCustomFocusedEl = null;
  }

  function renderInsightsModal() {
    if (!dom.insightsBody) return;
    if (window.AppInsightsView && typeof window.AppInsightsView.renderInsightsHtml === "function") {
      const rendered = window.AppInsightsView.renderInsightsHtml(state.liveData, {
        escapeHtml,
        sanitizeHttpUrl,
        formatRelativeTime,
        formatUpdatedTime,
      });
      if (dom.insightsSubtitle && rendered.subtitle) {
        dom.insightsSubtitle.textContent = rendered.subtitle;
      }
      dom.insightsBody.innerHTML = rendered.html;
      return;
    }
    dom.insightsBody.innerHTML = `<div class="resources-loading-state">Chưa có dữ liệu Live Jobs để phân tích.</div>`;
  }

  function openInsightsModal() {
    if (!dom.insightsModal) return;
    state.lastInsightsFocusedEl = document.activeElement;
    renderInsightsModal();
    dom.insightsModal.hidden = false;
    document.body.style.overflow = "hidden";
    if (dom.insightsCloseBtn) dom.insightsCloseBtn.focus();
  }

  function closeInsightsModal() {
    if (!dom.insightsModal || dom.insightsModal.hidden) return;
    dom.insightsModal.hidden = true;
    if (
      dom.detailModal.hidden &&
      (!dom.authModal || dom.authModal.hidden) &&
      (!dom.customJobModal || dom.customJobModal.hidden)
    ) {
      document.body.style.overflow = "";
    }
    if (
      state.lastInsightsFocusedEl &&
      typeof state.lastInsightsFocusedEl.focus === "function" &&
      document.contains(state.lastInsightsFocusedEl)
    ) {
      state.lastInsightsFocusedEl.focus();
    }
    state.lastInsightsFocusedEl = null;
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
      dom.alertPrefsForm.querySelectorAll('input[name="alert-region"]').forEach((cb) => {
        cb.checked = (prefs.regions || ["Vietnam", "APAC", "Worldwide"]).includes(cb.value);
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
    if (window.CloudSync) {
      window.CloudSync.trackEvent("auth_open", { signedIn: window.CloudSync.isSignedIn() });
      if (window.CloudSync.isSignedIn()) {
        refreshAlertPrefsForm();
      }
    }
  }

  function closeAuthModal() {
    if (!dom.authModal || dom.authModal.hidden) return;
    dom.authModal.hidden = true;
    if (dom.detailModal.hidden && (!dom.customJobModal || dom.customJobModal.hidden) && (!dom.insightsModal || dom.insightsModal.hidden)) {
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
      state.vnFriendly = false;
      state.hideUsAuth = false;
      state.onlyWithSalary = false;
      state.onlyNewSinceVisit = false;
      state.maxAgeDays = 0;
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
    if (nextTab === "resources" && !state.resourcesData) {
      ensureResourcesLoaded();
    }
    if (window.CloudSync) {
      window.CloudSync.trackEvent("tab_switch", { tab: nextTab });
    }
    renderAll();
  }

  function bindEvents() {
    // CSP chặn onerror viết inline: logo tải lỗi thì ẩn đi để lộ chữ cái đầu bên dưới.
    // Sự kiện error không nổi bọt nên phải nghe ở pha capture.
    document.addEventListener(
      "error",
      (event) => {
        const img = event.target;
        if (img instanceof HTMLImageElement && img.classList.contains("avatar-img")) img.hidden = true;
      },
      true
    );

    let searchDebounce = null;
    let searchTrackTimer = null;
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

      clearTimeout(searchTrackTimer);
      searchTrackTimer = setTimeout(() => {
        const trimmed = dom.searchInput.value.trim();
        if (trimmed.length >= 2 && window.CloudSync) {
          window.CloudSync.trackEvent("search", { tab: state.tab, qLen: trimmed.length });
        }
      }, 1200);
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

    if (dom.insightsOpenBtn) {
      dom.insightsOpenBtn.addEventListener("click", openInsightsModal);
    }
    if (dom.insightsCloseBtn) {
      dom.insightsCloseBtn.addEventListener("click", closeInsightsModal);
    }
    if (dom.insightsBackdrop) {
      dom.insightsBackdrop.addEventListener("click", closeInsightsModal);
    }
    if (dom.insightsBody) {
      dom.insightsBody.addEventListener("click", (e) => {
        const tagBtn = e.target.closest("[data-insight-tag]");
        if (tagBtn) {
          const tag = tagBtn.dataset.insightTag;
          closeInsightsModal();
          exitKanbanIfNeeded();
          state.tab = "live";
          state.livePreset = "all";
          state.liveSource = null;
          state.liveRole = null;
          state.tags = tag ? [tag] : [];
          state.limit = PAGE_SIZE;
          renderAll();
          return;
        }
        const roleBtn = e.target.closest("[data-insight-role]");
        if (roleBtn) {
          const role = roleBtn.dataset.insightRole;
          closeInsightsModal();
          exitKanbanIfNeeded();
          state.tab = "live";
          state.livePreset = "all";
          state.liveSource = null;
          state.liveRole = role || null;
          state.tags = [];
          state.limit = PAGE_SIZE;
          renderAll();
          return;
        }
        const regionBtn = e.target.closest("[data-insight-region]");
        if (regionBtn) {
          const region = regionBtn.dataset.insightRegion;
          closeInsightsModal();
          exitKanbanIfNeeded();
          state.tab = "live";
          state.liveSource = null;
          state.liveRole = null;
          state.tags = [];
          if (region === "Vietnam") {
            state.livePreset = "vietnam";
          } else if (region === "APAC" || region === "Worldwide") {
            state.livePreset = "all";
            state.tags = [region];
          } else {
            state.livePreset = "all";
            state.query = region || "";
            if (dom.searchInput) dom.searchInput.value = state.query;
          }
          state.limit = PAGE_SIZE;
          renderAll();
        }
      });
    }

    dom.headerSavedBtn.addEventListener("click", () => {
      if (state.view === "kanban") {
        exitKanbanIfNeeded();
        if (state.tab === "live") state.livePreset = "all";
        else state.resPreset = "all";
      } else {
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
        if (!state.resourcesData) ensureResourcesLoaded();
        if (window.CloudSync) {
          window.CloudSync.trackEvent("kanban_open", { savedCount: getSavedCountTotal() });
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

    if (dom.filterVnFriendly) {
      dom.filterVnFriendly.addEventListener("change", () => {
        state.vnFriendly = dom.filterVnFriendly.checked;
        state.limit = PAGE_SIZE;
        renderAll();
      });
    }

    if (dom.filterHideUsAuth) {
      dom.filterHideUsAuth.addEventListener("change", () => {
        state.hideUsAuth = dom.filterHideUsAuth.checked;
        state.limit = PAGE_SIZE;
        renderAll();
      });
    }

    if (dom.filterHasSalary) {
      dom.filterHasSalary.addEventListener("change", () => {
        state.onlyWithSalary = dom.filterHasSalary.checked;
        state.limit = PAGE_SIZE;
        renderAll();
      });
    }

    if (dom.filterOnlyNew) {
      dom.filterOnlyNew.addEventListener("change", () => {
        state.onlyNewSinceVisit = dom.filterOnlyNew.checked;
        state.limit = PAGE_SIZE;
        renderAll();
      });
    }

    if (dom.saveSearchBtn) {
      dom.saveSearchBtn.addEventListener("click", () => {
        if (!window.AppSavedSearches) return;
        const presetMap = Object.fromEntries(LIVE_PRESETS.map((p) => [p.id, p.label]));
        const res = window.AppSavedSearches.saveSearchFromState(state, "", presetMap);
        state.savedSearches = res.list || [];
        if (res.ok) {
          showToast(`Đã lưu bộ lọc: ${res.entry.label}`);
        } else if (res.reason === "duplicate") {
          showToast(`Bộ lọc này đã có sẵn (${res.entry.label})`);
        }
        renderSavedSearchesBar(state.tab === "live" && state.view !== "kanban");
      });
    }

    if (dom.savedSearchesList) {
      dom.savedSearchesList.addEventListener("click", (e) => {
        const rmBtn = e.target.closest("[data-saved-search-remove]");
        if (rmBtn && window.AppSavedSearches) {
          state.savedSearches = window.AppSavedSearches.deleteSavedSearch(rmBtn.dataset.savedSearchRemove);
          showToast("Đã xóa bộ lọc đã lưu");
          renderSavedSearchesBar(state.tab === "live" && state.view !== "kanban");
          return;
        }
        const applyBtn = e.target.closest("[data-saved-search-apply]");
        if (applyBtn) {
          const entry = (state.savedSearches || []).find((x) => x.id === applyBtn.dataset.savedSearchApply);
          if (!entry) return;
          exitKanbanIfNeeded();
          state.tab = "live";
          const f = entry.filters || {};
          state.query = f.query || "";
          if (dom.searchInput) dom.searchInput.value = state.query;
          state.livePreset = f.livePreset || "all";
          state.liveSource = f.liveSource || null;
          state.liveRole = f.liveRole || null;
          state.vnFriendly = Boolean(f.vnFriendly);
          state.hideUsAuth = Boolean(f.hideUsAuth);
          state.onlyWithSalary = Boolean(f.onlyWithSalary);
          state.onlyNewSinceVisit = Boolean(f.onlyNewSinceVisit);
          state.maxAgeDays = Number(f.maxAgeDays) || 0;
          state.tags = Array.isArray(f.tags) ? [...f.tags] : [];
          state.limit = PAGE_SIZE;
          renderAll();
          showToast(`Đang áp dụng: ${entry.label}`);
        }
      });
    }

    if (dom.filterAgeSelect) {
      dom.filterAgeSelect.addEventListener("change", () => {
        state.maxAgeDays = Number(dom.filterAgeSelect.value || "0") || 0;
        state.limit = PAGE_SIZE;
        renderAll();
      });
    }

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

    if (dom.shareFilterBtn) {
      dom.shareFilterBtn.addEventListener("click", async () => {
        syncStateToUrl();
        await copyUrl(window.location.href);
        showToast("Đã sao chép link kèm bộ lọc hiện tại");
      });
    }

    if (dom.toastUndoBtn) {
      dom.toastUndoBtn.addEventListener("click", () => {
        const fn = activeToastUndo;
        activeToastUndo = null;
        clearTimeout(toastTimer);
        if (dom.toast) dom.toast.hidden = true;
        if (dom.toastUndoBtn) dom.toastUndoBtn.hidden = true;
        if (typeof fn === "function") fn();
      });
    }

    if (dom.shortcutsOpenBtn) {
      dom.shortcutsOpenBtn.addEventListener("click", openShortcutsModal);
    }
    if (dom.shortcutsCloseBtn) {
      dom.shortcutsCloseBtn.addEventListener("click", closeShortcutsModal);
    }
    if (dom.shortcutsBackdrop) {
      dom.shortcutsBackdrop.addEventListener("click", closeShortcutsModal);
    }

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
      if (!state.resourcesData) ensureResourcesLoaded();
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
      else if (type === "vnFriendly") state.vnFriendly = false;
      else if (type === "hideUsAuth") state.hideUsAuth = false;
      else if (type === "onlyWithSalary") state.onlyWithSalary = false;
      else if (type === "onlyNewSinceVisit") state.onlyNewSinceVisit = false;
      else if (type === "maxAgeDays") state.maxAgeDays = 0;
      else if (type === "unhideAll") {
        clearHiddenItems();
        return;
      }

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

    if (dom.reminderBannerList) {
      dom.reminderBannerList.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-reminder-id]");
        if (!chip) return;
        openDetailModal(chip.dataset.reminderId);
      });
    }
    if (dom.reminderDismissBtn) {
      dom.reminderDismissBtn.addEventListener("click", () => {
        state.reminderDismissed = true;
        if (dom.reminderBanner) dom.reminderBanner.hidden = true;
      });
    }
    if (dom.modalExportIcsBtn) {
      dom.modalExportIcsBtn.addEventListener("click", () => {
        if (!state.activeModalItemId) return;
        exportItemCalendarIcs(state.activeModalItemId);
      });
    }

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
      if (!state.resourcesData) ensureResourcesLoaded();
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
      if (!state.resourcesData) ensureResourcesLoaded();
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

    if (dom.addCustomJobBtn) {
      dom.addCustomJobBtn.addEventListener("click", openCustomJobModal);
    }
    if (dom.customJobCloseBtn) {
      dom.customJobCloseBtn.addEventListener("click", closeCustomJobModal);
    }
    if (dom.customJobCancelBtn) {
      dom.customJobCancelBtn.addEventListener("click", closeCustomJobModal);
    }
    if (dom.customJobBackdrop) {
      dom.customJobBackdrop.addEventListener("click", closeCustomJobModal);
    }
    if (dom.customJobForm) {
      dom.customJobForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const urlVal = dom.customJobUrl ? dom.customJobUrl.value.trim() : "";
        if (urlVal && !sanitizeHttpUrl(urlVal)) {
          showToast("URL phải bắt đầu bằng http:// hoặc https://");
          return;
        }
        const createdId = addCustomJob({
          title: dom.customJobTitle ? dom.customJobTitle.value : "",
          company: dom.customJobCompany ? dom.customJobCompany.value : "",
          stage: dom.customJobStage ? dom.customJobStage.value : "applied",
          url: urlVal,
          appliedAt: dom.customJobAppliedDate ? dom.customJobAppliedDate.value : "",
          deadline: dom.customJobDeadlineDate ? dom.customJobDeadlineDate.value : "",
          interviewDate: dom.customJobInterviewDate ? dom.customJobInterviewDate.value : "",
          note: dom.customJobNote ? dom.customJobNote.value : "",
        });
        if (createdId) {
          closeCustomJobModal();
          if (state.view !== "kanban") {
            applyView("kanban", false);
            if (state.tab === "live") state.livePreset = "saved";
            else state.resPreset = "saved";
            renderAll();
          }
        }
      });
    }

    function closeExportMenu() {
      if (!dom.exportMenuPanel || !dom.exportMenuBtn) return;
      dom.exportMenuPanel.hidden = true;
      dom.exportMenuBtn.setAttribute("aria-expanded", "false");
    }

    if (dom.exportMenuBtn && dom.exportMenuPanel) {
      dom.exportMenuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = !dom.exportMenuPanel.hidden;
        dom.exportMenuPanel.hidden = isOpen;
        dom.exportMenuBtn.setAttribute("aria-expanded", String(!isOpen));
      });
      document.addEventListener("click", (e) => {
        if (!dom.exportMenuPanel.hidden && !e.target.closest(".dropdown-wrap")) {
          closeExportMenu();
        }
      });
    }

    dom.exportMdBtn.addEventListener("click", () => {
      closeExportMenu();
      exportSaved("md");
    });
    dom.exportCsvBtn.addEventListener("click", () => {
      closeExportMenu();
      exportSaved("csv");
    });
    dom.exportJsonBtn.addEventListener("click", () => {
      closeExportMenu();
      exportSavedJson();
    });
    dom.importJsonBtn.addEventListener("click", () => {
      closeExportMenu();
      dom.importJsonInput.click();
    });

    if (dom.backToTopBtn) {
      let scrollTicking = false;
      window.addEventListener(
        "scroll",
        () => {
          if (scrollTicking) return;
          scrollTicking = true;
          requestAnimationFrame(() => {
            dom.backToTopBtn.hidden = window.scrollY < 480;
            scrollTicking = false;
          });
        },
        { passive: true }
      );
      dom.backToTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    let deferredPwaPrompt = null;
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      if (dom.pwaInstallBtn) dom.pwaInstallBtn.hidden = false;
    });
    if (dom.pwaInstallBtn) {
      dom.pwaInstallBtn.addEventListener("click", async () => {
        if (!deferredPwaPrompt) return;
        deferredPwaPrompt.prompt();
        try {
          await deferredPwaPrompt.userChoice;
        } catch (_) {}
        deferredPwaPrompt = null;
        dom.pwaInstallBtn.hidden = true;
      });
    }
    dom.importJsonInput.addEventListener("change", async () => {
      const file = dom.importJsonInput.files && dom.importJsonInput.files[0];
      await importSavedJson(file);
      dom.importJsonInput.value = "";
    });

    dom.resultsContainer.addEventListener("click", (e) => {
      const suggestBtn = e.target.closest("[data-kanban-suggest]");
      if (suggestBtn) {
        const kind = suggestBtn.dataset.kanbanSuggest;
        if (kind === "custom") {
          openCustomJobModal();
          return;
        }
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
          if (!state.resourcesData) ensureResourcesLoaded();
        } else if (kind === "clear") {
          state.query = "";
          state.tags = [];
          dom.searchInput.value = "";
        }
        state.limit = PAGE_SIZE;
        renderAll();
        return;
      }

      const visitLink = e.target.closest("[data-visit-id]");
      if (visitLink) {
        markItemVisited(visitLink.dataset.visitId);
        return;
      }

      const actionEl = e.target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.dataset.action;
      if (action === "kanban-stage") return;
      if (action === "tag-filter") {
        const tag = actionEl.dataset.tag;
        if (tag) {
          state.tags = state.tags.includes(tag)
            ? state.tags.filter((t) => t !== tag)
            : [...state.tags, tag];
          state.limit = PAGE_SIZE;
          renderAll();
        }
        return;
      }
      const itemId = actionEl.dataset.id;
      if (action === "hide") {
        toggleHideItem(itemId);
        return;
      }
      if (action === "kanban-step") {
        const nextStage = actionEl.dataset.targetStage;
        if (itemId && nextStage) {
          updateItemStage(itemId, nextStage);
        }
        return;
      }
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

    if (dom.emptyQuickSuggestions) {
      dom.emptyQuickSuggestions.addEventListener("click", (e) => {
        const chip = e.target.closest("[data-quick-query]");
        if (!chip) return;
        const q = chip.dataset.quickQuery || "";
        resetCurrentTabFilters();
        state.query = q;
        dom.searchInput.value = q;
        renderAll();
      });
    }

    if (dom.modalHideBtn) {
      dom.modalHideBtn.addEventListener("click", () => {
        if (!state.activeModalItemId) return;
        const targetId = state.activeModalItemId;
        state.activeModalItemId = null;
        closeDetailModal();
        toggleHideItem(targetId);
      });
    }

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
        const shouldClearLocal =
          getSavedCountTotal() > 0 &&
          window.confirm(
            "Đã đăng xuất khỏi Cloud. Bạn có muốn xóa danh sách Kanban & ghi chú lưu tạm trên trình duyệt này không? (Chọn OK nếu đang dùng máy chung)"
          );
        if (shouldClearLocal) {
          state.savedMap = {};
          persistSavedMap();
          try {
            localStorage.removeItem(STORAGE_LAST_UID_KEY);
          } catch (_) {}
          renderAll();
        }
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
      const regions = Array.from(dom.alertPrefsForm.querySelectorAll('input[name="alert-region"]:checked')).map(
        (el) => el.value
      );
      dom.alertSaveBtn.disabled = true;
      setAuthMsg(dom.alertSaveMsg, "Đang lưu cài đặt...", false);
      try {
        const savedRes = await window.CloudSync.saveAlertSubscription({
          enabled: dom.alertEnabledCheckbox.checked,
          levels,
          roles,
          regions,
          keywords: dom.alertKeywordsInput.value,
        });
        const msg = savedRes.legacySchema
          ? "Đã lưu cài đặt email (chạy lại supabase/schema.sql để bật lọc Khu vực trên Cloud)."
          : "Đã lưu cài đặt thông báo email lúc 07:00 sáng.";
        setAuthMsg(dom.alertSaveMsg, msg, false);
        showToast("Đã lưu cài đặt thông báo email");
      } catch (err) {
        setAuthMsg(dom.alertSaveMsg, err?.message || "Lưu cài đặt thất bại.", true);
      } finally {
        dom.alertSaveBtn.disabled = false;
      }
    });

    dom.modalBookmarkBtn.addEventListener("click", () => {
      if (!state.activeModalItemId) return;
      const targetId = state.activeModalItemId;
      if (isItemSaved(targetId)) {
        const removed = removeSavedItem(targetId, false);
        if (removed) {
          state.activeModalItemId = null;
          closeDetailModal();
        }
        return;
      }
      toggleBookmark(targetId);
      const saved = isItemSaved(targetId);
      state.activeModalStage = getSavedEntry(targetId)?.status || "interested";
      renderModalStagePills(state.activeModalStage);
      dom.modalBookmarkBtn.textContent = saved ? "Xóa khỏi theo dõi" : "Lưu mục này";
      dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    });

    dom.modalCopyBtn.addEventListener("click", () => {
      if (!state.activeModalItemId) return;
      const found = findItemById(state.activeModalItemId);
      if (found && found.item.url) copyUrl(found.item.url);
    });

    dom.modalStagePills.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-stage]");
      if (!pill || !state.activeModalItemId) return;
      const nextStage = pill.dataset.stage;
      state.activeModalStage = nextStage;
      if (nextStage === "applied" && dom.modalAppliedDate && !dom.modalAppliedDate.value) {
        dom.modalAppliedDate.value = todayIsoDate();
      }
      renderModalStagePills(nextStage);
      updateItemMeta(
        state.activeModalItemId,
        nextStage,
        dom.modalNoteInput.value,
        false,
        getModalDateValues()
      );
      const saved = isItemSaved(state.activeModalItemId);
      dom.modalBookmarkBtn.textContent = saved ? "Xóa khỏi theo dõi" : "Lưu mục này";
      dom.modalBookmarkBtn.classList.toggle("is-active", saved);
    });

    [dom.modalAppliedDate, dom.modalDeadlineDate, dom.modalInterviewDate].forEach((inputEl) => {
      if (!inputEl) return;
      inputEl.addEventListener("change", () => {
        if (!state.activeModalItemId) return;
        updateModalIcsVisibility();
        updateItemMeta(
          state.activeModalItemId,
          state.activeModalStage,
          dom.modalNoteInput.value,
          false,
          getModalDateValues()
        );
        const saved = isItemSaved(state.activeModalItemId);
        dom.modalBookmarkBtn.textContent = saved ? "Xóa khỏi theo dõi" : "Lưu mục này";
        dom.modalBookmarkBtn.classList.toggle("is-active", saved);
        if (dom.modalSaveStatus) {
          dom.modalSaveStatus.textContent = "Đã lưu lịch trình";
        }
      });
    });

    if (dom.modalChecklistItems) {
      dom.modalChecklistItems.addEventListener("change", () => {
        if (!state.activeModalItemId) return;
        const checked = Array.from(
          dom.modalChecklistItems.querySelectorAll('input[data-checklist-id]:checked')
        ).map((el) => el.dataset.checklistId);
        renderModalChecklist(checked);
        updateItemMeta(
          state.activeModalItemId,
          state.activeModalStage,
          dom.modalNoteInput.value,
          false,
          { ...getModalDateValues(), checklist: checked }
        );
        const saved = isItemSaved(state.activeModalItemId);
        dom.modalBookmarkBtn.textContent = saved ? "Xóa khỏi theo dõi" : "Lưu mục này";
        dom.modalBookmarkBtn.classList.toggle("is-active", saved);
      });
    }

    if (dom.modalEmailLangVi) {
      dom.modalEmailLangVi.addEventListener("click", () => {
        state.emailTemplateLang = "vi";
        const found = state.activeModalItemId ? findItemById(state.activeModalItemId) : null;
        if (found) renderModalEmailTemplate(found.item);
      });
    }

    if (dom.modalEmailLangEn) {
      dom.modalEmailLangEn.addEventListener("click", () => {
        state.emailTemplateLang = "en";
        const found = state.activeModalItemId ? findItemById(state.activeModalItemId) : null;
        if (found) renderModalEmailTemplate(found.item);
      });
    }

    if (dom.modalEmailCopyBtn) {
      dom.modalEmailCopyBtn.addEventListener("click", async () => {
        const text = dom.modalEmailPreview ? dom.modalEmailPreview.value : "";
        if (!text) return;
        await copyUrl(text);
        showToast("Đã sao chép mẫu thư ứng tuyển");
      });
    }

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
          state.activeModalStage,
          dom.modalNoteInput.value,
          true,
          getModalDateValues()
        );
        const saved = isItemSaved(state.activeModalItemId);
        dom.modalBookmarkBtn.textContent = saved ? "Xóa khỏi theo dõi" : "Lưu mục này";
        dom.modalBookmarkBtn.classList.toggle("is-active", saved);
        if (dom.modalSaveStatus) {
          dom.modalSaveStatus.textContent = "Đã lưu ghi chú";
        }
      }, 250);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        if (dom.shortcutsModal && !dom.shortcutsModal.hidden) {
          trapFocusInModal(dom.shortcutsModal, e);
          return;
        }
        if (dom.insightsModal && !dom.insightsModal.hidden) {
          trapFocusInModal(dom.insightsModal, e);
          return;
        }
        if (dom.customJobModal && !dom.customJobModal.hidden) {
          trapFocusInModal(dom.customJobModal, e);
          return;
        }
        if (dom.authModal && !dom.authModal.hidden) {
          trapFocusInModal(dom.authModal, e);
          return;
        }
        if (!dom.detailModal.hidden) {
          trapFocusInModal(dom.detailModal, e);
          return;
        }
      }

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

      if (e.key === "?" && !isTyping && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        if (dom.shortcutsModal && !dom.shortcutsModal.hidden) closeShortcutsModal();
        else openShortcutsModal();
        return;
      }

      if (
        e.key.toLowerCase() === "k" &&
        !isTyping &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !hasAnyModalOpen()
      ) {
        e.preventDefault();
        dom.headerSavedBtn.click();
        return;
      }

      if (e.key === "Escape") {
        if (dom.shortcutsModal && !dom.shortcutsModal.hidden) {
          closeShortcutsModal();
          return;
        }
        if (dom.insightsModal && !dom.insightsModal.hidden) {
          closeInsightsModal();
          return;
        }
        if (dom.customJobModal && !dom.customJobModal.hidden) {
          closeCustomJobModal();
          return;
        }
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

  /* -------- Lazy Dataset Loader, PWA & Bootstrap -------- */

  let resourcesLoadPromise = null;

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Không tải được ${src}`));
      document.head.appendChild(script);
    });
  }

  async function ensureResourcesLoaded() {
    if (state.resourcesData) return state.resourcesData;
    if (resourcesLoadPromise) return resourcesLoadPromise;

    state.resourcesLoading = true;
    resourcesLoadPromise = (async () => {
      let resourcesData = window.AWESOME_REMOTE_DATA || null;
      if (!resourcesData && window.location.protocol !== "file:") {
        try {
          const resp = await fetch("./data.json");
          if (resp.ok) resourcesData = await resp.json();
        } catch (_) {}
      }
      if (!resourcesData) {
        try {
          await loadScriptOnce("./data.js");
          resourcesData = window.AWESOME_REMOTE_DATA || null;
        } catch (_) {}
      }
      state.resourcesData = resourcesData;
      state.resourcesLoading = false;
      if (resourcesData) {
        migrateLegacySavedIds();
      }
      renderAll();
      return resourcesData;
    })();

    return resourcesLoadPromise;
  }

  async function loadLiveDataset() {
    let liveData = window.LIVE_JOBS_DATA || null;
    if (!liveData && window.location.protocol !== "file:") {
      try {
        const resp = await fetch("./live_jobs.json");
        if (resp.ok) liveData = await resp.json();
      } catch (_) {}
    }
    return liveData;
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const isSecure =
      window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecure) return;
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }

  async function init() {
    cacheDom();
    loadPreferences();
    if (window.AppSavedSearches) {
      const tracker = window.AppSavedSearches.initLastVisitTracker();
      state.newCutoffTs = tracker.newCutoffTs;
      state.savedSearches = window.AppSavedSearches.loadSavedSearches();
    }
    readStateFromUrl();

    state.liveData = await loadLiveDataset();
    if (!state.liveData || !state.liveData.jobs || state.liveData.jobs.length === 0) {
      state.tab = "resources";
      state.sort = "relevance";
    }

    const needResourcesImmediately = state.tab === "resources" || state.view === "kanban";
    if (needResourcesImmediately) {
      await ensureResourcesLoaded();
    }

    migrateLegacySavedIds();

    dom.searchInput.value = state.query;
    applyView(state.view, false);
    if (window.innerWidth <= 768 && state.tags.length === 0 && dom.tagBarToggle && dom.tagBarBody) {
      dom.tagBarToggle.setAttribute("aria-expanded", "false");
      dom.tagBarBody.hidden = true;
    }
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
    registerServiceWorker();

    // Background lazy-load resources dataset after first paint so tab counts & stats populate seamlessly
    if (!state.resourcesData) {
      const idleCb = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
      idleCb(() => {
        ensureResourcesLoaded().catch(() => {});
      });
    }

    if (state.pendingOpenAlerts) {
      state.pendingOpenAlerts = false;
      openAuthModal();
    }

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
            try {
              const prevUid = localStorage.getItem(STORAGE_LAST_UID_KEY);
              if (prevUid && prevUid !== user.id) {
                // Prevent cross-account Kanban mixing when switching users on a shared browser
                state.savedMap = {};
                persistSavedMap();
              }
              localStorage.setItem(STORAGE_LAST_UID_KEY, user.id);
            } catch (_) {}

            window.CloudSync.syncNow(state.savedMap).catch(() => {});
            if (dom.authModal && !dom.authModal.hidden) {
              refreshAlertPrefsForm();
            }
          }
        },
        onRemoteDataMerged: (mergedMap) => {
          state.savedMap = mergedMap || {};
          migrateLegacySavedIds();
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
