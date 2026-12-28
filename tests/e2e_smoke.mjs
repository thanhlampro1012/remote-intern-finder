#!/usr/bin/env node
/**
 * Zero-dependency headless Chrome E2E smoke test via Chrome DevTools Protocol (CDP).
 * Works on Windows (Chrome/Edge) and Linux CI (ubuntu-latest google-chrome/chromium).
 */

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawn } from "node:child_process";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function parseArgs() {
  const args = process.argv.slice(2);
  let dir = "web";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dir" && args[i + 1]) {
      dir = args[++i];
    }
  }
  return { rootDir: path.resolve(process.cwd(), dir) };
}

function findChromeBinary() {
  const envBin = process.env.CHROME_BIN || process.env.CHROMIUM_BIN;
  if (envBin && fs.existsSync(envBin)) return envBin;
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : [
          "/usr/bin/google-chrome",
          "/usr/bin/google-chrome-stable",
          "/usr/bin/chromium",
          "/usr/bin/chromium-browser",
          "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        ];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error("Could not locate Chrome/Chromium/Edge binary. Set CHROME_BIN.");
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      const relPath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const filePath = path.resolve(rootDir, relPath);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      fs.createReadStream(filePath).pipe(res);
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function launchChrome(chromeBin) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rif-e2e-"));
  const debugPort = 9222 + Math.floor(Math.random() * 500);
  const proc = spawn(
    chromeBin,
    [
      "--headless=new",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--no-sandbox",
      "--window-size=1366,768",
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  let pageTarget = null;
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (resp.ok) {
        const list = await resp.json();
        pageTarget = list.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
        if (pageTarget) break;
      }
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 200));
  }

  if (!pageTarget) {
    proc.kill();
    throw new Error("Timed out waiting for headless Chrome DevTools endpoint.");
  }

  return {
    proc,
    wsUrl: pageTarget.webSocketDebuggerUrl,
    cleanup() {
      try {
        proc.kill();
      } catch (_) {}
      setTimeout(() => {
        try {
          fs.rmSync(userDataDir, { recursive: true, force: true });
        } catch (_) {}
      }, 400);
    },
  };
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval exception: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  close() {
    try {
      this.ws.close();
    } catch (_) {}
  }
}

