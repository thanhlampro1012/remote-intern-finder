(function (global) {
  "use strict";

  function newsCategoryClass(cat) {
    if (cat === "Thị trường VN") return "is-vn";
    if (cat === "SEA / APAC") return "is-apac";
    if (cat === "Kinh nghiệm & Career") return "is-career";
    return "is-global";
  }

  function renderInsightsHtml(liveData, helpers) {
    const escapeHtml = helpers.escapeHtml;
    const sanitizeHttpUrl = helpers.sanitizeHttpUrl;
    const formatRelativeTime = helpers.formatRelativeTime;
    const formatUpdatedTime = helpers.formatUpdatedTime;

    const jobs = Array.isArray(liveData?.jobs) ? liveData.jobs : [];
    const total = jobs.length;
    if (total === 0) {
      return {
        subtitle: "Chưa có dữ liệu Live Jobs để phân tích.",
        html: `<div class="resources-loading-state">Chưa có dữ liệu Live Jobs để phân tích.</div>`,
      };
    }

    const internJrCount = jobs.filter((j) => j.level === "Intern" || j.level === "Junior").length;
    const vnFriendlyCount = jobs.filter(
      (j) =>
        (j.region === "Vietnam" ||
          j.region === "Worldwide" ||
          j.region === "APAC" ||
          (j.tags || []).includes("Vietnam")) &&
        !j.workAuth
    ).length;
    const verifiedAtsCount = jobs.filter((j) =>
      global.AppTrust ? global.AppTrust.isVerifiedAtsItem(j) : j.trustTier === "verified_ats"
    ).length;
    const hiringNews = Array.isArray(liveData?.hiringNews) ? liveData.hiringNews : [];

    const skipTags = new Set(["Intern", "Junior", "Worldwide", "APAC", "Vietnam"]);
    const techCounts = {};
    const roleCounts = {};
    const regionCounts = {};
    const levelCounts = {};

    for (const j of jobs) {
      roleCounts[j.roleFocus || "Software/Other"] = (roleCounts[j.roleFocus || "Software/Other"] || 0) + 1;
      regionCounts[j.region || "Other"] = (regionCounts[j.region || "Other"] || 0) + 1;
      levelCounts[j.level || "All Levels"] = (levelCounts[j.level || "All Levels"] || 0) + 1;
      for (const t of j.tags || []) {
        if (!skipTags.has(t)) {
          techCounts[t] = (techCounts[t] || 0) + 1;
        }
      }
    }

    const sortEntries = (obj, limit) =>
      Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .slice(0, limit);

    const renderBars = (entries, opts) => {
      const maxVal = entries.length > 0 ? entries[0][1] : 1;
      return entries
        .map(([label, count]) => {
          const pctWidth = Math.max(6, Math.round((count / maxVal) * 100));
          const pctTotal = Math.round((count / total) * 100);
          const barCls = opts.color ? ` is-${opts.color}` : "";
          const inner = `
            <div class="insight-bar-meta">
              <span class="insight-bar-label">${escapeHtml(label)}</span>
              <span class="insight-bar-val">${count} (${pctTotal}%)</span>
            </div>
            <div class="insight-bar-track"><div class="insight-bar-fill${barCls}" style="width:${pctWidth}%"></div></div>
          `;
          if (opts.dataAttr) {
            return `<button type="button" class="insight-bar-row" ${opts.dataAttr}="${escapeHtml(label)}" title="Bấm để lọc theo ${escapeHtml(label)}">${inner}</button>`;
          }
          return `<div class="insight-bar-row">${inner}</div>`;
        })
        .join("");
    };

    const updated = liveData?.fetchedAt ? formatUpdatedTime(liveData.fetchedAt) : "";
    const newsText = hiringNews.length > 0 ? ` và ${hiringNews.length} bản tin tuyển dụng` : "";
    const subtitle = `Tổng hợp từ ${total} tin Tech đang mở${newsText}${updated ? ` (cập nhật ${updated})` : ""} — bấm vào thanh để lọc ngay`;

    const newsSectionHtml =
      hiringNews.length > 0
        ? `
      <section class="insights-news-section" aria-label="Bản tin thị trường tuyển dụng IT">
        <div class="insights-news-header">
          <div>
            <h3>Bản tin Thị trường Tuyển dụng (${hiringNews.length})</h3>
            <p class="insights-news-sub">Tổng hợp tự động từ ITviec Blog, Tech in Asia, Dev.to &amp; Hacker News (HTTPS đã kiểm lọc)</p>
          </div>
        </div>
        <div class="insights-news-grid">
          ${hiringNews
            .map((item) => {
              const safeUrl = sanitizeHttpUrl(item.url);
              if (!safeUrl) return "";
              const relTime = item.publishedTs ? formatRelativeTime(item.publishedTs) : "";
              return `
                <a class="news-card" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">
                  <div class="news-card-meta">
                    <span class="news-cat-badge ${newsCategoryClass(item.category)}">${escapeHtml(item.category || "Tin tức")}</span>
                    <span class="news-source">${escapeHtml(item.source || "")}${relTime ? ` • ${escapeHtml(relTime)}` : ""}</span>
                  </div>
                  <h4 class="news-card-title">${escapeHtml(item.title || "")}</h4>
                  ${item.summary ? `<p class="news-card-summary">${escapeHtml(item.summary)}</p>` : ""}
                </a>
              `;
            })
            .join("")}
        </div>
      </section>
    `
        : "";

    const html = `
      <div class="insights-kpi-row">
        <div class="insight-kpi"><strong>${total}</strong><span>Tổng tin Tech đang mở</span></div>
        <div class="insight-kpi"><strong>${internJrCount} (${Math.round((internJrCount / total) * 100)}%)</strong><span>Intern &amp; Junior</span></div>
        <div class="insight-kpi"><strong>${vnFriendlyCount}</strong><span>Phù hợp từ VN (VN/APAC/WW)</span></div>
        <div class="insight-kpi"><strong>${verifiedAtsCount} (${Math.round((verifiedAtsCount / total) * 100)}%)</strong><span>Cổng ATS chính hãng</span></div>
      </div>

      <div class="insights-grid">
        <section class="insight-card">
          <h3>Top Tech Stack được tuyển nhiều</h3>
          <div class="insight-bar-list">${renderBars(sortEntries(techCounts, 8), { dataAttr: "data-insight-tag", color: "" })}</div>
        </section>

        <section class="insight-card">
          <h3>Mảng công việc (Role Focus)</h3>
          <div class="insight-bar-list">${renderBars(sortEntries(roleCounts, 8), { dataAttr: "data-insight-role", color: "purple" })}</div>
        </section>

        <section class="insight-card">
          <h3>Phân bố Khu vực (Region)</h3>
          <div class="insight-bar-list">${renderBars(sortEntries(regionCounts, 6), { dataAttr: "data-insight-region", color: "green" })}</div>
        </section>

        <section class="insight-card">
          <h3>Phân bố Cấp bậc (Level)</h3>
          <div class="insight-bar-list">${renderBars(sortEntries(levelCounts, 5), { dataAttr: "", color: "amber" })}</div>
        </section>
      </div>

      ${newsSectionHtml}
    `;

    return { subtitle, html };
  }

  global.AppInsightsView = {
    renderInsightsHtml,
  };
})(window);
