(function (global) {
  "use strict";

  const SAVED_SEARCHES_KEY = "arj_saved_searches_v1";
  const LAST_VISIT_KEY = "arj_last_visit_ts_v1";
  const MAX_SAVED_SEARCHES = 6;
  const MAX_NEW_WINDOW_DAYS = 7;

  function safeReadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed != null ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWriteJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function sanitizeSearchEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || "").trim().slice(0, 40);
    const label = String(raw.label || "").trim().slice(0, 64);
    if (!id || !label) return null;
    const f = raw.filters && typeof raw.filters === "object" ? raw.filters : {};
    const tags = Array.isArray(f.tags)
      ? f.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 6)
      : [];
    const maxAgeDays = [0, 1, 7, 30].includes(Number(f.maxAgeDays)) ? Number(f.maxAgeDays) : 0;
    return {
      id,
      label,
      filters: {
        query: String(f.query || "").trim().slice(0, 80),
        livePreset: String(f.livePreset || "all").slice(0, 32),
        liveSource: f.liveSource ? String(f.liveSource).slice(0, 48) : null,
        liveRole: f.liveRole ? String(f.liveRole).slice(0, 48) : null,
        vnFriendly: Boolean(f.vnFriendly),
        hideUsAuth: Boolean(f.hideUsAuth),
        onlyWithSalary: Boolean(f.onlyWithSalary),
        onlyNewSinceVisit: Boolean(f.onlyNewSinceVisit),
        maxAgeDays,
        tags,
      },
    };
  }

  function loadSavedSearches() {
    const list = safeReadJson(SAVED_SEARCHES_KEY, []);
    if (!Array.isArray(list)) return [];
    return list.map(sanitizeSearchEntry).filter(Boolean).slice(0, MAX_SAVED_SEARCHES);
  }

  function buildFilterSignature(filters) {
    const f = filters || {};
    return JSON.stringify({
      q: (f.query || "").trim().toLowerCase(),
      p: f.livePreset || "all",
      s: f.liveSource || null,
      r: f.liveRole || null,
      vn: Boolean(f.vnFriendly),
      nu: Boolean(f.hideUsAuth),
      sal: Boolean(f.onlyWithSalary),
      nw: Boolean(f.onlyNewSinceVisit),
      age: Number(f.maxAgeDays) || 0,
      t: [...(f.tags || [])].sort(),
    });
  }

  function hasActiveLiveCriteria(state) {
    if (!state) return false;
    return Boolean(
      (state.query && state.query.trim()) ||
        (state.livePreset && state.livePreset !== "all" && state.livePreset !== "saved") ||
        state.liveSource ||
        state.liveRole ||
        state.vnFriendly ||
        state.hideUsAuth ||
        state.onlyWithSalary ||
        state.onlyNewSinceVisit ||
        state.maxAgeDays > 0 ||
        (Array.isArray(state.tags) && state.tags.length > 0)
    );
  }

  function buildDefaultLabel(state, presetLabelsMap) {
    const parts = [];
    if (state.livePreset && state.livePreset !== "all" && state.livePreset !== "saved") {
      parts.push((presetLabelsMap && presetLabelsMap[state.livePreset]) || state.livePreset);
    }
    if (state.vnFriendly) parts.push("Từ VN");
    if (state.hideUsAuth) parts.push("Ẩn US Auth");
    if (state.onlyWithSalary) parts.push("Có lương");
    if (state.onlyNewSinceVisit) parts.push("Tin mới");
    if (state.liveRole) parts.push(state.liveRole);
    if (state.liveSource) parts.push(state.liveSource);
    if (Array.isArray(state.tags) && state.tags.length > 0) {
      parts.push(state.tags.slice(0, 2).join(" + "));
    }
    if (state.query && state.query.trim()) {
      parts.push(`"${state.query.trim().slice(0, 20)}"`);
    }
    if (state.maxAgeDays > 0) {
      parts.push(`${state.maxAgeDays} ngày`);
    }
    const joined = parts.join(" · ").trim();
    return (joined || "Bộ lọc nhanh").slice(0, 52);
  }

  function saveSearchFromState(state, customLabel, presetLabelsMap) {
    if (!hasActiveLiveCriteria(state)) {
      return { ok: false, reason: "empty", list: loadSavedSearches() };
    }
    const filters = {
      query: String(state.query || "").trim().slice(0, 80),
      livePreset: state.livePreset === "saved" ? "all" : state.livePreset || "all",
      liveSource: state.liveSource || null,
      liveRole: state.liveRole || null,
      vnFriendly: Boolean(state.vnFriendly),
      hideUsAuth: Boolean(state.hideUsAuth),
      onlyWithSalary: Boolean(state.onlyWithSalary),
      onlyNewSinceVisit: Boolean(state.onlyNewSinceVisit),
      maxAgeDays: Number(state.maxAgeDays) || 0,
      tags: Array.isArray(state.tags) ? state.tags.slice(0, 6) : [],
    };
    const sig = buildFilterSignature(filters);
    const list = loadSavedSearches();
    const existing = list.find((item) => buildFilterSignature(item.filters) === sig);
    if (existing) {
      return { ok: false, reason: "duplicate", entry: existing, list };
    }
    const label = String(customLabel || "").trim().slice(0, 52) || buildDefaultLabel(state, presetLabelsMap);
    const entry = sanitizeSearchEntry({
      id: `ss-${Date.now().toString(36)}`,
      label,
      filters,
    });
    const next = [entry, ...list].slice(0, MAX_SAVED_SEARCHES);
    safeWriteJson(SAVED_SEARCHES_KEY, next);
    return { ok: true, entry, list: next };
  }

  function deleteSavedSearch(id) {
    const next = loadSavedSearches().filter((item) => item.id !== id);
    safeWriteJson(SAVED_SEARCHES_KEY, next);
    return next;
  }

  function initLastVisitTracker() {
    const nowSec = Math.floor(Date.now() / 1000);
    let prevTs = 0;
    try {
      prevTs = Number(localStorage.getItem(LAST_VISIT_KEY) || "0") || 0;
    } catch (_) {
      prevTs = 0;
    }
    const isReturning = prevTs > 0 && nowSec - prevTs >= 60;
    // Clamp lookback window to 7 days for returning visitors, or 24h for first-time visitors
    const minWindow = nowSec - MAX_NEW_WINDOW_DAYS * 86400;
    const cutoffTs = isReturning ? Math.max(prevTs, minWindow) : nowSec - 86400;

    const persistNow = () => {
      try {
        localStorage.setItem(LAST_VISIT_KEY, String(Math.floor(Date.now() / 1000)));
      } catch (_) {}
    };

    // Delay updating lastVisitTs so immediate refreshes keep the "Mới" badges visible
    setTimeout(persistNow, 25000);
    window.addEventListener("beforeunload", persistNow);

    return {
      isReturning,
      previousVisitTs: prevTs,
      newCutoffTs: cutoffTs,
    };
  }

  function isJobNew(job, cutoffTs) {
    if (!job || !cutoffTs) return false;
    const pub = Number(job.publishedTs) || 0;
    return pub > cutoffTs;
  }

  global.AppSavedSearches = {
    loadSavedSearches,
    hasActiveLiveCriteria,
    buildDefaultLabel,
    saveSearchFromState,
    deleteSavedSearch,
    initLastVisitTracker,
    isJobNew,
  };
})(window);
