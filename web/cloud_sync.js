(function () {
  "use strict";

  const OVERRIDE_STORAGE_KEY = "arj_supabase_override_v1";
  const SESSION_ID_KEY = "arj_session_id_v1";
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.min.js";
  const SDK_INTEGRITY = "sha384-2zrRDgDHSYB/GN3nFW3fsZXoxEhKIr3N2h63Tc6DEOB9JJdFIu8xMJT2Cph/gBil";
  const ALLOWED_EVENTS = new Set(["pageview", "tab_switch", "kanban_open", "bookmark", "search", "auth_open"]);
  const DEFAULT_ALERT_REGIONS = ["Vietnam", "APAC", "Worldwide"];

  let sdkLoadPromise = null;
  let client = null;
  let currentUser = null;
  let callbacks = {};
  let authSubscription = null;
  let isSyncing = false;

  function normalizeConfigUrl(rawUrl) {
    return String(rawUrl || "").trim().replace(/\/+$/, "");
  }

  function isValidConfig(url, anonKey) {
    if (!url || !anonKey) return false;
    try {
      const parsed = new URL(url);
      if (parsed.protocol === "https:") {
        return parsed.hostname.endsWith(".supabase.co");
      }
      if (parsed.protocol === "http:") {
        return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
      }
      return false;
    } catch (_) {
      return false;
    }
  }

  function isMissingColumnError(err, colName) {
    if (!err) return false;
    const code = String(err.code || "");
    const msg = String(err.message || err.details || "").toLowerCase();
    return (
      code === "PGRST204" ||
      code === "42703" ||
      (colName && msg.includes(colName.toLowerCase()) && (msg.includes("column") || msg.includes("schema cache")))
    );
  }

  function isTombstoneEntry(entry) {
    if (!entry || typeof entry !== "object") return false;
    return Boolean(entry.deleted || entry.snapshot?.deleted);
  }

  function getLocalOverride() {
    try {
      const raw = localStorage.getItem(OVERRIDE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && isValidConfig(normalizeConfigUrl(parsed.url), String(parsed.anonKey || "").trim())) {
        return {
          url: normalizeConfigUrl(parsed.url),
          anonKey: String(parsed.anonKey).trim(),
        };
      }
    } catch (_) {}
    return null;
  }

  function getEffectiveConfig() {
    const localCfg = getLocalOverride();
    if (localCfg) {
      return { url: localCfg.url, anonKey: localCfg.anonKey, source: "local" };
    }
    const fileCfg = window.SUPABASE_CONFIG || {};
    const url = normalizeConfigUrl(fileCfg.url);
    const anonKey = String(fileCfg.anonKey || "").trim();
    if (isValidConfig(url, anonKey)) {
      return { url, anonKey, source: "file" };
    }
    return { url: "", anonKey: "", source: "none" };
  }

  function isConfigured() {
    return getEffectiveConfig().source !== "none";
  }

  function hasLocalOverride() {
    return getLocalOverride() !== null;
  }

  function isGithubAuthEnabled() {
    return Boolean(window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.enableGithubAuth);
  }

  function getOrCreateSessionId() {
    try {
      const existing = sessionStorage.getItem(SESSION_ID_KEY);
      if (existing && existing.length >= 8 && existing.length <= 64) {
        return existing;
      }
      const generated =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem(SESSION_ID_KEY, generated);
      return generated;
    } catch (_) {
      return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    }
  }

  function sanitizePayload(payload) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return {};
    const safe = {};
    let keys = 0;
    for (const [k, v] of Object.entries(payload)) {
      if (keys >= 8) break;
      const cleanKey = String(k).slice(0, 32);
      if (typeof v === "string") safe[cleanKey] = v.slice(0, 120);
      else if (typeof v === "number" && Number.isFinite(v)) safe[cleanKey] = v;
      else if (typeof v === "boolean") safe[cleanKey] = v;
      keys++;
    }
    return safe;
  }

  function trackEvent(eventType, payload) {
    if (!ALLOWED_EVENTS.has(eventType)) return;
    if (window.location.protocol === "file:") return;
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl === true) return;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return;

    const cfg = getEffectiveConfig();
    if (cfg.source === "none") return;

    const sessionId = getOrCreateSessionId();
    const safePayload = sanitizePayload(payload);
    try {
      fetch(`${cfg.url}/rest/v1/page_events`, {
        method: "POST",
        keepalive: true,
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          session_id: sessionId,
          event_type: eventType,
          payload: safePayload,
        }),
      }).catch(() => {});
    } catch (_) {}
  }

  function ensureSdkLoaded() {
    if (window.supabase && typeof window.supabase.createClient === "function") {
      return Promise.resolve(window.supabase);
    }
    if (sdkLoadPromise) return sdkLoadPromise;

    sdkLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SDK_URL;
      script.integrity = SDK_INTEGRITY;
      script.async = true;
      script.crossOrigin = "anonymous";
      script.referrerPolicy = "no-referrer";
      script.onload = () => {
        if (window.supabase && typeof window.supabase.createClient === "function") {
          resolve(window.supabase);
        } else {
          sdkLoadPromise = null;
          reject(new Error("Không khởi tạo được Supabase SDK."));
        }
      };
      script.onerror = () => {
        sdkLoadPromise = null;
        reject(new Error("Không tải được phần đăng nhập. Kiểm tra mạng rồi thử lại."));
      };
      document.head.appendChild(script);
    });
    return sdkLoadPromise;
  }

  function notifySyncState(status, message) {
    if (typeof callbacks.onSyncStateChange === "function") {
      callbacks.onSyncStateChange({ status, message: message || "" });
    }
  }

  function notifyAuthChange(user) {
    if (typeof callbacks.onAuthChange === "function") {
      callbacks.onAuthChange(user);
    }
  }

  function getRedirectUrl() {
    return `${window.location.origin}${window.location.pathname}`;
  }

  async function ensureClient() {
    const cfg = getEffectiveConfig();
    if (cfg.source === "none") {
      client = null;
      currentUser = null;
      return null;
    }
    if (client) return client;

    const sb = await ensureSdkLoaded();
    client = sb.createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

    if (authSubscription && typeof authSubscription.unsubscribe === "function") {
      authSubscription.unsubscribe();
    }

    const { data: listenerData } = client.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user || null;
      const prevId = currentUser?.id || null;
      const nextId = nextUser?.id || null;
      currentUser = nextUser;
      if (prevId !== nextId || _event === "SIGNED_IN" || _event === "SIGNED_OUT") {
        notifyAuthChange(currentUser);
      }
    });
    authSubscription = listenerData?.subscription || null;

    const { data } = await client.auth.getSession();
    currentUser = data?.session?.user || null;
    notifyAuthChange(currentUser);
    return client;
  }

  // Địa chỉ đang mang mã đăng nhập vì người dùng vừa bấm đường dẫn trong email.
  function hasAuthReturn() {
    const hash = window.location.hash || "";
    const params = new URLSearchParams(window.location.search);
    return /(^#|&)(access_token|error_description)=/.test(hash) || params.has("code") || params.has("error_description");
  }

  function hasStoredSession() {
    try {
      return Object.keys(localStorage).some((key) => /^sb-.+-auth-token/.test(key));
    } catch (_) {
      return false;
    }
  }

  async function init(nextCallbacks) {
    callbacks = nextCallbacks || {};
    // Người chưa từng đăng nhập thì không cần tải thư viện Supabase; lúc bấm đăng nhập mới tải.
    if (!isConfigured() || (!hasStoredSession() && !hasAuthReturn())) {
      notifyAuthChange(null);
      return false;
    }
    try {
      await ensureClient();
      return true;
    } catch (err) {
      notifySyncState("error", err?.message || "Lỗi kết nối Supabase");
      return false;
    }
  }

  async function saveLocalConfig(rawUrl, rawAnonKey) {
    const url = normalizeConfigUrl(rawUrl);
    const anonKey = String(rawAnonKey || "").trim();
    if (!isValidConfig(url, anonKey)) {
      throw new Error("Project URL hoặc Anon Key không hợp lệ.");
    }
    try {
      localStorage.setItem(OVERRIDE_STORAGE_KEY, JSON.stringify({ url, anonKey }));
    } catch (_) {
      throw new Error("Không thể lưu cấu hình vào trình duyệt.");
    }
    client = null;
    currentUser = null;
    await ensureClient();
  }

  function clearLocalConfig() {
    try {
      localStorage.removeItem(OVERRIDE_STORAGE_KEY);
    } catch (_) {}
    if (authSubscription && typeof authSubscription.unsubscribe === "function") {
      authSubscription.unsubscribe();
      authSubscription = null;
    }
    client = null;
    currentUser = null;
    notifyAuthChange(null);
  }

  async function signInWithGithub() {
    const sb = await ensureClient();
    if (!sb) throw new Error("Chưa cấu hình Supabase.");
    const { error } = await sb.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: getRedirectUrl() },
    });
    if (error) throw error;
  }

  async function signInWithMagicLink(email) {
    const cleanEmail = String(email || "").trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      throw new Error("Vui lòng nhập email hợp lệ.");
    }
    const sb = await ensureClient();
    if (!sb) throw new Error("Chưa cấu hình Supabase.");
    const { error } = await sb.auth.signInWithOtp({
      email: cleanEmail,
      options: { emailRedirectTo: getRedirectUrl() },
    });
    if (error) throw error;
  }

  async function signOut() {
    if (!client) return;
    const { error } = await client.auth.signOut();
    if (error) throw error;
    currentUser = null;
    notifyAuthChange(null);
  }

  function toRemoteRow(userId, itemId, entry) {
    const updatedIso = new Date(Number(entry.updatedAt) || Date.now()).toISOString();
    if (isTombstoneEntry(entry)) {
      return {
        user_id: userId,
        item_id: itemId,
        saved: false,
        status: "none",
        note: "",
        snapshot: { deleted: true },
        updated_at: updatedIso,
      };
    }
    return {
      user_id: userId,
      item_id: itemId,
      saved: Boolean(entry.saved),
      status: entry.status || "none",
      note: entry.note || "",
      snapshot: entry.snapshot || null,
      updated_at: updatedIso,
    };
  }

  function fromRemoteRow(row) {
    const parsedTs = Date.parse(row.updated_at);
    const updatedAt = Number.isFinite(parsedTs) ? parsedTs : 0;
    const deleted = Boolean(row.snapshot && row.snapshot.deleted === true);
    if (deleted) {
      return {
        deleted: true,
        saved: false,
        status: "none",
        note: "",
        snapshot: { deleted: true },
        updatedAt,
      };
    }
    return {
      saved: Boolean(row.saved),
      status: row.status || "interested",
      note: typeof row.note === "string" ? row.note : "",
      snapshot: row.snapshot || null,
      updatedAt,
    };
  }

  async function syncNow(localSavedMap) {
    if (!client || !currentUser || isSyncing) {
      return localSavedMap;
    }
    isSyncing = true;
    notifySyncState("syncing", "Đang đồng bộ");
    try {
      const { data, error } = await client
        .from("saved_items")
        .select("item_id, saved, status, note, snapshot, updated_at")
        .eq("user_id", currentUser.id);
      if (error) throw error;

      const remoteRows = Array.isArray(data) ? data : [];
      const remoteById = {};
      for (const row of remoteRows) {
        remoteById[row.item_id] = fromRemoteRow(row);
      }

      const merged = {};
      const toPush = [];
      const allIds = new Set([
        ...Object.keys(localSavedMap || {}),
        ...Object.keys(remoteById),
      ]);

      for (const itemId of allIds) {
        const localEntry = localSavedMap?.[itemId] || null;
        const remoteEntry = remoteById[itemId] || null;

        if (localEntry && !remoteEntry) {
          merged[itemId] = localEntry;
          toPush.push(toRemoteRow(currentUser.id, itemId, localEntry));
        } else if (!localEntry && remoteEntry) {
          merged[itemId] = remoteEntry;
        } else if (localEntry && remoteEntry) {
          const localTs = Number(localEntry.updatedAt || 0);
          const remoteTs = Number(remoteEntry.updatedAt || 0);
          if (remoteTs >= localTs) {
            merged[itemId] = remoteEntry;
          } else {
            merged[itemId] = localEntry;
            toPush.push(toRemoteRow(currentUser.id, itemId, localEntry));
          }
        }
      }

      if (toPush.length > 0) {
        const { error: upsertErr } = await client
          .from("saved_items")
          .upsert(toPush, { onConflict: "user_id,item_id" });
        if (upsertErr) throw upsertErr;
      }

      notifySyncState("synced", "Đã đồng bộ");
      if (typeof callbacks.onRemoteDataMerged === "function") {
        callbacks.onRemoteDataMerged(merged);
      }
      return merged;
    } catch (err) {
      notifySyncState("error", err?.message || "Chưa đồng bộ được");
      throw err;
    } finally {
      isSyncing = false;
    }
  }

  async function upsertItem(itemId, entry) {
    if (!client || !currentUser || !entry) return;
    notifySyncState("syncing", "Đang lưu");
    try {
      const row = toRemoteRow(currentUser.id, itemId, entry);
      const { error } = await client
        .from("saved_items")
        .upsert(row, { onConflict: "user_id,item_id" });
      if (error) throw error;
      notifySyncState("synced", "Đã đồng bộ");
    } catch (err) {
      notifySyncState("error", err?.message || "Chưa lưu được lên tài khoản");
    }
  }

  async function markDeleted(itemId, updatedAt) {
    if (!client || !currentUser || !itemId) return;
    await upsertItem(itemId, {
      deleted: true,
      saved: false,
      status: "none",
      note: "",
      snapshot: { deleted: true },
      updatedAt: updatedAt || Date.now(),
    });
  }

  async function deleteItem(itemId) {
    return markDeleted(itemId, Date.now());
  }

  async function loadAlertSubscription() {
    const defaults = {
      enabled: false,
      levels: ["Intern", "Junior"],
      roles: ["Fullstack"],
      regions: [...DEFAULT_ALERT_REGIONS],
      keywords: "",
      legacySchema: false,
    };
    if (!client || !currentUser) return defaults;

    let res = await client
      .from("alert_subscriptions")
      .select("enabled, levels, roles, regions, keywords, last_sent_at")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    let legacySchema = false;
    if (res.error && isMissingColumnError(res.error, "regions")) {
      legacySchema = true;
      res = await client
        .from("alert_subscriptions")
        .select("enabled, levels, roles, keywords, last_sent_at")
        .eq("user_id", currentUser.id)
        .maybeSingle();
    }

    if (res.error) throw res.error;
    const data = res.data;
    if (!data) return { ...defaults, legacySchema };
    return {
      enabled: Boolean(data.enabled),
      levels: Array.isArray(data.levels) ? data.levels : ["Intern", "Junior"],
      roles: Array.isArray(data.roles) ? data.roles : ["Fullstack"],
      regions: Array.isArray(data.regions) ? data.regions : [...DEFAULT_ALERT_REGIONS],
      keywords: typeof data.keywords === "string" ? data.keywords : "",
      lastSentAt: data.last_sent_at || null,
      legacySchema,
    };
  }

  async function saveAlertSubscription(prefs) {
    if (!client || !currentUser) {
      throw new Error("Bạn cần đăng nhập để lưu cài đặt email.");
    }
    if (!currentUser.email) {
      throw new Error("Tài khoản hiện tại chưa có địa chỉ email.");
    }
    const basePayload = {
      user_id: currentUser.id,
      email: currentUser.email,
      enabled: Boolean(prefs.enabled),
      levels: Array.isArray(prefs.levels) && prefs.levels.length > 0 ? prefs.levels : ["Intern"],
      roles: Array.isArray(prefs.roles) && prefs.roles.length > 0 ? prefs.roles : ["Fullstack"],
      keywords: String(prefs.keywords || "").trim(),
      updated_at: new Date().toISOString(),
    };
    const regions =
      Array.isArray(prefs.regions) && prefs.regions.length > 0
        ? prefs.regions
        : [...DEFAULT_ALERT_REGIONS];

    const fullPayload = { ...basePayload, regions };
    let { error } = await client
      .from("alert_subscriptions")
      .upsert(fullPayload, { onConflict: "user_id" });

    if (error && isMissingColumnError(error, "regions")) {
      const fallback = await client
        .from("alert_subscriptions")
        .upsert(basePayload, { onConflict: "user_id" });
      if (fallback.error) throw fallback.error;
      return { ...basePayload, regions, legacySchema: true };
    }

    if (error) throw error;
    return { ...fullPayload, legacySchema: false };
  }

  window.CloudSync = {
    hasAuthReturn,
    init,
    isConfigured,
    hasLocalOverride,
    isGithubAuthEnabled,
    getEffectiveConfig,
    getUser: () => currentUser,
    isSignedIn: () => Boolean(currentUser),
    saveLocalConfig,
    clearLocalConfig,
    signInWithGithub,
    signInWithMagicLink,
    signOut,
    syncNow,
    upsertItem,
    markDeleted,
    deleteItem,
    loadAlertSubscription,
    saveAlertSubscription,
    trackEvent,
  };
})();