function assert(cond, message) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${message}`);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  const { rootDir } = parseArgs();
  const chromeBin = findChromeBinary();
  const { server, baseUrl } = await startStaticServer(rootDir);
  const chrome = await launchChrome(chromeBin);
  const cdp = new CdpClient(chrome.wsUrl);

  const pageErrors = [];
  const consoleErrors = [];
  const sameOrigin4xx5xx = [];

  try {
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1366,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false,
    });

    cdp.on("Runtime.exceptionThrown", (params) => {
      pageErrors.push(params.exceptionDetails?.text || JSON.stringify(params));
    });
    cdp.on("Runtime.consoleAPICalled", (params) => {
      if (params.type === "error") {
        const txt = (params.args || []).map((a) => a.value || a.description || "").join(" ");
        // Ignore offline/third-party CDN or favicon errors if offline in sandbox
        if (txt.includes("127.0.0.1") || txt.toLowerCase().includes("content security policy") || txt.toLowerCase().includes("typeerror") || txt.toLowerCase().includes("referenceerror")) {
          consoleErrors.push(txt);
        }
      }
    });
    cdp.on("Network.responseReceived", (params) => {
      const url = params.response?.url || "";
      const status = params.response?.status || 0;
      if (url.startsWith(baseUrl) && status >= 400) {
        sameOrigin4xx5xx.push(`${status} ${url}`);
      }
    });

    // 1. Navigate & Wait for App Ready
    await cdp.send("Page.navigate", { url: `${baseUrl}/index.html` });
    for (let i = 0; i < 40; i++) {
      const ready = await cdp.evaluate(`document.querySelectorAll('#results-container .card').length > 0`);
      if (ready) break;
      await wait(150);
    }

    const initial = await cdp.evaluate(`({
      liveCount: Number(document.getElementById('tab-live-count')?.textContent || '0'),
      cards: document.querySelectorAll('#results-container .card').length,
      hasTrust: Boolean(window.AppTrust),
      hasSavedSearches: Boolean(window.AppSavedSearches),
      hasInsightsView: Boolean(window.AppInsightsView),
      hasCsp: Boolean(document.querySelector('meta[http-equiv="Content-Security-Policy"]')),
      hasReferrer: document.querySelector('meta[name="referrer"]')?.getAttribute('content') || '',
      hasVerifiedBadge: document.querySelectorAll('.badge-verified').length,
    })`);

    assert(initial.liveCount >= 100, `Expected >= 100 live jobs, got ${initial.liveCount}`);
    assert(initial.cards > 0, `Expected rendered cards > 0, got ${initial.cards}`);
    assert(initial.hasTrust && initial.hasSavedSearches && initial.hasInsightsView, "Missing modular namespaces");
    assert(initial.hasCsp, "Missing Content-Security-Policy meta tag");
    assert(initial.hasReferrer === "strict-origin-when-cross-origin", `Unexpected referrer: ${initial.hasReferrer}`);

    // 2. Test Vietnam Preset + Saved Search Save/Apply/Delete
    await cdp.evaluate(`document.querySelector('#presets-list [data-live-preset="vietnam"]')?.click()`);
    await wait(150);
    const vnState = await cdp.evaluate(`({
      resultsText: document.getElementById('results-count-text')?.textContent || '',
      cards: document.querySelectorAll('#results-container .card').length,
      saveBtnHidden: document.getElementById('save-search-btn')?.hidden,
    })`);
    assert(vnState.cards > 0, `Vietnam preset returned 0 cards (${vnState.resultsText})`);
    assert(vnState.saveBtnHidden === false, "Save search button should be visible when Vietnam preset is active");

    await cdp.evaluate(`document.getElementById('save-search-btn')?.click()`);
    await wait(120);
    const savedBar = await cdp.evaluate(`({
      barHidden: document.getElementById('saved-searches-bar')?.hidden,
      chipCount: document.querySelectorAll('.saved-search-chip').length,
    })`);
    assert(savedBar.barHidden === false && savedBar.chipCount === 1, "Saved searches bar did not render saved filter");

    // Reset, re-apply saved search, then remove it
    await cdp.evaluate(`document.getElementById('clear-all-filters-btn')?.click()`);
    await wait(100);
    await cdp.evaluate(`document.querySelector('.saved-search-apply')?.click()`);
    await wait(120);
    const reappliedText = await cdp.evaluate(`document.getElementById('results-count-text')?.textContent || ''`);
    assert(reappliedText === vnState.resultsText, "Re-applying saved search did not restore exact results");
    await cdp.evaluate(`document.querySelector('.saved-search-remove')?.click()`);
    await wait(100);

    // 3. Test Hide US Work Auth & Diacritic-insensitive Search
    await cdp.evaluate(`document.getElementById('clear-all-filters-btn')?.click()`);
    await wait(100);
    await cdp.evaluate(`
      const inp = document.getElementById('search-input');
      inp.value = 'viet nam';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    `);
    await wait(350);
    const searchCheck = await cdp.evaluate(`({
      cards: document.querySelectorAll('#results-container .card').length,
      marks: document.querySelectorAll('#results-container .card mark').length,
    })`);
    assert(searchCheck.cards > 0, "Vietnamese diacritic-free search returned 0 cards");

    // Clear search
    await cdp.evaluate(`document.getElementById('search-clear-btn')?.click()`);
    await wait(150);

    // 3b. Test Data Freshness Badge & Empty State Active Filter Chips
    const freshnessCheck = await cdp.evaluate(`({
      hidden: document.getElementById('data-freshness-badge')?.hidden,
      text: document.getElementById('data-freshness-badge')?.textContent || '',
      level: document.getElementById('data-freshness-badge')?.dataset?.freshnessLevel || '',
    })`);
    assert(freshnessCheck.hidden === false && freshnessCheck.text.length > 0 && ["fresh", "aging", "stale"].includes(freshnessCheck.level), `Data freshness badge missing: ${JSON.stringify(freshnessCheck)}`);

    await cdp.evaluate(`(() => {
      document.querySelector('#presets-list [data-live-preset="vietnam"]')?.click();
      const searchEl = document.getElementById('search-input');
      searchEl.value = 'khong_ton_tai_xyz_999';
      searchEl.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await wait(350);
    const emptyCheck = await cdp.evaluate(`({
      emptyHidden: document.getElementById('empty-state')?.hidden,
      filtersHidden: document.getElementById('empty-active-filters')?.hidden,
      chipCount: document.querySelectorAll('#empty-active-filters [data-clear-type]').length,
      hasQueryChip: Boolean(document.querySelector('#empty-active-filters [data-clear-type="query"]')),
      hasPlaceChip: Boolean(document.querySelector('#empty-active-filters [data-clear-type="livePlace"]')),
    })`);
    assert(emptyCheck.emptyHidden === false && emptyCheck.filtersHidden === false && emptyCheck.chipCount >= 2 && emptyCheck.hasQueryChip && emptyCheck.hasPlaceChip, `Empty state active filter chips failed: ${JSON.stringify(emptyCheck)}`);
    // Bỏ riêng chip query từ Empty State -> kết quả Vietnam hiện lại
    await cdp.evaluate(`document.querySelector('#empty-active-filters [data-clear-type="query"]')?.click()`);
    await wait(150);
    const recoveredCards = await cdp.evaluate(`document.querySelectorAll('#results-container .card').length`);
    assert(recoveredCards > 0, "Removing query chip from Empty State did not recover matching jobs");
    await cdp.evaluate(`document.getElementById('clear-all-filters-btn')?.click()`);
    await wait(120);

    // 4. Test Detail Modal + Trust Banner + Report Link
    await cdp.evaluate(`document.querySelector('#results-container .card [data-action="detail"]')?.click()`);
    await wait(150);
    const detailCheck = await cdp.evaluate(`({
      open: !document.getElementById('detail-modal')?.hidden,
      trustVisible: !document.getElementById('modal-trust-banner')?.hidden,
      trustText: document.getElementById('modal-trust-banner')?.textContent || '',
      reportHref: document.getElementById('modal-report-link')?.getAttribute('href') || '',
    })`);
    assert(detailCheck.open, "Detail modal did not open");
    assert(detailCheck.trustVisible && detailCheck.trustText.includes("An toàn ứng tuyển"), "Trust banner missing safety tip");
    assert(detailCheck.reportHref.includes("report_suspicious_or_dead.md"), "Report link missing template");
    await cdp.evaluate(`document.getElementById('modal-close-btn')?.click()`);
    await wait(100);

    // 5. Test Bookmark + Kanban View
    await cdp.evaluate(`document.querySelector('#results-container .card [data-action="bookmark"]')?.click()`);
    await wait(120);
    await cdp.evaluate(`document.getElementById('header-saved-btn')?.click()`);
    await wait(200);
    const kanbanCheck = await cdp.evaluate(`({
      savedBadge: Number(document.getElementById('saved-count-badge')?.textContent || '0'),
      cols: document.querySelectorAll('.kanban-col').length,
      cards: document.querySelectorAll('.kanban-card').length,
      heroHidden: Boolean(document.getElementById('hero-stats')?.hidden),
    })`);
    assert(kanbanCheck.savedBadge === 1 && kanbanCheck.cols === 4 && kanbanCheck.cards === 1, `Kanban failed: ${JSON.stringify(kanbanCheck)}`);
    assert(kanbanCheck.heroHidden, "Hero stats should hide in Kanban mode");
    await cdp.evaluate(`document.getElementById('header-saved-btn')?.click()`);
    await wait(150);

    // 6. Test Insights & Hiring News Modal
    await cdp.evaluate(`document.getElementById('insights-open-btn')?.click()`);
    await wait(150);
    const insightsCheck = await cdp.evaluate(`({
      open: !document.getElementById('insights-modal')?.hidden,
      kpis: document.querySelectorAll('.insight-kpi').length,
      newsCards: document.querySelectorAll('.news-card').length,
      badNewsRel: [...document.querySelectorAll('.news-card')].filter((a) => !a.rel.includes('noopener')).length,
    })`);
    assert(insightsCheck.open && insightsCheck.kpis === 4, `Insights KPIs failed: ${JSON.stringify(insightsCheck)}`);
    assert(insightsCheck.newsCards >= 5 && insightsCheck.badNewsRel === 0, `Hiring news check failed: ${JSON.stringify(insightsCheck)}`);
    await cdp.evaluate(`document.getElementById('insights-close-btn')?.click()`);
    await wait(100);

    // 7. Test Resources Lazy Load & Theme Toggle
    await cdp.evaluate(`document.getElementById('tab-resources-btn')?.click()`);
    for (let i = 0; i < 30; i++) {
      const cnt = await cdp.evaluate(`Number(document.getElementById('tab-resources-count')?.textContent || '0')`);
      if (cnt > 100) break;
      await wait(150);
    }
    const resCount = await cdp.evaluate(`Number(document.getElementById('tab-resources-count')?.textContent || '0')`);
    assert(resCount >= 400, `Resources lazy load failed, count=${resCount}`);

    // Lần đầu mở, trang theo cài đặt sáng tối của máy, nên chỉ kiểm tra là nút đổi qua đổi lại được
    const readTheme = `document.documentElement.getAttribute('data-theme')`;
    const themeBefore = await cdp.evaluate(readTheme);
    await cdp.evaluate(`document.getElementById('theme-toggle-btn')?.click()`);
    const themeAfter = await cdp.evaluate(readTheme);
    await cdp.evaluate(`document.getElementById('theme-toggle-btn')?.click()`);
    const themeBack = await cdp.evaluate(readTheme);
    assert(themeBefore && themeAfter && themeBefore !== themeAfter && themeBack === themeBefore, `Theme toggle failed: ${themeBefore} > ${themeAfter} > ${themeBack}`);

    // 8. Test Mobile 390x844 Viewport (Zero Horizontal Overflow)
    await cdp.evaluate(`document.getElementById('tab-live-btn')?.click()`);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await wait(250);
    const mobileLayout = await cdp.evaluate(`({
      scrollW: document.documentElement.scrollWidth,
      innerW: window.innerWidth,
    })`);
    assert(
      mobileLayout.scrollW <= mobileLayout.innerW + 2,
      `Mobile horizontal overflow detected: scrollWidth=${mobileLayout.scrollW} > innerWidth=${mobileLayout.innerW}`
    );

    assert(pageErrors.length === 0, `Uncaught page exceptions: ${pageErrors.join(" | ")}`);
    assert(consoleErrors.length === 0, `Console/CSP errors: ${consoleErrors.join(" | ")}`);
    assert(sameOrigin4xx5xx.length === 0, `Same-origin HTTP errors: ${sameOrigin4xx5xx.join(", ")}`);

    console.log(
      `E2E SMOKE PASS (${path.basename(rootDir)}): live=${initial.liveCount}, vnCards=${vnState.cards}, ` +
        `verifiedBadges=${initial.hasVerifiedBadge}, news=${insightsCheck.newsCards}, resources=${resCount}, ` +
        `mobileWidth=${mobileLayout.scrollW}/${mobileLayout.innerW}, errors=0`
    );
  } finally {
    cdp.close();
    chrome.cleanup();
    server.close();
  }
}

run().catch((err) => {
  console.error("E2E SMOKE FAIL:", err.message || err);
  process.exit(1);
});
