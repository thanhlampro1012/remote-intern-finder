(function () {
  "use strict";

  const PAGE_SIZE = 36;
  const PER_RUBRIC = 8;
  const STORAGE_SAVED_KEY = "arj_saved_v1";
  const STORAGE_THEME_KEY = "arj_theme_v1";
  const STORAGE_VIEW_KEY = "arj_view_v1";
  const STORAGE_LAST_UID_KEY = "arj_last_uid_v1";
  const STORAGE_VISITED_KEY = "arj_visited_v1";
  const STORAGE_HIDDEN_KEY = "arj_hidden_v1";
  const DEFAULT_REPO_URL = "https://github.com/thanhlampro1012/remote-intern-finder";

  const Ad = window.AppAdText;
  const Steps = window.AppNextSteps;

  const RESOURCE_GROUPS = [
    { id: "vn_apac", title: "Chương trình thực tập ở Việt Nam và châu Á", categories: ["Vietnam & APAC Tech Internships"] },
    {
      id: "student_fullstack",
      title: "Thực tập, mã nguồn mở và luyện phỏng vấn",
      categories: ["Internships & Open Source Programs", "Fullstack & Interview Prep (SV)"],
    },
    { id: "jobs", title: "Trang đăng và gom tin tuyển", categories: ["Job boards", "Job boards aggregators"] },
    { id: "companies", title: "Công ty làm việc từ xa", categories: ['Companies with "remote DNA"'] },
    { id: "tools", title: "Công cụ làm việc từ xa", categories: ["Tools"] },
    {
      id: "learn",
      title: "Đọc, nghe và chuẩn bị phỏng vấn",
      categories: ["Articles & Posts", "Videos", "Books", "Interviewing", "Podcasts", "Newsletters"],
    },
    {
      id: "life",
      title: "Chỗ ở, cộng đồng, thuế và những thứ khác",
      categories: ["Housing", "Relocation Incentives", "Events", "Conferences", "Communities", "Q&A", "Law & Finance", "Humor", "Others"],
    },
  ];

  const CATEGORY_NAMES = {
    "Vietnam & APAC Tech Internships": "Thực tập ở Việt Nam và châu Á",
    "Internships & Open Source Programs": "Thực tập và mã nguồn mở quốc tế",
    "Fullstack & Interview Prep (SV)": "Lộ trình học, luyện phỏng vấn",
    "Articles & Posts": "Bài viết",
    Videos: "Video",
    Books: "Sách",
    Humor: "Cho vui",
    "Job boards": "Trang đăng tin tuyển",
    "Job boards aggregators": "Trang gom tin từ nhiều nơi",
    Housing: "Chỗ ở",
    "Relocation Incentives": "Nơi trả tiền để bạn chuyển đến",
    Interviewing: "Phỏng vấn",
    Events: "Sự kiện",
    Newsletters: "Bản tin qua email",
    Podcasts: "Podcast",
    'Companies with "remote DNA"': "Công ty làm việc từ xa",
    "Q&A": "Hỏi đáp",
    Communities: "Cộng đồng",
    Conferences: "Hội nghị",
    Tools: "Công cụ",
    "Law & Finance": "Luật và thuế",
    Others: "Khác",
  };

  const SOURCE_NAMES = {
    "Vietnam/APAC ATS": "trang tuyển của công ty ở Việt Nam, châu Á",
    "Remote-First ATS": "trang tuyển của công ty làm từ xa",
    SimplifyJobs: "Simplify, thực tập",
    SimplifyNewGrad: "Simplify, mới ra trường",
    WorkingNomads: "Working Nomads",
    RemoteOK: "Remote OK",
    WeWorkRemotely: "We Work Remotely",
  };

  const TAG_NAMES = {
    "AI/ML/Data": "AI, dữ liệu", "DevOps/Cloud": "DevOps, cloud", "SQL/Database": "SQL", "JavaScript/TS": "JavaScript, TypeScript",
    "Java/Kotlin": "Java, Kotlin", "Vue/Angular": "Vue, Angular", "Ruby/Rails": "Ruby", "PHP/WordPress": "PHP, WordPress", "C#/.NET": "C#, .NET",
    "Web3/Crypto": "Web3", Security: "Bảo mật", "Design/UX": "Thiết kế", "Open Source": "Mã nguồn mở", "Intern/Junior": "Thực tập, mới ra trường",
    Vietnam: "Việt Nam", "100% Remote": "Hoàn toàn từ xa", Async: "Không cần cùng giờ", Worldwide: "Khắp nơi", "US/North America": "Bắc Mỹ",
    "Europe/UK": "Châu Âu", "Asia/APAC": "Châu Á", LATAM: "Mỹ Latinh", "Freelance/Contract": "Làm tự do, hợp đồng", "4-Day Week": "Tuần bốn ngày",
    "No Login/Free": "Không cần tài khoản",
  };
  // Những thẻ này trùng với ô chọn mảng và nơi làm trong câu tìm việc.
  const NOT_TECH_TAGS = new Set(["Intern", "Junior", "Worldwide", "APAC", "Vietnam", "Fullstack", "Mobile", "AI/ML/Data", "DevOps/Cloud"]);

  const STATUS_LABELS = {
    none: "Chưa xếp",
    interested: "Muốn nộp",
    applied: "Đã nộp",
    interview: "Phỏng vấn",
    offer: "Được nhận",
    ignored: "Thôi, không nộp",
  };

  const KANBAN_STAGES = ["interested", "applied", "interview", "offer"];
  const DRAWER_STAGE_ORDER = ["interested", "applied", "interview", "offer", "ignored", "none"];
  const STAGE_EMPTY = {
    interested: "Khoanh một tin, nó sẽ nằm ở đây.",
    applied: "Nộp xong thì chuyển tin sang cột này.",
    interview: "Có hẹn phỏng vấn thì dán vào đây.",
    offer: "Chỗ này để dành cho tin vui.",
  };

  const INTERVIEW_CHECKLIST_ITEMS = [
    { id: "jd", label: "Đọc kỹ tin, đánh dấu chỗ mình đáp ứng được" },
    { id: "cv", label: "Sửa CV cho đúng vị trí này" },
    { id: "company", label: "Dùng thử sản phẩm, đọc blog của công ty" },
    { id: "questions", label: "Nghĩ ba câu muốn hỏi lại họ" },
    { id: "thankyou", label: "Gửi thư cảm ơn" },
  ];
  const VALID_CHECKLIST_IDS = new Set(INTERVIEW_CHECKLIST_ITEMS.map((x) => x.id));

  const state = {
    resourcesData: null,
    liveData: null,
    tab: "live",
    query: "",
    liveLevel: "any",
    livePlace: "any",
    liveSource: null,
    liveRole: null,
    flat: false,
    hideUsAuth: false,
    onlyWithSalary: false,
    onlyNewSinceVisit: false,
    newCutoffTs: 0,
    savedSearches: [],
    maxAgeDays: 0,
    resPreset: "all",
    resCategory: null,
    resSubcategory: null,
    hideDeadLinks: true,
    onlyWithDesc: false,
    tags: [],
    showAllTags: false,
    sort: "newest",
    view: "grid",
    lastBrowseView: "grid",
    limit: PAGE_SIZE,
    savedMap: {},
    visitedSet: new Set(),
    hiddenSet: new Set(),
    activeModalItemId: null,
    activeModalStage: "none",
    draggedItemId: null,
    freshId: null,
    resourcesLoading: false,
    pendingOpenAlerts: false,
    authReturn: false,
    reminderDismissed: false,
    letterKind: "apply",
    letterLang: "vi",
  };

  const dom = {};

  function cacheDom() {
    for (const el of document.querySelectorAll("[id]")) {
      dom[el.id.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase())] = el;
    }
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

    // theme.js đã chọn giao diện trước khi vẽ trang.
    applyTheme(document.documentElement.getAttribute("data-theme") || "light", false);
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
      showToast("Tin này đã hiện lại");
      renderAll();
      return;
    }

    state.hiddenSet.add(itemId);
    try {
      localStorage.setItem(STORAGE_HIDDEN_KEY, JSON.stringify(Array.from(state.hiddenSet)));
    } catch (_) {}
    renderAll();
    showToast("Đã bỏ qua, tin này sẽ không hiện nữa", () => {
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
    showToast("Các tin đã bỏ qua hiện lại hết");
    renderAll();
  }

  function applyTheme(theme, persist) {
    const isDark = theme === "dark-dimmed";
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]').setAttribute("content", isDark ? "#16181a" : "#e6e8e5");
    setText(dom.themeToggleBtn, isDark ? "Đọc ban ngày" : "Đọc ban đêm");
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
    dom.viewGridBtn.setAttribute("aria-pressed", String(nextView === "grid"));
    dom.viewListBtn.setAttribute("aria-pressed", String(nextView === "list"));
    if (persist && (nextView === "grid" || nextView === "list")) {
      try {
        localStorage.setItem(STORAGE_VIEW_KEY, nextView);
      } catch (_) {}
    }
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
          category: kind === "resources" ? snap.company || "" : kind === "custom" ? "Tự nhập" : "",
          domain: extractDomainSafe(safeUrl),
          description:
            kind === "custom"
              ? ""
              : "Tin này không còn trong danh sách hôm nay. Có thể nơi tuyển đã đóng, mở tin gốc để chắc.",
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
        "Tin này đang có ghi chú hoặc ngày tháng bạn đã ghi. Vẫn gỡ khỏi sổ?"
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
    showToast("Đã gỡ khỏi sổ", () => {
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
    state.freshId = itemId;
    showToast("Đã khoanh, tin nằm trong sổ dán");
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

  function stageToast(stage) {
    if (stage === "applied") return `Đã ghi là nộp rồi. ${Steps.FOLLOW_UP_AFTER_DAYS} ngày nữa chưa có tin, sổ sẽ nhắc bạn hỏi lại`;
    if (stage === "interview") return "Có hẹn phỏng vấn rồi, nhớ ghi ngày để được nhắc";
    if (stage === "offer") return "Được nhận rồi. Chúc mừng bạn!";
    return `Đã chuyển sang “${STATUS_LABELS[stage]}”`;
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
    state.freshId = itemId;
    showToast(stageToast(stage));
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
    showToast(`Đã dán ${title} vào sổ`);
    renderAll();
    return itemId;
  }

  /* -------- URL State Sync -------- */

  /* -------- Địa chỉ trang mang theo bộ lọc -------- */

  // Bộ lọc của bản cũ (một "preset" duy nhất) được đổi sang cặp cấp bậc và nơi làm.
  function readOldPreset(presetId, vnFriendly) {
    const out = {};
    if (presetId === "intern") out.liveLevel = "intern";
    else if (presetId === "junior") out.liveLevel = "early";
    else if (presetId === "fullstack") out.liveRole = "Fullstack";
    else if (presetId === "vietnam") out.livePlace = "vietnam";
    else if (presetId === "worldwide_apac") out.livePlace = "vnok";
    if (vnFriendly && !out.livePlace) out.livePlace = "vnok";
    return out;
  }

  function readStateFromUrl() {
    const isFile = window.location.protocol === "file:";
    const raw = isFile
      ? window.location.hash.startsWith("#?") ? window.location.hash.slice(1) : ""
      : window.location.search;
    if (!raw) return;
    const params = new URLSearchParams(raw);
    const tabParam = params.get("tab");
    if (tabParam === "live" || tabParam === "resources") state.tab = tabParam;
    state.query = params.get("q") || "";
    if (state.tab === "live") {
      Object.assign(state, readOldPreset(params.get("preset"), params.get("vn") === "1"));
      if (Ad.LEVELS.includes(params.get("level"))) state.liveLevel = params.get("level");
      if (Ad.PLACES.includes(params.get("place"))) state.livePlace = params.get("place");
      state.liveSource = params.get("source") || null;
      state.liveRole = params.get("role") || state.liveRole;
      state.flat = params.get("all") === "1";
      state.hideUsAuth = params.get("nous") === "1";
      state.onlyWithSalary = params.get("sal") === "1";
      state.onlyNewSinceVisit = params.get("new") === "1";
      const ageVal = Number(params.get("age") || "0");
      state.maxAgeDays = [1, 7, 30].includes(ageVal) ? ageVal : 0;
    } else {
      const preset = params.get("preset");
      state.resPreset = RESOURCE_GROUPS.some((g) => g.id === preset) ? preset : "all";
      state.resCategory = params.get("cat") || null;
      state.resSubcategory = params.get("sub") || null;
      state.flat = params.get("all") === "1";
      state.onlyWithDesc = params.get("desc") === "1";
      if (params.get("dead") === "0") state.hideDeadLinks = false;
    }
    const tagsParam = params.get("tags");
    state.tags = tagsParam ? tagsParam.split(",").filter(Boolean) : [];
    const sortParam = params.get("sort");
    if (sortParam && ["newest", "relevance", "order", "az", "za"].includes(sortParam)) state.sort = sortParam;
    const viewParam = params.get("view");
    if (viewParam === "kanban" || params.get("preset") === "saved") {
      state.view = "kanban";
    } else if (viewParam === "grid" || viewParam === "list") {
      state.view = viewParam;
      state.lastBrowseView = viewParam;
    }
    if (params.get("open") === "alerts") state.pendingOpenAlerts = true;
  }

  function syncStateToUrl() {
    // Vừa bấm đường dẫn đăng nhập trong email: địa chỉ đang mang mã đăng nhập, chưa được ghi đè.
    if (state.authReturn) return;
    const params = new URLSearchParams();
    params.set("tab", state.tab);
    if (state.query.trim()) params.set("q", state.query.trim());
    if (state.tab === "live") {
      if (state.liveLevel !== "any") params.set("level", state.liveLevel);
      if (state.livePlace !== "any") params.set("place", state.livePlace);
      if (state.liveSource) params.set("source", state.liveSource);
      if (state.liveRole) params.set("role", state.liveRole);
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
    if (state.flat) params.set("all", "1");
    if (state.tags.length > 0) params.set("tags", state.tags.join(","));
    if (state.sort !== (state.tab === "live" ? "newest" : "relevance")) params.set("sort", state.sort);
    if (state.view === "kanban") params.set("view", "kanban");

    const qs = params.toString();
    try {
      if (window.location.protocol === "file:") {
        const nextHash = qs ? `#?${qs}` : "";
        if (window.location.hash !== nextHash) history.replaceState(null, "", nextHash || window.location.pathname);
      } else {
        history.replaceState(null, "", qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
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

  function formatUpdatedTime(isoStr) {
    if (!isoStr) return "";
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toLocaleDateString("vi-VN", { day: "numeric", month: "numeric", year: "numeric" });
  }

  function scoreItem(item, terms, isLive) {
    if (!terms.length) return 1;
    const titleFolded = foldVi(item.title);
    const descFolded = foldVi(item.description || "");
    const domainFolded = foldVi(item.domain || "");
    const extraFolded = foldVi(
      isLive
        ? `${item.company || ""} ${item.location || ""} ${item.level || ""} ${item.roleFocus || ""} ${item.source || ""} ${item.workAuth || ""} ${Ad.reach(item).text} ${Ad.levelName(item.level)}`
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

  /* -------- Lọc -------- */

  function isNewJob(job) {
    return window.AppSavedSearches.isJobNew(job, state.newCutoffTs);
  }

  // skip: tên các điều kiện tạm bỏ qua khi đếm số tin cho chính điều kiện đó.
  function matchesLiveFilters(job, skip) {
    const s = skip || {};
    if (state.hiddenSet.has(job.id)) return false;
    if (!s.level && !Ad.matchesLevel(job, state.liveLevel)) return false;
    if (!s.place && !Ad.matchesPlace(job, state.livePlace)) return false;
    if (!s.role && state.liveRole && job.roleFocus !== state.liveRole) return false;
    if (!s.source && state.liveSource && job.source !== state.liveSource) return false;
    if (state.hideUsAuth && job.workAuth) return false;
    if (state.onlyWithSalary && !(job.salary && job.salary.trim())) return false;
    if (state.onlyNewSinceVisit && !isNewJob(job)) return false;
    if (state.maxAgeDays > 0) {
      const nowSec = Math.floor(Date.now() / 1000);
      if (!job.publishedTs || nowSec - job.publishedTs > state.maxAgeDays * 86400) return false;
    }
    if (!s.tags && !state.tags.every((tag) => (job.tags || []).includes(tag))) return false;
    return true;
  }

  function matchesResourceFilters(item, skip) {
    const s = skip || {};
    if (state.hiddenSet.has(item.id)) return false;
    if (state.hideDeadLinks && item.linkStatus === "dead") return false;
    if (state.onlyWithDesc && !item.description) return false;
    if (!s.tags && !state.tags.every((tag) => (item.tags || []).includes(tag))) return false;
    if (!s.category) {
      if (state.resCategory) {
        if (item.category !== state.resCategory) return false;
        if (state.resSubcategory && item.subcategory !== state.resSubcategory) return false;
      } else if (state.resPreset !== "all") {
        const group = RESOURCE_GROUPS.find((x) => x.id === state.resPreset);
        if (group && !group.categories.includes(item.category)) return false;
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
      if (!(isLive ? matchesLiveFilters(item) : matchesResourceFilters(item))) continue;
      const score = scoreItem(item, terms, isLive);
      if (score > 0) matched.push({ item, score });
    }
    matched.sort((a, b) => {
      if (state.sort === "newest" && isLive) {
        return (b.item.publishedTs || 0) - (a.item.publishedTs || 0) || a.item.order - b.item.order;
      }
      if (state.sort === "relevance" && terms.length > 0 && b.score !== a.score) return b.score - a.score;
      if (state.sort === "az") return a.item.title.localeCompare(b.item.title, "en", { sensitivity: "base" });
      if (state.sort === "za") return b.item.title.localeCompare(a.item.title, "en", { sensitivity: "base" });
      return a.item.order - b.item.order;
    });
    return matched.map((m) => m.item);
  }

  function hasAnyFilter() {
    const shared = Boolean(state.query.trim() || state.tags.length || state.flat);
    if (state.tab === "live") {
      return Boolean(
        shared || state.liveLevel !== "any" || state.livePlace !== "any" || state.liveRole || state.liveSource ||
          state.hideUsAuth || state.onlyWithSalary || state.onlyNewSinceVisit || state.maxAgeDays > 0
      );
    }
    return Boolean(shared || state.resPreset !== "all" || state.resCategory || state.onlyWithDesc || !state.hideDeadLinks);
  }

  function isFrontPage() {
    return state.view === "grid" && !hasAnyFilter() && state.sort === (state.tab === "live" ? "newest" : "relevance");
  }

  /* -------- Vẽ măng sét, câu tìm việc, mục lục -------- */

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function setCurrent(btn, on) {
    if (on) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  }

  function sourceName(name) {
    return SOURCE_NAMES[name] || name;
  }

  function tagName(tag) {
    return TAG_NAMES[tag] || tag;
  }

  function categoryName(name) {
    return CATEGORY_NAMES[name] || name || "";
  }

  function renderMasthead() {
    const live = state.liveData;
    setText(dom.tabLiveCount, String(live ? live.totalJobs : 0));
    setText(dom.tabResourcesCount, state.resourcesData ? String(state.resourcesData.totalItems) : "");
    setText(dom.savedCountBadge, String(getSavedCountTotal()));
    const onBook = state.view === "kanban";
    setCurrent(dom.tabLiveBtn, !onBook && state.tab === "live");
    setCurrent(dom.tabResourcesBtn, !onBook && state.tab === "resources");
    setCurrent(dom.headerSavedBtn, onBook);
    const dt = live?.fetchedAt ? new Date(live.fetchedAt) : null;
    if (dt && !Number.isNaN(dt.getTime())) {
      const day = dt.toLocaleDateString("vi-VN", { weekday: "long" });
      setText(dom.issueDate, `Số ra ${day.charAt(0).toLowerCase()}${day.slice(1)}, ${formatUpdatedTime(state.liveData.fetchedAt)}`);
    }
    if (dom.dataFreshnessBadge) {
      const freshness = window.AppTrust?.getDataFreshness?.(live?.fetchedAt);
      if (freshness && freshness.level !== "unknown") {
        dom.dataFreshnessBadge.hidden = false;
        dom.dataFreshnessBadge.className = `freshness-badge is-${freshness.level}`;
        dom.dataFreshnessBadge.title = freshness.title || "";
        dom.dataFreshnessBadge.dataset.freshnessLevel = freshness.level;
        setText(dom.dataFreshnessBadge, freshness.label);
      } else {
        dom.dataFreshnessBadge.hidden = true;
      }
    }
  }

  function fitSelect(sel) {
    if (CSS.supports("field-sizing", "content")) return;
    const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font:${getComputedStyle(sel).font}`;
    probe.textContent = sel.selectedOptions[0]?.textContent || "";
    document.body.appendChild(probe);
    sel.style.width = `${Math.ceil(probe.offsetWidth) + 30}px`;
    probe.remove();
  }

  function fillSelect(sel, options, value) {
    const html = options
      .map((o) => (o.group ? `<optgroup label="${escapeHtml(o.group)}">${o.items.map(optionHtml).join("")}</optgroup>` : optionHtml(o)))
      .join("");
    if (sel.dataset.html !== html) {
      sel.innerHTML = html;
      sel.dataset.html = html;
    }
    sel.value = value;
    if (sel.selectedIndex < 0) sel.selectedIndex = 0;
  }
  function optionHtml(o) {
    return `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`;
  }

  function renderAsk() {
    const isLive = state.tab === "live";
    dom.askLive.hidden = !isLive;
    dom.askRes.hidden = isLive;
    if (isLive) {
      dom.askLevel.value = state.liveLevel;
      dom.askPlace.value = state.livePlace;
      dom.filterAgeSelect.value = String(state.maxAgeDays);
      const roles = (state.liveData?.roles || []).map((r) => ({ value: r.name, label: Ad.roleName(r.name) }));
      fillSelect(dom.askRole, [{ value: "", label: "nào cũng được" }, ...roles], state.liveRole || "");
      const sources = (state.liveData?.sources || []).map((s) => ({ value: s.name, label: sourceName(s.name) }));
      fillSelect(dom.askSource, [{ value: "", label: "mọi nguồn" }, ...sources], state.liveSource || "");
      [dom.askLevel, dom.askRole, dom.askPlace, dom.filterAgeSelect].forEach(fitSelect);
    } else {
      const options = [{ value: "", label: "nào cũng được" }];
      options.push({ group: "Nhóm", items: RESOURCE_GROUPS.map((g) => ({ value: `g:${g.id}`, label: g.title })) });
      for (const cat of state.resourcesData?.categories || []) {
        const items = [{ value: `c:${cat.name}`, label: categoryName(cat.name) }];
        for (const sub of cat.subcategories || []) items.push({ value: `s:${cat.name}\n${sub.name}`, label: sub.name });
        options.push(items.length > 1 ? { group: categoryName(cat.name), items } : items[0]);
      }
      const value = state.resSubcategory
        ? `s:${state.resCategory}\n${state.resSubcategory}`
        : state.resCategory ? `c:${state.resCategory}` : state.resPreset !== "all" ? `g:${state.resPreset}` : "";
      fillSelect(dom.askCategory, options, value);
      fitSelect(dom.askCategory);
    }

    dom.wrapOnlyNew.hidden = !isLive;
    dom.wrapHasSalary.hidden = !isLive;
    dom.wrapHideUsAuth.hidden = !isLive;
    dom.wrapSource.hidden = !isLive;
    dom.wrapHideDead.hidden = isLive;
    dom.wrapOnlyDesc.hidden = isLive;
    dom.filterOnlyNew.checked = state.onlyNewSinceVisit;
    dom.filterHasSalary.checked = state.onlyWithSalary;
    dom.filterHideUsAuth.checked = state.hideUsAuth;
    dom.hideDeadLinks.checked = state.hideDeadLinks;
    dom.onlyWithDesc.checked = state.onlyWithDesc;
    if (isLive) {
      const fresh = (state.liveData?.jobs || []).filter(isNewJob).length;
      setText(dom.newJobsCountBadge, `(${fresh} tin)`);
      dom.wrapOnlyNew.hidden = fresh === 0 && !state.onlyNewSinceVisit;
    }

    const searches = window.AppSavedSearches;
    dom.saveSearchBtn.hidden = !(isLive && searches.hasActiveLiveCriteria(state));
    dom.shareFilterBtn.hidden = !hasAnyFilter();
    renderSavedSearchesBar(isLive);
  }

  function renderIndex() {
    const rows = [];
    if (state.tab === "live") {
      const jobs = (state.liveData?.jobs || []).filter((j) => !state.hiddenSet.has(j.id));
      for (const r of Ad.RUBRICS) {
        const active = !state.flat && state.liveLevel === r.level && state.livePlace === r.place;
        rows.push({ attr: `data-live-preset="${r.id}"`, title: r.title, count: jobs.filter((j) => Ad.matchesRubric(j, r)).length, active });
      }
      rows.push({ attr: 'data-live-preset="all"', title: "Tất cả, mới nhất lên đầu", count: jobs.length, active: state.flat && state.liveLevel === "any" && state.livePlace === "any" });
    } else {
      const items = (state.resourcesData?.items || []).filter((it) => !state.hiddenSet.has(it.id) && !(state.hideDeadLinks && it.linkStatus === "dead"));
      for (const g of RESOURCE_GROUPS) {
        rows.push({
          attr: `data-res-preset="${g.id}"`, title: g.title,
          count: items.filter((it) => g.categories.includes(it.category)).length,
          active: !state.resCategory && state.resPreset === g.id,
        });
      }
      rows.push({ attr: 'data-res-preset="all"', title: "Tất cả", count: items.length, active: state.flat && state.resPreset === "all" && !state.resCategory });
    }
    dom.presetsList.innerHTML = rows
      .map((r) => `<button type="button" ${r.attr}${r.active ? ' aria-current="true"' : ""}><span class="index-title">${escapeHtml(r.title)}</span><span class="index-dots" aria-hidden="true"></span><span class="index-count">${r.count}</span></button>`)
      .join("");
  }

  function renderTagsBar() {
    const isLive = state.tab === "live";
    const terms = getQueryTerms(state.query);
    const list = isLive ? state.liveData?.jobs || [] : state.resourcesData?.items || [];
    const counts = {};
    for (const it of list) {
      const ok = isLive ? matchesLiveFilters(it, { tags: true }) : matchesResourceFilters(it, { tags: true });
      if (!ok || scoreItem(it, terms, isLive) <= 0) continue;
      for (const tag of it.tags || []) counts[tag] = (counts[tag] || 0) + 1;
    }
    const groups = state.resourcesData?.tagGroups || {};
    const all = isLive
      ? (state.liveData?.availableTags || []).filter((t) => !NOT_TECH_TAGS.has(t) || state.tags.includes(t))
      : [...(groups.tech || []), ...(groups.workStyle || [])];
    const usable = all.filter((t) => counts[t] || state.tags.includes(t)).sort((a, b) => (counts[b] || 0) - (counts[a] || 0));
    const shown = state.showAllTags ? usable : usable.filter((t, i) => i < 12 || state.tags.includes(t));
    dom.secondaryTagsContainer.innerHTML = shown
      .map((t) => `<button type="button" data-tag="${escapeHtml(t)}" aria-pressed="${state.tags.includes(t)}">${escapeHtml(tagName(t))} <small>${counts[t] || 0}</small></button>`)
      .join("");
    const hiddenCount = usable.length - shown.length;
    dom.toggleMoreTagsBtn.hidden = !state.showAllTags && hiddenCount === 0;
    setText(dom.toggleMoreTagsBtn, state.showAllTags ? "Bớt lại" : `Xem thêm ${hiddenCount} ${isLive ? "công nghệ" : "chủ đề"}`);
    dom.clearTagsBtn.hidden = state.tags.length === 0;
    dom.secondaryTagsGroup.hidden = shown.length === 0;

    const extra =
      state.tags.length +
      (isLive ? [state.liveSource, state.hideUsAuth, state.onlyWithSalary, state.onlyNewSinceVisit].filter(Boolean).length : Number(state.onlyWithDesc) + Number(!state.hideDeadLinks));
    dom.selectedTagsBadge.hidden = extra === 0;
    setText(dom.selectedTagsBadge, `(đang dùng ${extra})`);
  }

  function renderSavedSearchesBar(visible) {
    const list = state.savedSearches || [];
    dom.savedSearchesBar.hidden = !visible || list.length === 0;
    dom.savedSearchesList.innerHTML = dom.savedSearchesBar.hidden
      ? ""
      : list
          .map(
            (entry) => `<span class="saved-search-chip"><button type="button" class="saved-search-apply" data-saved-search-apply="${escapeHtml(entry.id)}">${escapeHtml(entry.label)}</button><button type="button" class="saved-search-remove" data-saved-search-remove="${escapeHtml(entry.id)}" aria-label="Quên cách tìm ${escapeHtml(entry.label)}">${CROSS_SVG}</button></span>`
          )
          .join("");
  }

  const LEVEL_CHIP_LABELS = { intern: "Thực tập", early: "Người mới" };
  const PLACE_CHIP_LABELS = {
    vnok: "Làm được từ Việt Nam",
    vietnam: "Tại Việt Nam",
    remote: "Làm từ xa",
    unclear: "Từ xa, chưa rõ nước nào",
    asia: "Quanh châu Á",
    abroad: "Ở nước khác",
  };

  function collectActiveFilterChips(includeAskFilters) {
    const isLive = state.tab === "live";
    const chips = [];
    const push = (label, type, value = "") => chips.push({ label, type, value });
    if (state.query.trim()) push(`có chữ “${state.query.trim()}”`, "query");
    if (includeAskFilters) {
      if (isLive) {
        if (state.liveLevel !== "any") push(LEVEL_CHIP_LABELS[state.liveLevel] || state.liveLevel, "liveLevel");
        if (state.liveRole) push(`mảng ${Ad.roleName(state.liveRole)}`, "liveRole");
        if (state.livePlace !== "any") push(PLACE_CHIP_LABELS[state.livePlace] || state.livePlace, "livePlace");
        if (state.maxAgeDays > 0) push(state.maxAgeDays === 1 ? "trong 24 giờ" : `trong ${state.maxAgeDays} ngày`, "maxAgeDays");
      } else {
        if (state.resCategory) {
          push(categoryName(state.resCategory) + (state.resSubcategory ? ` · ${state.resSubcategory}` : ""), "resCategory");
        } else if (state.resPreset !== "all") {
          const grp = RESOURCE_GROUPS.find((g) => g.id === state.resPreset);
          push(grp ? grp.title : state.resPreset, "resPreset");
        }
      }
    }
    state.tags.forEach((t) => push(tagName(t), "tag", t));
    if (isLive) {
      if (state.liveSource) push(sourceName(state.liveSource), "liveSource");
      if (state.hideUsAuth) push("không đòi phép ở Mỹ", "hideUsAuth");
      if (state.onlyWithSalary) push("có ghi lương", "onlyWithSalary");
      if (state.onlyNewSinceVisit) push("tin mới", "onlyNewSinceVisit");
    } else {
      if (state.onlyWithDesc) push("có giới thiệu", "desc");
      if (includeAskFilters && !state.hideDeadLinks) push("hiện cả link hỏng", "showDeadLinks");
    }
    return chips;
  }

  function renderFilterChipHtml(chip) {
    return `<button type="button" class="word" data-clear-type="${chip.type}" data-clear-value="${escapeHtml(chip.value || "")}" aria-label="Bỏ điều kiện ${escapeHtml(chip.label)}">${escapeHtml(chip.label)}${CROSS_SVG}</button>`;
  }

  function renderEmptyActiveFilters() {
    if (!dom.emptyActiveFilters) return;
    const chips = collectActiveFilterChips(true);
    if (chips.length === 0 && state.hiddenSet.size === 0) {
      dom.emptyActiveFilters.hidden = true;
      dom.emptyActiveFilters.innerHTML = "";
      return;
    }
    const extra = state.hiddenSet.size > 0
      ? `<button type="button" class="link-btn" data-clear-type="unhideAll">Hiện lại ${state.hiddenSet.size} tin đã bỏ qua</button>`
      : "";
    dom.emptyActiveFilters.hidden = false;
    dom.emptyActiveFilters.innerHTML = `<p class="empty-filters-label">Bộ lọc đang bật (bấm để bỏ từng mục):</p><div class="empty-filters-chips">${chips.map(renderFilterChipHtml).join("")}${extra}</div>`;
  }

  function renderResultsHead(count) {
    const isLive = state.tab === "live";
    const unit = isLive ? "tin" : "nơi";
    if (isFrontPage()) {
      const total = isLive ? state.liveData?.totalJobs || 0 : state.resourcesData?.totalItems || 0;
      setText(dom.resultsCountText, isLive ? `Trang nhất, chọn từ ${total} tin` : `Danh bạ ${total} nơi, mở đầu mỗi mục`);
    } else {
      setText(dom.resultsCountText, count === 0 ? `Không có ${unit} nào` : `${count} ${unit}`);
    }

    const words = collectActiveFilterChips(false).map(renderFilterChipHtml);
    const links = [];
    if (hasAnyFilter()) links.push('<button type="button" class="link-btn" id="clear-all-filters-btn">Về trang nhất</button>');
    if (state.hiddenSet.size > 0) {
      links.push(`<button type="button" class="link-btn" data-clear-type="unhideAll">Hiện lại ${state.hiddenSet.size} tin đã bỏ qua</button>`);
    }
    dom.activeFilters.innerHTML = words.join("") + links.join("");

    // Không gõ từ khóa thì "sát từ khóa" vô nghĩa: danh bạ khi đó xếp theo thứ tự gốc.
    const hasQuery = Boolean(state.query.trim());
    const option = (value) => dom.sortSelect.querySelector(`option[value="${value}"]`);
    option("newest").hidden = !isLive;
    option("relevance").hidden = isLive && !hasQuery;
    option("order").hidden = !isLive && !hasQuery;
    setText(option("relevance"), hasQuery ? "sát từ khóa" : "thứ tự gốc");
    dom.sortSelect.value = state.sort;
    fitSelect(dom.sortSelect);
    dom.searchClearBtn.hidden = state.query.length === 0;
  }

  /* -------- Tin rao -------- */

  const CROSS_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.2 18.6 19M18.8 5 5 19.1"/></svg>';
  const PEN_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.2 4.4C9 2.8 3 6.4 3.2 12.2 3.400 18 9.200 21 14.600 20c5-1 7.400-5.200 6-9.400-1.100-3.400-4.600-5.800-8.600-5.600"/></svg>';
  // Vòng bút khoanh tay: hai nét chồng nhau, hai dáng khác nhau để cả trang không giống đóng dấu.
  const RINGS = [
    "M12 5C38 0 74 1 90 6c11 4 10 22 9 48-1 24-1 38-13 42-22 5-56 4-74 1C1 95 1 76 1 50 1 24 2 9 14 5 34 0 70 1 88 4",
    "M86 4C60-1 28 1 11 5 0 9 1 30 1 52c0 26 1 40 12 44 24 5 55 4 74 0 12-4 12-24 12-46 0-24-1-39-13-45C68 1 40 1 20 6",
  ];

  function ringHtml(id, fresh) {
    let h = 0;
    for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return `<svg class="ring${fresh ? " is-fresh" : ""}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${RINGS[Math.abs(h) % RINGS.length]}" vector-effect="non-scaling-stroke"/></svg>`;
  }

  function penButton(item, saved) {
    const stage = getSavedEntry(item.id)?.status;
    const label = saved ? (stage && stage !== "none" && stage !== "interested" ? STATUS_LABELS[stage] : "Đã khoanh") : "Khoanh lại";
    return `<button type="button" class="pen-btn" data-action="bookmark" data-id="${escapeHtml(item.id)}" aria-pressed="${saved}" aria-label="${saved ? "Bỏ khoanh" : "Khoanh lại"} ${escapeHtml(item.title)}">${PEN_SVG}<span>${escapeHtml(label)}</span></button>`;
  }

  function sentence(parts) {
    const text = parts.filter(Boolean).join(". ");
    return text ? `${text}.` : "";
  }

  function capital(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
  }

  function jobFootText(job) {
    const level = Ad.levelName(job.level);
    const role = job.roleFocus && job.roleFocus !== "Software/Other" ? Ad.roleName(job.roleFocus) : "";
    const tech = (job.tags || []).filter((t) => !NOT_TECH_TAGS.has(t)).slice(0, 4).map(tagName);
    const ago = Ad.agoText(job.publishedTs);
    return sentence([capital([level, role].filter(Boolean).join(", ")), tech.join(", "), ago ? `Đăng ${ago}` : ""]);
  }

  function jobHtml(job, terms) {
    const saved = isItemSaved(job.id);
    const visited = state.visitedSet.has(job.id);
    const id = escapeHtml(job.id);
    const url = escapeHtml(sanitizeHttpUrl(job.url) || "#");
    const body = Ad.bodyText(job);
    const pay = Ad.salaryText(job.salary);
    const note = getSavedEntry(job.id)?.note;
    const reach = Ad.reach(job);
    return `
      <article class="card ad${visited ? " is-visited" : ""}${saved ? " is-saved" : ""}" data-id="${id}">
        ${saved ? ringHtml(job.id, state.freshId === job.id) : ""}
        <h3><a href="${url}" target="_blank" rel="noopener noreferrer" data-action="detail" data-id="${id}">${highlightPlainText(job.title, terms)}</a></h3>
        <p class="ad-who"><b>${highlightPlainText(Ad.companyName(job.company), terms)}</b>${isNewJob(job) && !visited ? ' <mark class="new">Mới</mark>' : ""}</p>
        <p class="ad-reach${reach.id === "vietnam" || reach.id === "remote" ? " is-ok" : ""}">${highlightPlainText(reach.text, terms)}.</p>
        ${body ? `<p class="ad-text">${renderSafeDescription(body, terms)}</p>` : ""}
        ${pay ? `<p class="ad-pay">${escapeHtml(pay)}</p>` : ""}
        <p class="ad-foot">${highlightPlainText(jobFootText(job), terms)}</p>
        ${note ? `<p class="pen-text">${escapeHtml(note)}</p>` : ""}
        <div class="ad-tools">${penButton(job, saved)}${saved ? "" : `<button type="button" class="skip-btn" data-action="hide" data-id="${id}" aria-label="Bỏ qua ${escapeHtml(job.title)}">Bỏ qua</button>`}</div>
      </article>`;
  }

  function resourceHtml(item, terms) {
    const saved = isItemSaved(item.id);
    const id = escapeHtml(item.id);
    const url = escapeHtml(sanitizeHttpUrl(item.url) || "#");
    const note = getSavedEntry(item.id)?.note;
    const name = String(item.title).replace(/\s+—\s+/g, ": ");
    return `
      <article class="card ad entry${state.visitedSet.has(item.id) ? " is-visited" : ""}${saved ? " is-saved" : ""}" data-id="${id}">
        ${saved ? ringHtml(item.id, state.freshId === item.id) : ""}
        <h3><a href="${url}" target="_blank" rel="noopener noreferrer" data-visit-id="${id}">${highlightPlainText(name, terms)}</a></h3>
        <p class="ad-who">${highlightPlainText(item.domain, terms)}</p>
        ${item.description ? `<p class="ad-text">${renderSafeDescription(item.description, terms)}</p>` : ""}
        ${item.linkStatus === "dead" ? '<p class="ad-foot">Lần kiểm gần nhất không mở được.</p>' : ""}
        ${note ? `<p class="pen-text">${escapeHtml(note)}</p>` : ""}
        <div class="ad-tools">${penButton(item, saved)}<button type="button" class="skip-btn" data-action="detail" data-id="${id}" aria-label="Ghi chú cho ${escapeHtml(name)}">Ghi chú</button></div>
      </article>`;
  }

  function rowHtml(item, terms, isLive) {
    const saved = isItemSaved(item.id);
    const id = escapeHtml(item.id);
    const url = escapeHtml(sanitizeHttpUrl(item.url) || "#");
    const link = isLive ? `data-action="detail" data-id="${id}"` : `data-visit-id="${id}"`;
    const mid = isLive ? item.company : item.domain;
    const end = isLive ? Ad.reach(item).text : item.description || categoryName(item.category);
    return `
      <article class="card row-ad${state.visitedSet.has(item.id) ? " is-visited" : ""}${saved ? " is-saved" : ""}" data-id="${id}">
        <h3><a href="${url}" target="_blank" rel="noopener noreferrer" ${link}>${highlightPlainText(item.title, terms)}</a></h3>
        <p class="ad-who">${highlightPlainText(mid, terms)}</p>
        <p class="row-end">${highlightPlainText(end, terms)}${isLive && item.publishedTs ? `<span class="row-ago">${escapeHtml(Ad.agoText(item.publishedTs))}</span>` : ""}</p>
        ${penButton(item, saved)}
      </article>`;
  }

  function itemHtml(item, terms, isLive) {
    return isLive ? jobHtml(item, terms) : resourceHtml(item, terms);
  }

  // Rải tin theo hàng ngang: đọc từ trái sang là từ mới đến cũ, và lật thêm trang không xô các tin đã đọc.
  function columnCount(max) {
    const w = window.innerWidth;
    return Math.min(max, w > 1120 ? 4 : w > 820 ? 3 : w > 560 ? 2 : 1);
  }
  function columnsHtml(items, terms, isLive, max) {
    const n = columnCount(max || 4);
    const cols = Array.from({ length: n }, () => []);
    items.forEach((it, i) => cols[i % n].push(itemHtml(it, terms, isLive)));
    return `<div class="cols" style="--n:${n}">${cols.map((c) => `<div class="col">${c.join("")}</div>`).join("")}</div>`;
  }

  function rubricHtml(title, attr, total, shown, isLive, lead) {
    const more = total > shown.length ? `<button type="button" class="link-btn" ${attr}>Xem cả mục, ${total} ${isLive ? "tin" : "nơi"}</button>` : "";
    return `
      <section class="rubric">
        <div class="rubric-head"><h2>${escapeHtml(title)}</h2>${more}</div>
        ${columnsHtml(shown, [], isLive, lead ? 3 : 4)}
      </section>`;
  }

  function renderFrontPage(items, isLive) {
    if (isLive) {
      return Ad.frontPage(items, PER_RUBRIC)
        .map((x, i) => rubricHtml(x.rubric.title, `data-live-preset="${x.rubric.id}"`, x.total, x.shown, true, i === 0))
        .join("");
    }
    return RESOURCE_GROUPS.map((g) => {
      const all = items.filter((it) => g.categories.includes(it.category));
      return all.length ? rubricHtml(g.title, `data-res-preset="${g.id}"`, all.length, all.slice(0, PER_RUBRIC), false, false) : "";
    }).join("");
  }

  function renderResults(items) {
    const box = dom.resultsContainer;
    const isLive = state.tab === "live";
    if (!isLive && !state.resourcesData && state.resourcesLoading) {
      dom.emptyState.hidden = true;
      dom.paginationBar.hidden = true;
      box.className = "";
      box.innerHTML = '<p class="wait">Đang mở danh bạ.</p>';
      return;
    }
    dom.emptyState.hidden = items.length > 0;
    if (items.length === 0) {
      renderEmptyActiveFilters();
      box.innerHTML = "";
      dom.paginationBar.hidden = true;
      return;
    }
    if (isFrontPage()) {
      box.className = "front";
      box.innerHTML = renderFrontPage(items, isLive);
      dom.paginationBar.hidden = true;
      return;
    }
    const terms = getQueryTerms(state.query);
    const visible = items.slice(0, state.limit);
    if (state.view === "list") {
      box.className = "rows";
      box.innerHTML = visible.map((it) => rowHtml(it, terms, isLive)).join("");
    } else {
      // Mỗi trang là một khối cột riêng, để lật thêm trang thì các tin đã đọc không nhảy chỗ.
      const pages = [];
      for (let i = 0; i < visible.length; i += PAGE_SIZE) pages.push(visible.slice(i, i + PAGE_SIZE));
      box.className = "spread";
      box.innerHTML = pages
        .map((page, i) => `${i ? `<p class="folio">Trang ${i + 1}</p>` : ""}${columnsHtml(page, terms, isLive)}`)
        .join("");
    }
    const remaining = items.length - visible.length;
    dom.paginationBar.hidden = remaining <= 0;
    setText(dom.loadMoreBtn, `Lật trang, còn ${remaining}`);
  }

  /* -------- Sổ dán -------- */

  function stepRecords() {
    return collectAllSavedRecords()
      .filter((rec) => rec.kind !== "resources")
      .map(({ kind, item }) => {
        const entry = getSavedEntry(item.id) || {};
        const snap = entry.snapshot || {};
        return {
          id: item.id, title: item.title, company: item.company || "", status: entry.status || "none",
          appliedAt: snap.appliedAt, deadline: snap.deadline, interviewDate: snap.interviewDate, checklist: snap.checklist,
          gone: kind === "live" && Boolean(item.isSnapshot),
        };
      });
  }

  function stepButton(step) {
    const letter = step.kind === "followup" ? "followup" : step.kind === "thanks" ? "thanks" : "";
    return `<button type="button" class="step is-${step.kind}" data-reminder-id="${escapeHtml(step.id)}" data-letter-kind="${letter}">${escapeHtml(step.text)}</button>`;
  }

  function shortDate(iso) {
    const m = String(iso || "").match(/^\d{4}-(\d{2})-(\d{2})$/);
    return m ? `${Number(m[2])}/${Number(m[1])}` : "";
  }

  function clipHtml(rec, terms, index) {
    const { kind, item } = rec;
    const entry = getSavedEntry(item.id) || {};
    const snap = entry.snapshot || {};
    const stage = entry.status || "none";
    const id = escapeHtml(item.id);
    const marks = [];
    if (snap.appliedAt) marks.push(`Nộp ${shortDate(snap.appliedAt)}`);
    if (snap.deadline && (stage === "interested" || stage === "none")) marks.push(`Hạn ${shortDate(snap.deadline)}`);
    if (snap.interviewDate) marks.push(`Phỏng vấn ${shortDate(snap.interviewDate)}`);
    const done = sanitizeChecklist(snap.checklist).length;
    if (done > 0 && stage !== "offer") marks.push(`Chuẩn bị ${done}/${INTERVIEW_CHECKLIST_ITEMS.length}`);
    const who = kind === "resources" ? item.domain || categoryName(item.category) : item.company || item.domain;
    const tilt = [-1.1, 0.7, -0.4, 1.2, 0.2][index % 5];
    return `
      <article class="kanban-card clip" draggable="true" data-kanban-id="${id}" style="--tilt:${tilt}deg">
        <h4><button type="button" data-action="detail" data-id="${id}">${highlightPlainText(item.title, terms)}</button></h4>
        <p class="clip-who">${highlightPlainText(who, terms)}</p>
        ${item.isSnapshot && kind === "live" && stage !== "offer" ? '<p class="clip-gone">Không còn trong danh sách hôm nay.</p>' : ""}
        ${marks.length ? `<p class="pen-text">${escapeHtml(marks.join(", "))}</p>` : ""}
        ${entry.note ? `<p class="pen-text">${escapeHtml(entry.note)}</p>` : ""}
        ${stage === "offer" ? `<span class="stamp${state.freshId === item.id ? " is-fresh" : ""}">Được nhận</span>` : ""}
        <label class="clip-stage"><span class="sr-only">Bước của ${escapeHtml(item.title)}</span>
          <select data-action="kanban-stage" data-id="${id}">${DRAWER_STAGE_ORDER.map((st) => `<option value="${st}"${st === stage ? " selected" : ""}>${escapeHtml(STATUS_LABELS[st])}</option>`).join("")}</select>
        </label>
      </article>`;
  }

  function renderBook(records) {
    dom.emptyState.hidden = true;
    dom.paginationBar.hidden = true;
    const box = dom.resultsContainer;
    box.className = "book";
    const total = getSavedCountTotal();
    const all = stepRecords();
    const today = todayIsoDate();
    const sent = Steps.sentThisWeek(all, today);
    setText(
      dom.savedKanbanHint,
      total === 0 ? "Những tin bạn khoanh sẽ được cắt ra và dán vào đây." : `Đã dán ${total} tin. ${sent ? `Bảy ngày qua nộp ${sent} nơi.` : "Bảy ngày qua chưa nộp nơi nào."}`
    );
    const terms = getQueryTerms(state.query);
    if (records.length === 0 && total > 0) {
      box.innerHTML = `<div class="book-blank"><p>Trong sổ không có tin nào khớp với từ đang tìm.</p><button type="button" class="btn btn-ink" data-kanban-suggest="clear">Xem cả sổ</button></div>`;
      return;
    }
    const groups = { other: [] };
    KANBAN_STAGES.forEach((s) => (groups[s] = []));
    for (const rec of records) {
      const st = getSavedEntry(rec.item.id)?.status || "none";
      (groups[st] || groups.other).push(rec);
    }
    const steps = Steps.nextSteps(all, today);
    let n = 0;
    const cols = KANBAN_STAGES.map(
      (stage) => `
        <section class="kanban-col${groups[stage].length ? "" : " is-empty"}" data-kanban-stage="${stage}" aria-label="${STATUS_LABELS[stage]}">
          <h3>${STATUS_LABELS[stage]} <span>${groups[stage].length || ""}</span></h3>
          ${groups[stage].map((rec) => clipHtml(rec, terms, n++)).join("") || `<p class="col-empty">${STAGE_EMPTY[stage]}</p>`}
        </section>`
    ).join("");
    const other = groups.other.length
      ? `<section class="book-other"><h3>Chưa xếp và đã thôi <span>${groups.other.length}</span></h3><div class="book-other-grid">${groups.other.map((rec) => clipHtml(rec, terms, n++)).join("")}</div></section>`
      : "";
    box.innerHTML = `
      ${steps.length ? `<div class="book-steps"><h3>Việc tiếp theo</h3><div>${steps.map(stepButton).join("")}</div></div>` : ""}
      ${total === 0 ? '<p class="book-start"><button type="button" class="btn btn-ink" data-kanban-suggest="intern">Tìm một tin để khoanh</button></p>' : ""}
      <div class="kanban-board">${cols}</div>${other}`;
  }

  function renderReminderBanner() {
    const onBook = state.view === "kanban";
    const steps = state.reminderDismissed || onBook ? [] : Steps.nextSteps(stepRecords(), todayIsoDate()).filter((s) => s.kind !== "gone" && s.kind !== "late");
    dom.reminderBanner.hidden = steps.length === 0;
    dom.reminderBannerList.innerHTML = steps.slice(0, 3).map(stepButton).join("");
  }

  function renderFooter() {
    const live = state.liveData;
    if (!live) return;
    const statuses = live.sourceStatus || [];
    const broken = statuses.filter((s) => s.error).map((s) => sourceName(s.name));
    const when = formatUpdatedTime(live.fetchedAt);
    setText(
      dom.footerMetaText,
      `Số báo này gom ${live.totalJobs} tin, lấy ngày ${when}. Tin mới được lấy tự động hai lần mỗi ngày.${broken.length ? ` Lần này không lấy được từ: ${broken.join(", ")}.` : ""}`
    );
    setText(dom.footerSourcePills, `Nguồn: ${statuses.map((s) => sourceName(s.name)).join("; ")}.`);
  }

  /* -------- Vẽ lại cả trang -------- */

  // innerHTML thay hết các nút, nên phải trả con trỏ bàn phím về đúng nút vừa bấm.
  function rememberFocus() {
    const el = document.activeElement;
    if (!el || !dom.resultsContainer.contains(el)) return null;
    const holder = el.closest("[data-id],[data-kanban-id]");
    const id = holder?.dataset.id || holder?.dataset.kanbanId;
    return id ? { id, action: el.dataset.action || "" } : null;
  }
  function restoreFocus(mark) {
    if (!mark) return;
    const key = CSS.escape(mark.id);
    const target =
      dom.resultsContainer.querySelector(`[data-action="${mark.action}"][data-id="${key}"]`) ||
      dom.resultsContainer.querySelector(`[data-id="${key}"] a, [data-id="${key}"] button`);
    if (target) target.focus({ preventScroll: true });
  }

  function renderAll() {
    const mark = rememberFocus();
    const onBook = state.view === "kanban";
    document.body.classList.toggle("on-book", onBook);
    if (state.tab === "resources" && state.sort === "newest") state.sort = "relevance";
    renderMasthead();
    renderReminderBanner();
    dom.heroStats.hidden = onBook;
    dom.savedToolbar.hidden = !onBook;
    dom.resultsHead.hidden = onBook;
    dom.searchClearBtn.hidden = state.query.length === 0;
    if (onBook) {
      renderBook(getAllSavedItemsForKanban());
    } else {
      renderAsk();
      renderIndex();
      renderTagsBar();
      const filtered = getFilteredAndSorted();
      renderResultsHead(filtered.length);
      renderResults(filtered);
    }
    renderFooter();
    restoreFocus(mark);
    state.freshId = null;
    syncStateToUrl();
  }

  /* -------- Hộp đọc tin -------- */

  function buildIssueReportUrl(item, kind) {
    return window.AppTrust.buildSuspiciousReportUrl(DEFAULT_REPO_URL, item, kind);
  }

  let noteSaveTimer = null;

  function updateModalIcsVisibility() {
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
      showToast("Chọn hạn nộp hoặc ngày phỏng vấn trước đã");
      return;
    }

    const nowStamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    const safeUrl = sanitizeHttpUrl(item.url);
    const companyText = item.company ? `, ${item.company}` : "";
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
          `SUMMARY:${icsEscape(`Phỏng vấn: ${item.title}${companyText}`)}`,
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
          `SUMMARY:${icsEscape(`Hạn nộp: ${item.title}${companyText}`)}`,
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
    showToast("Đã tải file lịch, mở nó ra để thêm vào lịch trên máy");
  }

  function letterDates() {
    return { appliedAt: dom.modalAppliedDate.value, interviewDate: dom.modalInterviewDate.value };
  }

  function renderLetter(item) {
    dom.modalEmailPreview.value = window.AppLetters.buildLetter(item, state.letterKind, state.letterLang, letterDates());
    dom.modalEmailKind.querySelectorAll("[data-letter]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.letter === state.letterKind)));
    dom.modalEmailLangVi.setAttribute("aria-pressed", String(state.letterLang === "vi"));
    dom.modalEmailLangEn.setAttribute("aria-pressed", String(state.letterLang === "en"));
  }

  function renderModalStagePills(activeStage) {
    dom.modalStagePills.innerHTML = DRAWER_STAGE_ORDER.map(
      (stage) => `<button type="button" data-stage="${stage}" aria-pressed="${activeStage === stage}">${escapeHtml(STATUS_LABELS[stage])}</button>`
    ).join("");
  }

  function renderModalChecklist(checkedIds) {
    const set = new Set(sanitizeChecklist(checkedIds));
    setText(dom.modalChecklistProgress, `${set.size}/${INTERVIEW_CHECKLIST_ITEMS.length}`);
    dom.modalChecklistItems.innerHTML = INTERVIEW_CHECKLIST_ITEMS.map(
      (step) => `<label class="check"><input type="checkbox" data-checklist-id="${step.id}"${set.has(step.id) ? " checked" : ""}> <span>${escapeHtml(step.label)}</span></label>`
    ).join("");
  }

  function getModalDateValues() {
    return {
      appliedAt: dom.modalAppliedDate.value,
      deadline: dom.modalDeadlineDate.value,
      interviewDate: dom.modalInterviewDate.value,
    };
  }

  function updateModalSavedState(itemId, kind) {
    const saved = isItemSaved(itemId);
    dom.modalTrack.hidden = !saved;
    setText(dom.modalBookmarkBtn, saved ? "Bỏ khoanh" : "Khoanh lại");
    dom.modalBookmarkBtn.setAttribute("aria-pressed", String(saved));
    dom.modalHideBtn.hidden = kind === "custom" || saved;
    setText(dom.modalHideBtn, state.hiddenSet.has(itemId) ? "Hiện lại tin này" : "Bỏ qua tin này");
    dom.detailModal.classList.toggle("is-saved", saved);
  }

  function fillTrackForm(entry) {
    const snap = entry?.snapshot || {};
    state.activeModalStage = entry?.status || "none";
    renderModalStagePills(state.activeModalStage);
    dom.modalAppliedDate.value = sanitizeDateInput(snap.appliedAt);
    dom.modalDeadlineDate.value = sanitizeDateInput(snap.deadline);
    dom.modalInterviewDate.value = sanitizeDateInput(snap.interviewDate);
    dom.modalNoteInput.value = entry?.note || "";
    setText(dom.modalSaveStatus, "Ghi đến đâu lưu đến đó.");
    renderModalChecklist(snap.checklist);
    updateModalIcsVisibility();
  }

  function fact(term, value) {
    return value ? `<div><dt>${term}</dt><dd>${escapeHtml(value)}</dd></div>` : "";
  }

  function openDetailModal(itemId, letterKind) {
    const found = findItemById(itemId);
    if (!found) return;
    const { kind, item } = found;
    clearTimeout(noteSaveTimer);
    state.activeModalItemId = itemId;
    const entry = getSavedEntry(itemId);
    const isJob = kind === "live" && !item.isSnapshot;
    const safeUrl = sanitizeHttpUrl(item.url);

    setText(
      dom.modalCategoryBadge,
      kind === "custom" ? "Tin bạn tự dán" : kind === "resources" ? categoryName(item.category) : isJob ? capital([Ad.levelName(item.level), Ad.roleName(item.roleFocus)].filter(Boolean).join(", ")) : "Tin đã khoanh"
    );
    setText(dom.modalTitle, item.title);
    setText(dom.modalCompany, kind === "resources" ? item.domain || "" : item.company || "");
    dom.modalMetaRow.innerHTML = isJob
      ? fact("Nơi làm", Ad.reach(item).text) +
        fact("Tin ghi", item.location && item.location.length < 160 ? item.location : "") +
        fact("Lương", Ad.salaryText(item.salary) || "Tin không ghi") +
        fact("Đăng", capital(Ad.agoText(item.publishedTs))) +
        fact("Lấy từ", capital(sourceName(item.source)))
      : "";
    dom.modalMetaRow.hidden = !isJob;

    const body = isJob ? Ad.bodyText(item) : item.description || "";
    dom.modalDescription.innerHTML = body ? renderSafeDescription(body, []) : isJob ? "Nguồn tin không kèm mô tả. Mở tin gốc để đọc yêu cầu." : "";
    dom.modalDescription.hidden = !dom.modalDescription.innerHTML;
    const tech = (item.tags || []).filter((t) => !NOT_TECH_TAGS.has(t)).map(tagName);
    dom.modalTags.hidden = !isJob || tech.length === 0;
    setText(dom.modalTags, tech.length ? `Nhắc đến: ${tech.join(", ")}.` : "");

    const trust = window.AppTrust.getTrustSummary(item, kind);
    dom.modalTrustBanner.className = `trust is-${trust.tier}`;
    dom.modalTrustBanner.innerHTML = `<p>${escapeHtml(trust.label)}</p>${kind === "resources" ? "" : "<p>An toàn ứng tuyển: nơi tuyển thật không bắt đóng phí, đặt cọc hay đưa mã OTP.</p>"}`;
    dom.modalTrustBanner.hidden = false;

    fillTrackForm(entry);
    const letters = kind !== "resources";
    dom.modalChecklistPanel.hidden = !letters;
    dom.modalChecklistPanel.open = false;
    dom.modalEmailPanel.hidden = !letters;
    dom.modalEmailPanel.open = Boolean(letterKind);
    state.letterKind = letterKind || "apply";
    if (letters) renderLetter(item);

    updateModalSavedState(itemId, kind);
    setText(dom.modalOpenLink, kind === "resources" ? "Mở trang này" : "Đọc tin gốc và ứng tuyển");
    dom.modalOpenLink.href = safeUrl || "#";
    dom.modalOpenLink.hidden = !safeUrl;
    dom.modalCopyBtn.hidden = !safeUrl;
    dom.modalReportLink.href = safeUrl ? buildIssueReportUrl(item, kind) : "#";
    dom.modalReportLink.hidden = !safeUrl || kind === "custom";

    openSheet(dom.detailModal, dom.modalCloseBtn);
    const panel = dom.detailModal.querySelector(".sheet-panel");
    panel.scrollTop = 0;
    if (letterKind) dom.modalEmailPanel.scrollIntoView({ block: "start" });
    if (kind === "live") markItemVisited(itemId);
  }

  function saveTrackForm(skipRender, extra) {
    const id = state.activeModalItemId;
    if (!id) return;
    const dates = { ...getModalDateValues(), ...(extra || {}) };
    updateItemMeta(id, state.activeModalStage, dom.modalNoteInput.value, skipRender, dates);
  }

  function closeDetailModal() {
    if (dom.detailModal.hidden) return;
    clearTimeout(noteSaveTimer);
    if (state.activeModalItemId && isItemSaved(state.activeModalItemId)) saveTrackForm(false);
    state.activeModalItemId = null;
    closeSheet(dom.detailModal);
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
      showToast("Sổ còn trống, chưa có gì để chép ra");
      return;
    }

    let content = "";
    let filename = "";
    let mime = "";

    if (format === "md") {
      const lines = ["# Sổ dán việc làm", ""];
      for (const rec of savedRecords) {
        const statusLabel = STATUS_LABELS[rec.entry.status || "none"];
        const titleMd = rec.url ? `**[${rec.title}](${rec.url})**` : `**${rec.title}**`;
        lines.push(`- ${titleMd} [${rec.kind}] (${rec.group}), ${statusLabel}`);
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
    showToast(`Đã tải ${filename}`);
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
      showToast("Sổ còn trống, chưa có gì để cất");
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
    showToast(`Đã tải ${filename}`);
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
        showToast("File này không phải bản sao lưu của sổ dán");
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
        showToast("File này không có tin nào mới hơn trong sổ");
        return;
      }

      migrateLegacySavedIds();
      persistSavedMap();
      renderAll();
      if (window.CloudSync && window.CloudSync.isSignedIn()) {
        window.CloudSync.syncNow(state.savedMap).catch(() => {});
      }
      showToast(`Đã dán lại ${restoredCount} tin`);
    } catch (_) {
      showToast("File này không phải bản sao lưu của sổ dán");
    }
  }

  /* -------- Helpers & Events -------- */

  let toastTimer = null;
  let activeToastUndo = null;

  function showToast(message, undoAction) {
    activeToastUndo = typeof undoAction === "function" ? undoAction : null;
    setText(dom.toastText, message);
    dom.toastUndoBtn.hidden = !activeToastUndo;
    dom.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, activeToastUndo ? 6000 : 3200);
  }
  function hideToast() {
    dom.toast.hidden = true;
    activeToastUndo = null;
  }

  const SHEETS = () => [dom.shortcutsModal, dom.insightsModal, dom.customJobModal, dom.authModal, dom.detailModal];
  const sheetReturn = new Map();

  function topSheet() {
    return SHEETS().find((el) => !el.hidden) || null;
  }

  function openSheet(el, first) {
    hideToast();
    if (el.hidden) {
      const from = document.activeElement;
      const holder = from?.closest?.("[data-id],[data-kanban-id],[data-reminder-id]");
      sheetReturn.set(el, { from, id: holder?.dataset.id || holder?.dataset.kanbanId || holder?.dataset.reminderId || "" });
    }
    el.hidden = false;
    document.documentElement.classList.add("is-locked");
    if (first) first.focus({ preventScroll: true });
  }

  function closeSheet(el) {
    if (!el || el.hidden) return;
    el.hidden = true;
    if (!topSheet()) document.documentElement.classList.remove("is-locked");
    const back = sheetReturn.get(el);
    sheetReturn.delete(el);
    if (!back) return;
    if (back.from && back.from.focus && document.contains(back.from) && back.from !== document.body) back.from.focus({ preventScroll: true });
    else if (back.id) restoreFocus({ id: back.id, action: "detail" });
  }

  async function copyText(text, doneMessage) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const tmp = document.createElement("textarea");
        tmp.value = text;
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand("copy");
        document.body.removeChild(tmp);
      }
      showToast(doneMessage);
    } catch (_) {
      showToast("Trình duyệt không cho chép tự động");
    }
  }

  function trapFocus(modalEl, event) {
    const focusables = Array.from(
      modalEl.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary')
    ).filter((el) => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const outside = !modalEl.contains(document.activeElement);
    if (event.shiftKey && (outside || document.activeElement === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (outside || document.activeElement === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  /* -------- Tài khoản và đồng bộ -------- */

  function setAuthMsg(el, text, isError) {
    el.hidden = !text;
    el.textContent = text || "";
    el.classList.toggle("is-error", Boolean(text && isError));
  }

  function updateAuthButtonHeader() {
    const user = window.CloudSync ? window.CloudSync.getUser() : null;
    dom.authBtnDot.hidden = !user;
    setText(dom.authBtnLabel, user ? (user.email ? user.email.split("@")[0] : "Tài khoản") : "Đăng nhập");
  }

  function renderAuthModalState() {
    if (!window.CloudSync) return;
    const configured = window.CloudSync.isConfigured();
    const user = window.CloudSync.getUser();
    dom.authPanelSetup.hidden = configured;
    dom.authPanelLogin.hidden = !configured || Boolean(user);
    dom.authPanelAccount.hidden = !configured || !user;
    const githubEnabled = window.CloudSync.isGithubAuthEnabled();
    dom.authGithubBtn.hidden = !githubEnabled;
    dom.authGithubDivider.hidden = !githubEnabled;
    dom.authChangeConfigBtn.hidden = !window.CloudSync.hasLocalOverride();
    if (user) setText(dom.authUserEmail, user.email || user.user_metadata?.user_name || "Đã đăng nhập");
    updateAuthButtonHeader();
  }

  async function refreshAlertPrefsForm() {
    if (!window.CloudSync || !window.CloudSync.isSignedIn()) return;
    try {
      const prefs = await window.CloudSync.loadAlertSubscription();
      dom.alertEnabledCheckbox.checked = Boolean(prefs.enabled);
      dom.alertKeywordsInput.value = prefs.keywords || "";
      const tick = (name, list) =>
        dom.alertPrefsForm.querySelectorAll(`input[name="${name}"]`).forEach((cb) => (cb.checked = list.includes(cb.value)));
      tick("alert-level", prefs.levels);
      tick("alert-role", prefs.roles);
      tick("alert-region", prefs.regions || ["Vietnam", "APAC", "Worldwide"]);
      setAuthMsg(dom.alertSaveMsg, "", false);
    } catch (err) {
      setAuthMsg(dom.alertSaveMsg, err?.message || "Không tải được cài đặt email.", true);
    }
  }

  function openAuthModal() {
    setAuthMsg(dom.authSetupMsg, "", false);
    setAuthMsg(dom.authLoginMsg, "", false);
    setAuthMsg(dom.alertSaveMsg, "", false);
    renderAuthModalState();
    openSheet(dom.authModal, dom.authModalCloseBtn);
    if (window.CloudSync) {
      window.CloudSync.trackEvent("auth_open", { signedIn: window.CloudSync.isSignedIn() });
      refreshAlertPrefsForm();
    }
  }

  function openCustomJobModal() {
    dom.customJobForm.reset();
    dom.customJobStage.value = "applied";
    dom.customJobAppliedDate.value = todayIsoDate();
    openSheet(dom.customJobModal, dom.customJobTitle);
  }

  function openInsightsModal() {
    const rendered = window.AppInsightsView.renderInsightsHtml(state.liveData, { escapeHtml, sanitizeHttpUrl, formatUpdatedTime, tagName });
    setText(dom.insightsSubtitle, rendered.subtitle || "");
    dom.insightsBody.innerHTML = rendered.html;
    openSheet(dom.insightsModal, dom.insightsCloseBtn);
  }

  /* -------- Đổi bộ lọc -------- */

  function clearFilters() {
    Object.assign(state, {
      query: "", tags: [], flat: false, limit: PAGE_SIZE,
      liveLevel: "any", livePlace: "any", liveSource: null, liveRole: null, hideUsAuth: false,
      onlyWithSalary: false, onlyNewSinceVisit: false, maxAgeDays: 0,
      resPreset: "all", resCategory: null, resSubcategory: null, onlyWithDesc: false, hideDeadLinks: true,
      sort: state.tab === "live" ? "newest" : "relevance",
    });
    dom.searchInput.value = "";
  }

  function scrollToResults() {
    const top = dom.resultsSection.getBoundingClientRect().top + window.scrollY - 12;
    if (window.scrollY > top || dom.resultsSection.getBoundingClientRect().top > window.innerHeight * 0.75) {
      window.scrollTo({ top, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }

  function resetCurrentTabFilters() {
    exitKanbanIfNeeded();
    clearFilters();
    renderAll();
  }

  function goToTab(nextTab) {
    const changed = state.tab !== nextTab;
    if (!changed && state.view !== "kanban") {
      resetCurrentTabFilters();
      return;
    }
    exitKanbanIfNeeded();
    state.tab = nextTab;
    clearFilters();
    if (nextTab === "resources" && !state.resourcesData) ensureResourcesLoaded();
    if (changed && window.CloudSync) window.CloudSync.trackEvent("tab_switch", { tab: nextTab });
    renderAll();
  }

  function openRubric(rubricId) {
    exitKanbanIfNeeded();
    state.tab = "live";
    clearFilters();
    const rubric = Ad.RUBRICS.find((r) => r.id === rubricId);
    if (rubric) {
      state.liveLevel = rubric.level;
      state.livePlace = rubric.place;
    } else {
      state.flat = true;
    }
    renderAll();
    scrollToResults();
  }

  function openResourceGroup(groupId) {
    exitKanbanIfNeeded();
    state.tab = "resources";
    clearFilters();
    if (groupId === "all") state.flat = true;
    else state.resPreset = groupId;
    if (!state.resourcesData) ensureResourcesLoaded();
    renderAll();
    scrollToResults();
  }

  function toggleBook() {
    if (state.view === "kanban") {
      exitKanbanIfNeeded();
    } else {
      state.query = "";
      state.tags = [];
      dom.searchInput.value = "";
      applyView("kanban", false);
      if (!state.resourcesData) ensureResourcesLoaded();
      if (window.CloudSync) window.CloudSync.trackEvent("kanban_open", { savedCount: getSavedCountTotal() });
    }
    renderAll();
    window.scrollTo({ top: 0 });
  }

  function toggleTag(tag) {
    state.tags = state.tags.includes(tag) ? state.tags.filter((t) => t !== tag) : [...state.tags, tag];
    state.limit = PAGE_SIZE;
    renderAll();
  }

  /* -------- Gắn sự kiện -------- */

  function bindEvents() {
    const on = (el, type, fn) => el.addEventListener(type, fn);
    const change = (el, fn) =>
      on(el, "change", () => {
        fn();
        state.flat = false;
        state.limit = PAGE_SIZE;
        renderAll();
      });

    let searchDebounce = null;
    let searchTrackTimer = null;
    on(dom.searchInput, "input", () => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        state.query = dom.searchInput.value;
        state.limit = PAGE_SIZE;
        if (state.query.trim() && state.tab === "live" && state.sort === "newest") state.sort = "relevance";
        else if (!state.query.trim() && state.tab === "live" && state.sort === "relevance") state.sort = "newest";
        renderAll();
      }, 90);
      clearTimeout(searchTrackTimer);
      searchTrackTimer = setTimeout(() => {
        const len = dom.searchInput.value.trim().length;
        if (len >= 2 && window.CloudSync) window.CloudSync.trackEvent("search", { tab: state.tab, qLen: len });
      }, 1200);
    });
    const clearSearch = () => {
      state.query = "";
      state.limit = PAGE_SIZE;
      if (state.tab === "live" && state.sort === "relevance") state.sort = "newest";
      dom.searchInput.value = "";
      renderAll();
    };
    on(dom.searchClearBtn, "click", () => {
      clearSearch();
      dom.searchInput.focus();
    });

    on(dom.brandReset, "click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      exitKanbanIfNeeded();
      state.tab = "live";
      clearFilters();
      renderAll();
      window.scrollTo({ top: 0 });
    });
    on(dom.themeToggleBtn, "click", () => {
      applyTheme(document.documentElement.getAttribute("data-theme") === "light" ? "dark-dimmed" : "light", true);
    });
    on(dom.tabLiveBtn, "click", () => goToTab("live"));
    on(dom.tabResourcesBtn, "click", () => goToTab("resources"));
    on(dom.headerSavedBtn, "click", toggleBook);
    on(dom.insightsOpenBtn, "click", openInsightsModal);
    on(dom.shortcutsOpenBtn, "click", () => openSheet(dom.shortcutsModal, dom.shortcutsCloseBtn));
    on(dom.authOpenBtn, "click", openAuthModal);
    on(dom.addCustomJobBtn, "click", openCustomJobModal);

    [
      [dom.shortcutsModal, dom.shortcutsCloseBtn, dom.shortcutsBackdrop],
      [dom.insightsModal, dom.insightsCloseBtn, dom.insightsBackdrop],
      [dom.customJobModal, dom.customJobCloseBtn, dom.customJobBackdrop],
      [dom.customJobModal, dom.customJobCancelBtn, null],
      [dom.authModal, dom.authModalCloseBtn, dom.authModalBackdrop],
    ].forEach(([el, btn, back]) => {
      on(btn, "click", () => closeSheet(el));
      if (back) on(back, "click", () => closeSheet(el));
    });
    on(dom.modalCloseBtn, "click", closeDetailModal);
    on(dom.modalBackdrop, "click", closeDetailModal);

    on(dom.insightsBody, "click", (e) => {
      const btn = e.target.closest("[data-insight-tag],[data-insight-role],[data-insight-place]");
      if (!btn) return;
      closeSheet(dom.insightsModal);
      exitKanbanIfNeeded();
      state.tab = "live";
      clearFilters();
      if (btn.dataset.insightTag) state.tags = [btn.dataset.insightTag];
      else if (btn.dataset.insightRole) state.liveRole = btn.dataset.insightRole;
      else state.livePlace = btn.dataset.insightPlace;
      renderAll();
      scrollToResults();
    });

    // Câu tìm việc
    change(dom.askLevel, () => (state.liveLevel = dom.askLevel.value));
    change(dom.askRole, () => (state.liveRole = dom.askRole.value || null));
    change(dom.askPlace, () => (state.livePlace = dom.askPlace.value));
    change(dom.filterAgeSelect, () => (state.maxAgeDays = Number(dom.filterAgeSelect.value) || 0));
    change(dom.askSource, () => (state.liveSource = dom.askSource.value || null));
    change(dom.filterHideUsAuth, () => (state.hideUsAuth = dom.filterHideUsAuth.checked));
    change(dom.filterHasSalary, () => (state.onlyWithSalary = dom.filterHasSalary.checked));
    change(dom.filterOnlyNew, () => (state.onlyNewSinceVisit = dom.filterOnlyNew.checked));
    change(dom.hideDeadLinks, () => (state.hideDeadLinks = dom.hideDeadLinks.checked));
    change(dom.onlyWithDesc, () => (state.onlyWithDesc = dom.onlyWithDesc.checked));
    change(dom.askCategory, () => {
      const raw = dom.askCategory.value;
      state.resPreset = raw.startsWith("g:") ? raw.slice(2) : "all";
      const [cat, sub] = raw.startsWith("c:") || raw.startsWith("s:") ? raw.slice(2).split("\n") : [];
      state.resCategory = cat || null;
      state.resSubcategory = sub || null;
    });
    on(dom.sortSelect, "change", () => {
      state.sort = dom.sortSelect.value;
      renderAll();
    });

    on(dom.presetsList, "click", (e) => {
      const btn = e.target.closest("[data-live-preset],[data-res-preset]");
      if (!btn) return;
      if (btn.dataset.livePreset) openRubric(btn.dataset.livePreset);
      else openResourceGroup(btn.dataset.resPreset);
    });
    on(dom.secondaryTagsContainer, "click", (e) => {
      const btn = e.target.closest("[data-tag]");
      if (!btn) return;
      const tag = btn.dataset.tag;
      toggleTag(tag);
      dom.secondaryTagsContainer.querySelector(`[data-tag="${CSS.escape(tag)}"]`)?.focus({ preventScroll: true });
    });
    on(dom.clearTagsBtn, "click", () => {
      state.tags = [];
      state.limit = PAGE_SIZE;
      renderAll();
    });
    on(dom.toggleMoreTagsBtn, "click", () => {
      state.showAllTags = !state.showAllTags;
      renderTagsBar();
    });

    on(dom.saveSearchBtn, "click", () => {
      const res = window.AppSavedSearches.saveSearchFromState(state, "", Ad);
      state.savedSearches = res.list || [];
      if (res.ok) showToast(`Đã nhớ: ${res.entry.label}`);
      else if (res.reason === "duplicate") showToast(`Cách tìm này đã nhớ rồi: ${res.entry.label}`);
      renderSavedSearchesBar(true);
    });
    on(dom.savedSearchesList, "click", (e) => {
      const rmBtn = e.target.closest("[data-saved-search-remove]");
      if (rmBtn) {
        state.savedSearches = window.AppSavedSearches.deleteSavedSearch(rmBtn.dataset.savedSearchRemove);
        renderSavedSearchesBar(true);
        return;
      }
      const applyBtn = e.target.closest("[data-saved-search-apply]");
      const entry = applyBtn && (state.savedSearches || []).find((x) => x.id === applyBtn.dataset.savedSearchApply);
      if (!entry) return;
      const f = entry.filters || {};
      exitKanbanIfNeeded();
      state.tab = "live";
      clearFilters();
      Object.assign(state, {
        liveLevel: f.liveLevel || "any", livePlace: f.livePlace || "any", liveSource: f.liveSource || null, liveRole: f.liveRole || null,
        ...readOldPreset(f.livePreset, f.vnFriendly),
        query: f.query || "", hideUsAuth: Boolean(f.hideUsAuth), onlyWithSalary: Boolean(f.onlyWithSalary),
        onlyNewSinceVisit: Boolean(f.onlyNewSinceVisit), maxAgeDays: Number(f.maxAgeDays) || 0, tags: Array.isArray(f.tags) ? [...f.tags] : [],
      });
      dom.searchInput.value = state.query;
      renderAll();
      scrollToResults();
    });
    on(dom.shareFilterBtn, "click", () => {
      syncStateToUrl();
      copyText(window.location.href, "Đã chép link, mở ra sẽ thấy đúng trang này");
    });

    const handleClearFilterClick = (e) => {
      if (e.target.closest("#clear-all-filters-btn")) {
        resetCurrentTabFilters();
        return;
      }
      const btn = e.target.closest("[data-clear-type]");
      if (!btn) return;
      const type = btn.dataset.clearType;
      if (type === "unhideAll") {
        clearHiddenItems();
        return;
      }
      if (type === "query") {
        clearSearch();
        return;
      }
      if (type === "tag") state.tags = state.tags.filter((t) => t !== btn.dataset.clearValue);
      else if (type === "liveSource") state.liveSource = null;
      else if (type === "liveLevel") state.liveLevel = "any";
      else if (type === "livePlace") state.livePlace = "any";
      else if (type === "liveRole") state.liveRole = null;
      else if (type === "maxAgeDays") state.maxAgeDays = 0;
      else if (type === "resPreset") state.resPreset = "all";
      else if (type === "resCategory") {
        state.resCategory = null;
        state.resSubcategory = null;
      } else if (type === "desc") state.onlyWithDesc = false;
      else if (type === "showDeadLinks") state.hideDeadLinks = true;
      else state[type] = false;
      state.limit = PAGE_SIZE;
      renderAll();
    };
    on(dom.activeFilters, "click", handleClearFilterClick);
    on(dom.emptyActiveFilters, "click", handleClearFilterClick);

    const setView = (view) => {
      applyView(view, true);
      renderAll();
    };
    on(dom.viewGridBtn, "click", () => setView("grid"));
    on(dom.viewListBtn, "click", () => setView("list"));

    // Lời nhắc và việc tiếp theo
    const openStep = (e) => {
      const btn = e.target.closest("[data-reminder-id]");
      if (btn) openDetailModal(btn.dataset.reminderId, btn.dataset.letterKind);
      return Boolean(btn);
    };
    on(dom.reminderBannerList, "click", openStep);
    on(dom.reminderDismissBtn, "click", () => {
      state.reminderDismissed = true;
      renderReminderBanner();
    });

    // Các tin
    on(dom.resultsContainer, "click", (e) => {
      if (openStep(e)) return;
      const suggest = e.target.closest("[data-kanban-suggest]");
      if (suggest) {
        if (suggest.dataset.kanbanSuggest === "intern") openRubric("vn_early");
        else clearSearch();
        return;
      }
      const rubricBtn = e.target.closest("[data-live-preset],[data-res-preset]");
      if (rubricBtn) {
        if (rubricBtn.dataset.livePreset) openRubric(rubricBtn.dataset.livePreset);
        else openResourceGroup(rubricBtn.dataset.resPreset);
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
      const itemId = actionEl.dataset.id;
      if (action === "detail") {
        // Giữ nguyên thói quen mở tab mới bằng Ctrl hay chuột giữa.
        if (actionEl.tagName === "A" && (e.ctrlKey || e.metaKey || e.shiftKey)) {
          markItemVisited(itemId);
          return;
        }
        e.preventDefault();
        openDetailModal(itemId);
      } else if (action === "hide") toggleHideItem(itemId);
      else if (action === "bookmark") toggleBookmark(itemId);
    });
    on(dom.resultsContainer, "change", (e) => {
      const sel = e.target.closest('[data-action="kanban-stage"]');
      if (sel) updateItemStage(sel.dataset.id, sel.value);
    });

    // Kéo mẩu báo giữa các cột
    const clearDrag = () => {
      state.draggedItemId = null;
      dom.resultsContainer.querySelectorAll(".is-dragging, .is-drag-over").forEach((el) => el.classList.remove("is-dragging", "is-drag-over"));
    };
    on(dom.resultsContainer, "dragstart", (e) => {
      const card = e.target.closest?.(".kanban-card[data-kanban-id]");
      if (!card) return;
      state.draggedItemId = card.dataset.kanbanId;
      card.classList.add("is-dragging");
      e.dataTransfer.setData("text/plain", state.draggedItemId);
      e.dataTransfer.effectAllowed = "move";
    });
    on(dom.resultsContainer, "dragend", clearDrag);
    on(dom.resultsContainer, "dragover", (e) => {
      const col = e.target.closest(".kanban-col[data-kanban-stage]");
      if (!col || !state.draggedItemId) return;
      e.preventDefault();
      dom.resultsContainer.querySelectorAll(".is-drag-over").forEach((el) => el !== col && el.classList.remove("is-drag-over"));
      col.classList.add("is-drag-over");
    });
    on(dom.resultsContainer, "drop", (e) => {
      const col = e.target.closest(".kanban-col[data-kanban-stage]");
      const itemId = state.draggedItemId;
      clearDrag();
      if (!col || !itemId) return;
      e.preventDefault();
      if (getSavedEntry(itemId)?.status !== col.dataset.kanbanStage) updateItemStage(itemId, col.dataset.kanbanStage);
    });

    on(dom.emptyResetBtn, "click", resetCurrentTabFilters);
    on(dom.emptyQuickSuggestions, "click", (e) => {
      const btn = e.target.closest("[data-quick-query]");
      if (!btn) return;
      clearFilters();
      state.query = btn.dataset.quickQuery;
      state.sort = "relevance";
      dom.searchInput.value = state.query;
      renderAll();
    });
    on(dom.loadMoreBtn, "click", () => {
      const from = state.limit;
      state.limit += PAGE_SIZE;
      renderAll();
      // Con trỏ bàn phím nhảy tới tin đầu tiên của trang mới.
      dom.resultsContainer.querySelectorAll(".card")[from]?.querySelector("a")?.focus({ preventScroll: true });
    });
    on(dom.showAllBtn, "click", () => {
      state.limit = Infinity;
      renderAll();
    });

    // Tin tự dán, chép ra, sao lưu
    on(dom.customJobForm, "submit", (e) => {
      e.preventDefault();
      const urlVal = dom.customJobUrl.value.trim();
      if (urlVal && !sanitizeHttpUrl(urlVal)) {
        showToast("Link phải bắt đầu bằng http:// hoặc https://");
        return;
      }
      const createdId = addCustomJob({
        title: dom.customJobTitle.value, company: dom.customJobCompany.value, stage: dom.customJobStage.value, url: urlVal,
        appliedAt: dom.customJobAppliedDate.value, deadline: dom.customJobDeadlineDate.value,
        interviewDate: dom.customJobInterviewDate.value, note: dom.customJobNote.value,
      });
      if (createdId) closeSheet(dom.customJobModal);
    });
    const closeExportMenu = () => {
      dom.exportMenuPanel.hidden = true;
      dom.exportMenuBtn.setAttribute("aria-expanded", "false");
    };
    on(dom.exportMenuBtn, "click", () => {
      const open = dom.exportMenuPanel.hidden;
      dom.exportMenuPanel.hidden = !open;
      dom.exportMenuBtn.setAttribute("aria-expanded", String(open));
    });
    on(document, "click", (e) => {
      if (!dom.exportMenuPanel.hidden && !e.target.closest(".menu-wrap")) closeExportMenu();
    });
    [
      [dom.exportMdBtn, () => exportSaved("md")],
      [dom.exportCsvBtn, () => exportSaved("csv")],
      [dom.exportJsonBtn, exportSavedJson],
      [dom.importJsonBtn, () => dom.importJsonInput.click()],
    ].forEach(([btn, fn]) =>
      on(btn, "click", () => {
        closeExportMenu();
        fn();
      })
    );
    on(dom.importJsonInput, "change", async () => {
      await importSavedJson(dom.importJsonInput.files && dom.importJsonInput.files[0]);
      dom.importJsonInput.value = "";
    });

    // Hộp đọc tin
    on(dom.modalBookmarkBtn, "click", () => {
      const id = state.activeModalItemId;
      const found = id && findItemById(id);
      if (!found) return;
      if (isItemSaved(id)) {
        if (!removeSavedItem(id, false)) return;
        // Tin tự dán hay tin đã gỡ chỉ còn trong sổ; bỏ khoanh là hết, nên đóng luôn hộp này.
        if (!findItemById(id)) {
          state.activeModalItemId = null;
          closeSheet(dom.detailModal);
          return;
        }
      } else {
        toggleBookmark(id);
      }
      fillTrackForm(getSavedEntry(id));
      updateModalSavedState(id, found.kind);
    });
    on(dom.modalHideBtn, "click", () => {
      const id = state.activeModalItemId;
      state.activeModalItemId = null;
      closeSheet(dom.detailModal);
      if (id) toggleHideItem(id);
    });
    on(dom.modalCopyBtn, "click", () => {
      const found = state.activeModalItemId && findItemById(state.activeModalItemId);
      if (found) copyText(found.item.url, "Đã chép link tin");
    });
    on(dom.modalOpenLink, "click", () => markItemVisited(state.activeModalItemId));
    on(dom.modalStagePills, "click", (e) => {
      const btn = e.target.closest("[data-stage]");
      if (!btn || !state.activeModalItemId) return;
      const stage = btn.dataset.stage;
      const before = state.activeModalStage;
      state.activeModalStage = stage;
      if (stage === "applied" && !dom.modalAppliedDate.value) dom.modalAppliedDate.value = todayIsoDate();
      renderModalStagePills(stage);
      dom.modalStagePills.querySelector(`[data-stage="${stage}"]`).focus({ preventScroll: true });
      if (stage !== before) state.freshId = state.activeModalItemId;
      saveTrackForm(false);
      if (stage !== before) showToast(stageToast(stage));
    });
    [dom.modalAppliedDate, dom.modalDeadlineDate, dom.modalInterviewDate].forEach((input) =>
      on(input, "change", () => {
        updateModalIcsVisibility();
        saveTrackForm(false);
        setText(dom.modalSaveStatus, "Đã lưu ngày.");
      })
    );
    on(dom.modalChecklistItems, "change", () => {
      const checked = Array.from(dom.modalChecklistItems.querySelectorAll("input:checked")).map((el) => el.dataset.checklistId);
      setText(dom.modalChecklistProgress, `${checked.length}/${INTERVIEW_CHECKLIST_ITEMS.length}`);
      saveTrackForm(false, { checklist: checked });
    });
    on(dom.modalNoteInput, "input", () => {
      setText(dom.modalSaveStatus, "Đang ghi");
      clearTimeout(noteSaveTimer);
      noteSaveTimer = setTimeout(() => {
        saveTrackForm(true);
        setText(dom.modalSaveStatus, "Đã lưu.");
      }, 250);
    });
    on(dom.modalExportIcsBtn, "click", () => state.activeModalItemId && exportItemCalendarIcs(state.activeModalItemId));
    const redrawLetter = () => {
      const found = state.activeModalItemId && findItemById(state.activeModalItemId);
      if (found) renderLetter(found.item);
    };
    on(dom.modalEmailKind, "click", (e) => {
      const btn = e.target.closest("[data-letter]");
      if (!btn) return;
      state.letterKind = btn.dataset.letter;
      redrawLetter();
    });
    [dom.modalEmailLangVi, dom.modalEmailLangEn].forEach((btn) =>
      on(btn, "click", () => {
        state.letterLang = btn === dom.modalEmailLangEn ? "en" : "vi";
        redrawLetter();
      })
    );
    on(dom.modalEmailCopyBtn, "click", () => copyText(dom.modalEmailPreview.value, "Đã chép thư, nhớ điền các chỗ trong ngoặc"));

    on(dom.toastUndoBtn, "click", () => {
      const fn = activeToastUndo;
      clearTimeout(toastTimer);
      hideToast();
      if (fn) fn();
    });

    bindAccountEvents(on);
    bindWindowEvents(on);
  }

  function bindAccountEvents(on) {
    on(dom.supabaseQuickForm, "submit", async (e) => {
      e.preventDefault();
      dom.supabaseConnectBtn.disabled = true;
      setAuthMsg(dom.authSetupMsg, "Đang kết nối", false);
      try {
        await window.CloudSync.saveLocalConfig(dom.supabaseUrlInput.value, dom.supabaseKeyInput.value);
        setAuthMsg(dom.authSetupMsg, "", false);
        renderAuthModalState();
        showToast("Đã kết nối");
      } catch (err) {
        setAuthMsg(dom.authSetupMsg, err?.message || "Không kết nối được.", true);
      } finally {
        dom.supabaseConnectBtn.disabled = false;
      }
    });
    on(dom.authChangeConfigBtn, "click", () => {
      window.CloudSync.clearLocalConfig();
      renderAuthModalState();
    });
    on(dom.authGithubBtn, "click", async () => {
      setAuthMsg(dom.authLoginMsg, "", false);
      try {
        await window.CloudSync.signInWithGithub();
      } catch (err) {
        setAuthMsg(dom.authLoginMsg, err?.message || "Không đăng nhập được bằng GitHub.", true);
      }
    });
    on(dom.authMagicForm, "submit", async (e) => {
      e.preventDefault();
      dom.authMagicSubmitBtn.disabled = true;
      setAuthMsg(dom.authLoginMsg, "Đang gửi", false);
      try {
        await window.CloudSync.signInWithMagicLink(dom.authEmailInput.value);
        setAuthMsg(dom.authLoginMsg, "Đã gửi. Mở hộp thư và bấm vào đường dẫn trong đó.", false);
      } catch (err) {
        setAuthMsg(dom.authLoginMsg, err?.message || "Không gửi được đường dẫn đăng nhập.", true);
      } finally {
        dom.authMagicSubmitBtn.disabled = false;
      }
    });
    on(dom.authSyncNowBtn, "click", async () => {
      try {
        await window.CloudSync.syncNow(state.savedMap);
        showToast("Đã đồng bộ sổ dán");
      } catch (err) {
        showToast(err?.message || "Không đồng bộ được");
      }
    });
    on(dom.authLogoutBtn, "click", async () => {
      try {
        await window.CloudSync.signOut();
        const clearLocal =
          getSavedCountTotal() > 0 &&
          window.confirm("Đã đăng xuất. Có xóa luôn sổ dán trên máy này không? Chọn OK nếu đây là máy dùng chung. Bản trên tài khoản vẫn còn.");
        if (clearLocal) {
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
        showToast(err?.message || "Không đăng xuất được");
      }
    });
    on(dom.alertPrefsForm, "submit", async (e) => {
      e.preventDefault();
      const picked = (name) => Array.from(dom.alertPrefsForm.querySelectorAll(`input[name="${name}"]:checked`)).map((el) => el.value);
      dom.alertSaveBtn.disabled = true;
      setAuthMsg(dom.alertSaveMsg, "Đang lưu", false);
      try {
        const res = await window.CloudSync.saveAlertSubscription({
          enabled: dom.alertEnabledCheckbox.checked,
          levels: picked("alert-level"),
          roles: picked("alert-role"),
          regions: picked("alert-region"),
          keywords: dom.alertKeywordsInput.value,
        });
        setAuthMsg(
          dom.alertSaveMsg,
          res.legacySchema ? "Đã lưu, trừ phần nơi làm: máy chủ cần chạy lại supabase/schema.sql." : dom.alertEnabledCheckbox.checked ? "Đã lưu. Thư đầu tiên đến vào 7 giờ sáng." : "Đã lưu. Bạn sẽ không nhận thư nữa.",
          false
        );
      } catch (err) {
        setAuthMsg(dom.alertSaveMsg, err?.message || "Không lưu được.", true);
      } finally {
        dom.alertSaveBtn.disabled = false;
      }
    });
  }

  function bindWindowEvents(on) {
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          dom.backToTopBtn.hidden = window.scrollY < window.innerHeight * 1.5;
          ticking = false;
        });
      },
      { passive: true }
    );
    let cols = columnCount(4);
    window.addEventListener("resize", () => {
      if (columnCount(4) === cols) return;
      cols = columnCount(4);
      if (state.view === "grid" && !topSheet()) renderAll();
    });
    on(dom.backToTopBtn, "click", () => {
      window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      dom.brandReset.focus({ preventScroll: true });
    });

    let installPrompt = null;
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      installPrompt = e;
      dom.pwaInstallBtn.hidden = false;
    });
    on(dom.pwaInstallBtn, "click", async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      try {
        await installPrompt.userChoice;
      } catch (_) {}
      installPrompt = null;
      dom.pwaInstallBtn.hidden = true;
    });

    on(document, "keydown", (e) => {
      const sheet = topSheet();
      if (e.key === "Tab" && sheet) {
        trapFocus(sheet, e);
        return;
      }
      if (e.key === "Escape") {
        if (sheet === dom.detailModal) closeDetailModal();
        else if (sheet) closeSheet(sheet);
        else if (!dom.exportMenuPanel.hidden) {
          dom.exportMenuPanel.hidden = true;
          dom.exportMenuBtn.setAttribute("aria-expanded", "false");
          dom.exportMenuBtn.focus();
        } else if (document.activeElement === dom.searchInput && state.query) dom.searchClearBtn.click();
        return;
      }
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "") || e.target?.isContentEditable;
      const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
      const key = e.key.toLowerCase();
      if (!sheet && ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && key === "k"))) {
        e.preventDefault();
        dom.searchInput.focus();
        dom.searchInput.select();
      } else if (e.key === "?" && !typing && plain) {
        e.preventDefault();
        if (sheet === dom.shortcutsModal) closeSheet(sheet);
        else openSheet(dom.shortcutsModal, dom.shortcutsCloseBtn);
      } else if (key === "k" && !typing && plain && !sheet) {
        e.preventDefault();
        toggleBook();
      } else if (key === "s" && !typing && plain && !sheet) {
        const id = document.activeElement?.closest?.("#results-container .card")?.dataset.id;
        if (id) {
          e.preventDefault();
          toggleBookmark(id);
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
      if (!resourcesData) {
        resourcesLoadPromise = null;
      } else {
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
    state.newCutoffTs = window.AppSavedSearches.initLastVisitTracker().newCutoffTs;
    state.savedSearches = window.AppSavedSearches.loadSavedSearches();
    state.authReturn = Boolean(window.CloudSync && window.CloudSync.hasAuthReturn());
    readStateFromUrl();

    state.liveData = await loadLiveDataset();
    if (!state.liveData?.jobs?.length) {
      state.liveData = null;
      state.tab = "resources";
    }
    if (state.tab === "resources" || state.view === "kanban") await ensureResourcesLoaded();
    migrateLegacySavedIds();

    dom.searchInput.value = state.query;
    applyView(state.view, false);
    dom.indexBox.open = window.innerWidth > 820;
    dom.tagBar.open = state.tags.length > 0;
    bindEvents();

    if (!state.resourcesData && !state.liveData) {
      setText(dom.resultsCountText, "Chưa tải được báo");
      dom.resultsContainer.innerHTML = '<p class="wait">Không tải được tin. Kiểm tra mạng rồi tải lại trang.</p>';
      return;
    }

    renderAll();
    updateAuthButtonHeader();
    registerServiceWorker();
    document.fonts?.ready.then(() => document.querySelectorAll(".ask select, #sort-select").forEach(fitSelect));

    // Danh bạ khá nặng nên đợi trang nhất hiện xong mới tải.
    if (!state.resourcesData) {
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
      idle(() => ensureResourcesLoaded().catch(() => {}));
    }
    if (state.pendingOpenAlerts) {
      state.pendingOpenAlerts = false;
      openAuthModal();
    }
    if (window.CloudSync) startCloud();
  }

  function startCloud() {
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
        if (!user) return;
        try {
          const prevUid = localStorage.getItem(STORAGE_LAST_UID_KEY);
          if (prevUid && prevUid !== user.id) {
            // Máy dùng chung: không trộn sổ của người trước vào tài khoản này.
            state.savedMap = {};
            persistSavedMap();
          }
          localStorage.setItem(STORAGE_LAST_UID_KEY, user.id);
        } catch (_) {}
        window.CloudSync.syncNow(state.savedMap).catch(() => {});
        if (!dom.authModal.hidden) refreshAlertPrefsForm();
      },
      onRemoteDataMerged: (mergedMap) => {
        state.savedMap = mergedMap || {};
        migrateLegacySavedIds();
        persistSavedMap();
        renderAll();
      },
      onSyncStateChange: ({ message }) => {
        if (message) setText(dom.authSyncStatus, message);
      },
    }).finally(() => {
      if (!state.authReturn) return;
      state.authReturn = false;
      syncStateToUrl();
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
