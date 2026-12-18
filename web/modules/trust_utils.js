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

  function getTrustSummary(item, kind) {
    const safeUrl = sanitizeHttpUrl(item?.url || "");
    const host = item?.domain || extractHost(safeUrl);
    const isHttps = safeUrl.startsWith("https://");
    const isShortener = Boolean(host && SHORTENER_HOSTS.has(host));

    if (kind === "custom") {
      if (!safeUrl) {
        return {
          tier: "custom",
          badge: "Tự nhập",
          label: "Mục do bạn tự thêm vào Kanban cá nhân (chưa gắn đường dẫn).",
          isHttps: true,
        };
      }
      if (!isHttps || isShortener) {
        return {
          tier: "warn",
          badge: "Cần tự kiểm tra",
          label: `Đường dẫn bạn tự nhập (${host || safeUrl}) không dùng HTTPS chuẩn hoặc là link rút gọn — kiểm tra kỹ trước khi nộp hồ sơ.`,
          isHttps: false,
        };
      }
      return {
        tier: "custom",
        badge: "Tự nhập · HTTPS",
        label: `Mục tự nhập qua HTTPS (${host}). Hãy đối chiếu đúng tên miền chính thức của công ty trước khi gửi CV.`,
        isHttps: true,
      };
    }

    if (safeUrl && (!isHttps || isShortener)) {
      return {
        tier: "warn",
        badge: "Lưu ý HTTP",
        label: `Trang đích (${host || "không rõ"}) dùng kết nối HTTP cũ. Không nhập mật khẩu hoặc thông tin nhạy cảm trên trang không có HTTPS.`,
        isHttps: false,
      };
    }

    if (kind === "live" && isVerifiedAtsItem(item)) {
      return {
        tier: "verified",
        badge: "ATS chính hãng",
        label: `Xác thực trực tiếp từ cổng tuyển dụng chính thức (${host || item.source}) qua HTTPS.`,
        isHttps: true,
      };
    }

    return {
      tier: "curated",
      badge: "Nguồn đã kiểm lọc",
      label: `Tổng hợp từ nguồn công khai uy tín (${item?.source || item?.category || host}) qua HTTPS, đã qua bộ lọc chống spam/scam tự động.`,
      isHttps: true,
    };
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

  global.AppTrust = {
    escapeHtml,
    foldVi,
    sanitizeHttpUrl,
    extractHost,
    isVerifiedAtsItem,
    getTrustSummary,
    buildSuspiciousReportUrl,
  };
})(window);
