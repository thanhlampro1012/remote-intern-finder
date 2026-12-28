(function (global) {
  "use strict";

  const VERIFIED_ATS_SUFFIXES = [
    "greenhouse.io",
    "smartrecruiters.com",
    "ashbyhq.com",
    "lever.co",
    "myworkdayjobs.com",
    "workday.com",
    "icims.com",
    "bamboohr.com",
    "breezy.hr",
    "recruitee.com",
    "rippling.com",
    "careers.google.com",
    "careers.microsoft.com",
    "amazon.jobs",
    "metacareers.com",
    "apple.com",
    "stripe.com",
    "careers.datadoghq.com",
    "careers.airbnb.com",
  ];

  const SHORTENER_HOSTS = new Set([
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "rb.gy",
    "cutt.ly",
    "shorturl.at",
  ]);

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function foldVi(str) {
    return String(str == null ? "" : str)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  function sanitizeHttpUrl(rawUrl) {
    const text = String(rawUrl || "").trim();
    if (!text) return "";
    try {
      const parsed = new URL(text);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
    } catch (_) {
      return "";
    }
    return "";
  }

  function extractHost(rawUrl) {
    try {
      return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
    } catch (_) {
      return "";
    }
  }

  function isVerifiedAtsItem(item) {
    if (!item || typeof item !== "object") return false;
    if (item.trustTier === "verified_ats") return true;
    if (item.source === "Vietnam/APAC ATS" || item.source === "Remote-First ATS") return true;
    const host = String(item.domain || extractHost(item.url)).toLowerCase().replace(/^www\./, "");
    if (!host) return false;
    return VERIFIED_ATS_SUFFIXES.some((s) => host === s || host.endsWith("." + s));
  }

  // Nói đúng điều biết chắc về nơi tin này được lấy, không tự chấm điểm uy tín thay người đọc.
  function getTrustSummary(item, kind) {
    const safeUrl = sanitizeHttpUrl(item?.url || "");
    const host = item?.domain || extractHost(safeUrl);
    const isHttps = safeUrl.startsWith("https://");
    const isShortener = Boolean(host && SHORTENER_HOSTS.has(host));

    if (kind === "custom" && !safeUrl) {
      return { tier: "custom", label: "Bạn tự dán tin này, chưa kèm link.", isHttps: true };
    }
    if (safeUrl && (!isHttps || isShortener)) {
      return {
        tier: "warn",
        label: isShortener
          ? `Link này đi qua trang rút gọn ${host}. Xem kỹ địa chỉ cuối cùng trước khi điền thông tin.`
          : `${host} chưa dùng kết nối bảo mật (https). Đừng điền mật khẩu hay giấy tờ cá nhân ở đó.`,
        isHttps: false,
      };
    }
    if (kind === "custom") {
      return { tier: "custom", label: `Bạn tự dán tin này, link dẫn tới ${host}.`, isHttps: true };
    }
    if (kind === "live" && item?.isSnapshot) {
      return { tier: "curated", label: `Link đã lưu dẫn tới ${host}.`, isHttps: true };
    }
    if (kind === "live" && isVerifiedAtsItem(item)) {
      return { tier: "verified", label: `Link dẫn thẳng tới trang nhận hồ sơ của công ty, tại ${host}.`, isHttps: true };
    }
    if (kind === "live") {
      return { tier: "curated", label: `Tin đăng lại từ ${host || item?.source}. Nên xem thêm trang của chính công ty trước khi gửi CV.`, isHttps: true };
    }
    return { tier: "curated", label: `Link dẫn tới ${host}.`, isHttps: true };
  }

  function buildSuspiciousReportUrl(repoBase, item, kind) {
    const base = String(repoBase || "https://github.com/thanhlampro1012/remote-intern-finder").replace(/\/+$/, "");
    const title = encodeURIComponent(`[Báo lỗi / Đáng ngờ] ${item?.title || "Không rõ tiêu đề"}`);
    const body = encodeURIComponent(
      [
        "### Thông tin mục cần kiểm tra",
        `- **ID:** ${item?.id || "—"}`,
        `- **Loại:** ${kind || "live"}`,
        `- **Tiêu đề:** ${item?.title || "—"}`,
        `- **Công ty / Nguồn:** ${item?.company || item?.source || item?.category || "—"}`,
        `- **Đường dẫn (URL):** ${item?.url || "—"}`,
        "",
        "### Lý do báo cáo",
        "- [ ] Link hỏng / 404 / hết hạn tuyển dụng",
        "- [ ] Nghi ngờ lừa đảo (đòi phí, yêu cầu chuyển tiền, domain giả mạo...)",
        "- [ ] Sai mảng hoặc sai khu vực / cấp bậc",
        "",
        "### Mô tả thêm",
        "- ",
      ].join("\n")
    );
    return `${base}/issues/new?template=report_suspicious_or_dead.md&title=${title}&body=${body}`;
  }

  function getDataFreshness(fetchedAt, nowMs) {
    if (!fetchedAt) {
      return { level: "unknown", label: "Chưa rõ giờ cập nhật", title: "", ageHours: null };
    }
    const ts = Date.parse(fetchedAt);
    if (!Number.isFinite(ts)) {
      return { level: "unknown", label: "Chưa rõ giờ cập nhật", title: String(fetchedAt), ageHours: null };
    }
    const now = typeof nowMs === "number" && Number.isFinite(nowMs) ? nowMs : Date.now();
    const diffMs = now - ts;
    const dt = new Date(ts);
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${pad(dt.getDate())}/${pad(dt.getMonth() + 1)}/${dt.getFullYear()} ${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
    if (diffMs < 0) {
      return { level: "fresh", label: `Bản dữ liệu ${stamp}`, title: `Mốc dữ liệu: ${fetchedAt}`, ageHours: 0 };
    }
    const ageHours = diffMs / 3600000;
    if (ageHours < 1) {
      const mins = Math.max(1, Math.floor(diffMs / 60000));
      return { level: "fresh", label: `Dữ liệu mới · ${mins} phút trước`, title: `Cập nhật lúc ${stamp}`, ageHours };
    }
    if (ageHours < 24) {
      const hours = Math.floor(ageHours);
      return { level: "fresh", label: `Dữ liệu mới · ${hours} giờ trước`, title: `Cập nhật lúc ${stamp}`, ageHours };
    }
    const days = Math.floor(ageHours / 24);
    if (ageHours <= 72) {
      return { level: "aging", label: `Cập nhật ${days} ngày trước`, title: `Cập nhật lúc ${stamp}`, ageHours };
    }
    return { level: "stale", label: `Dữ liệu cũ · ${days} ngày trước`, title: `Cập nhật lần cuối lúc ${stamp}`, ageHours };
  }

  global.AppTrust = {
    escapeHtml,
    foldVi,
    sanitizeHttpUrl,
    extractHost,
    isVerifiedAtsItem,
    getTrustSummary,
    buildSuspiciousReportUrl,
    getDataFreshness,
  };
})(typeof window !== "undefined" ? window : globalThis);
