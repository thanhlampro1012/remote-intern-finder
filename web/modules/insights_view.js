(function (global) {
  "use strict";

  function agoText(ts) {
    return global.AppAdText.agoText(ts);
  }

  function newsHtml(item, h) {
    const url = h.sanitizeHttpUrl(item.url);
    if (!url) return "";
    return `
      <article class="news-item">
        <h4><a class="news-card" href="${h.escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${h.escapeHtml(item.title || "")}</a></h4>
        ${item.summary ? `<p>${h.escapeHtml(item.summary)}</p>` : ""}
        <p class="ad-foot">${h.escapeHtml([item.source, agoText(item.publishedTs)].filter(Boolean).join(", "))}</p>
      </article>`;
  }

  function barsHtml(entries, attr, h) {
    const max = Math.max(1, ...entries.map((e) => e.count));
    return `<div class="bars">${entries
      .map((e) => {
        const inner = `<span class="bar-name">${h.escapeHtml(e.label)}</span><span class="bar-count">${e.count}</span><span class="bar-line" aria-hidden="true"><i style="width:${Math.max(1, (e.count / max) * 100).toFixed(1)}%"></i></span>`;
        return attr ? `<button type="button" class="bar" ${attr}="${h.escapeHtml(e.value)}">${inner}</button>` : `<div class="bar">${inner}</div>`;
      })
      .join("")}</div>`;
  }

  function renderInsightsHtml(liveData, helpers) {
    const h = helpers;
    const Ad = global.AppAdText;
    const jobs = Array.isArray(liveData?.jobs) ? liveData.jobs : [];
    if (jobs.length === 0) return { subtitle: "", html: "<p>Chưa có tin nào để đếm.</p>" };

    const skip = new Set(["Intern", "Junior", "Worldwide", "APAC", "Vietnam", "Fullstack", "Mobile", "AI/ML/Data", "DevOps/Cloud"]);
    const tally = (pick) => {
      const map = new Map();
      for (const j of jobs) for (const key of [].concat(pick(j))) if (key) map.set(key, (map.get(key) || 0) + 1);
      return [...map].map(([value, count]) => ({ value, label: value, count })).sort((a, b) => b.count - a.count);
    };

    const early = jobs.filter(Ad.isEarly).length;
    const fromVn = jobs.filter((j) => Ad.matchesPlace(j, "vnok")).length;
    const both = jobs.filter((j) => Ad.isEarly(j) && Ad.matchesPlace(j, "vnok")).length;
    const pay = jobs.filter((j) => j.salary && j.salary.trim()).length;

    const tech = tally((j) => (j.tags || []).filter((t) => !skip.has(t))).slice(0, 8).map((e) => ({ ...e, label: h.tagName(e.value) }));
    const roles = tally((j) => j.roleFocus).map((e) => ({ ...e, label: Ad.roleName(e.value).replace(/^./, (c) => c.toUpperCase()) }));
    const placeNames = { vietnam: "Tại Việt Nam", remote: "Từ xa, nhận người ở Việt Nam", unclear: "Từ xa, chưa rõ nhận nước nào", asia: "Quanh châu Á, phải sang đó", abroad: "Nước khác" };
    const places = tally((j) => Ad.reach(j).id).map((e) => ({ ...e, label: placeNames[e.value] }));
    const levels = tally((j) => Ad.levelName(j.level) || "Tin không ghi cấp bậc");
    const news = Array.isArray(liveData.hiringNews) ? liveData.hiringNews : [];

    const html = `
      <p class="market-lede">Trong <b class="insight-kpi">${jobs.length} tin</b> của số này, <b class="insight-kpi">${early} tin</b> nhận thực tập hoặc người mới ra trường và <b class="insight-kpi">${fromVn} tin</b> làm được từ Việt Nam. Hợp cả hai điều đó thì chỉ còn <b class="insight-kpi">${both} tin</b>.${pay ? ` Có ${pay} tin ghi rõ mức lương.` : ""}</p>
      <div class="market-grid">
        <section><h3>Làm ở đâu</h3>${barsHtml(places, "data-insight-place", h)}</section>
        <section><h3>Mảng nào tuyển nhiều</h3>${barsHtml(roles, "data-insight-role", h)}</section>
        <section><h3>Công nghệ được nhắc tên</h3>${barsHtml(tech, "data-insight-tag", h)}</section>
        <section><h3>Cấp bậc</h3>${barsHtml(levels, "", h)}</section>
      </div>
      ${news.length ? `<section class="news"><h3>Tin trong nghề</h3><div class="news-cols">${news.map((n) => newsHtml(n, h)).join("")}</div></section>` : ""}`;
    const when = liveData.fetchedAt ? h.formatUpdatedTime(liveData.fetchedAt) : "";
    return { subtitle: `Đếm từ các tin lấy ngày ${when}. Bấm vào một dòng để đọc đúng những tin đó.`, html };
  }

  global.AppInsightsView = { renderInsightsHtml };
})(typeof window !== "undefined" ? window : globalThis);
