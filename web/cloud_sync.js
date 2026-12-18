(function () {
  "use strict";

  const OVERRIDE_STORAGE_KEY = "arj_supabase_override_v1";
  const SESSION_ID_KEY = "arj_session_id_v1";
  const SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
  const ALLOWED_EVENTS = new Set(["pageview", "tab_switch", "kanban_open", "bookmark", "search", "auth_open"]);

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
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (_) {
      return false;
    }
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

  function trackEvent(eventType, payload) {
    if (!ALLOWED_EVENTS.has(eventType)) return;
    if (window.location.protocol === "file:") return;
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return;

    const cfg = getEffectiveConfig();
    if (cfg.source === "none") return;

    const sessionId = getOrCreateSessionId();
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
          payload: payload && typeof payload === "object" ? payload : {},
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
      script.async = true;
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
        reject(new Error("Không tải được Supabase SDK từ CDN."));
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

  async function init(nextCallbacks) {
    callbacks = nextCallbacks || {};
    if (!isConfigured()) {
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

  async function syncNow(localSavedMap) {
    if (!client || !currentUser || isSyncing) {
      return localSavedMap;
    }
    isSyncing = true;
    notifySyncState("syncing", "Đang đồng bộ...");
    try {
      const { data, error } = await client
        .from("saved_items")
        .select("item_id, saved, status, note, snapshot, updated_at")
        .eq("user_id", currentUser.id);
      if (error) throw error;

      const remoteRows = Array.isArray(data) ? data : [];
      const remoteById = {};
      for (const row of remoteRows) {
        const parsedTs = Date.parse(row.updated_at);
        remoteById[row.item_id] = {
          saved: Boolean(row.saved),
          status: row.status || "interested",
          note: typeof row.note === "string" ? row.note : "",
          snapshot: row.snapshot || null,
          updatedAt: Number.isFinite(parsedTs) ? parsedTs : 0,
        };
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
          toPush.push({
            user_id: currentUser.id,
            item_id: itemId,
            saved: Boolean(localEntry.saved),
            status: localEntry.status || "none",
            note: localEntry.note || "",
            snapshot: localEntry.snapshot || null,
            updated_at: new Date(localEntry.updatedAt || Date.now()).toISOString(),
          });
        } else if (!localEntry && remoteEntry) {
          merged[itemId] = remoteEntry;
        } else if (localEntry && remoteEntry) {
          const localTs = Number(localEntry.updatedAt || 0);
          const remoteTs = Number(remoteEntry.updatedAt || 0);
          if (remoteTs >= localTs) {
            merged[itemId] = remoteEntry;
          } else {
            merged[itemId] = localEntry;
            toPush.push({
              user_id: currentUser.id,
              item_id: itemId,
              saved: Boolean(localEntry.saved),
              status: localEntry.status || "none",
              note: localEntry.note || "",
              snapshot: localEntry.snapshot || null,
              updated_at: new Date(localTs || Date.now()).toISOString(),
            });
          }
        }
      }

      if (toPush.length > 0) {
        const { error: upsertErr } = await client
          .from("saved_items")
          .upsert(toPush, { onConflict: "user_id,item_id" });
        if (upsertErr) throw upsertErr;
      }

      notifySyncState("synced", "Đã đồng bộ Cloud");
      if (typeof callbacks.onRemoteDataMerged === "function") {
        callbacks.onRemoteDataMerged(merged);
      }
      return merged;
    } catch (err) {
      notifySyncState("error", err?.message || "Lỗi đồng bộ Cloud");
      throw err;
    } finally {
      isSyncing = false;
    }
  }

  async function upsertItem(itemId, entry) {
    if (!client || !currentUser || !entry) return;
    notifySyncState("syncing", "Đang lưu Cloud...");
    try {
      const { error } = await client.from("saved_items").upsert(
        {
          user_id: currentUser.id,
          item_id: itemId,
          saved: Boolean(entry.saved),
          status: entry.status || "none",
          note: entry.note || "",
          snapshot: entry.snapshot || null,
          updated_at: new Date(entry.updatedAt || Date.now()).toISOString(),
        },
        { onConflict: "user_id,item_id" }
      );
      if (error) throw error;
      notifySyncState("synced", "Đã đồng bộ Cloud");
    } catch (err) {
      notifySyncState("error", err?.message || "Chưa lưu được lên Cloud");
    }
  }

  async function deleteItem(itemId) {
    if (!client || !currentUser || !itemId) return;
    notifySyncState("syncing", "Đang cập nhật Cloud...");
    try {
      const { error } = await client
        .from("saved_items")
        .delete()
        .eq("user_id", currentUser.id)
        .eq("item_id", itemId);
      if (error) throw error;
      notifySyncState("synced", "Đã đồng bộ Cloud");
    } catch (err) {
      notifySyncState("error", err?.message || "Chưa xóa được trên Cloud");
    }
  }

  async function loadAlertSubscription() {
    const defaults = {
      enabled: false,
      levels: ["Intern", "Junior"],
      roles: ["Fullstack"],
      keywords: "",
    };
    if (!client || !currentUser) return defaults;
    const { data, error } = await client
      .from("alert_subscriptions")
      .select("enabled, levels, roles, keywords, last_sent_at")
      .eq("user_id", currentUser.id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return defaults;
    return {
      enabled: Boolean(data.enabled),
      levels: Array.isArray(data.levels) ? data.levels : ["Intern", "Junior"],
      roles: Array.isArray(data.roles) ? data.roles : ["Fullstack"],
      keywords: typeof data.keywords === "string" ? data.keywords : "",
      lastSentAt: data.last_sent_at || null,
    };
  }

  async function saveAlertSubscription(prefs) {
    if (!client || !currentUser) {
      throw new Error("Bạn cần đăng nhập để lưu cài đặt email.");
    }
    if (!currentUser.email) {
      throw new Error("Tài khoản hiện tại chưa có địa chỉ email.");
    }
    const payload = {
      user_id: currentUser.id,
      email: currentUser.email,
      enabled: Boolean(prefs.enabled),
      levels: Array.isArray(prefs.levels) && prefs.levels.length > 0 ? prefs.levels : ["Intern"],
      roles: Array.isArray(prefs.roles) && prefs.roles.length > 0 ? prefs.roles : ["Fullstack"],
      keywords: String(prefs.keywords || "").trim(),
      updated_at: new Date().toISOString(),
    };
    const { error } = await client
      .from("alert_subscriptions")
      .upsert(payload, { onConflict: "user_id" });
    if (error) throw error;
    return payload;
  }

  window.CloudSync = {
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
    deleteItem,
    loadAlertSubscription,
    saveAlertSubscription,
    trackEvent,
  };
})();
