// Test phần đọc tin, việc cần làm tiếp, thư mẫu và cách tìm đã nhớ. Chạy: node --test tests/modules.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const web = new URL("../web/", import.meta.url);
const store = new Map();
const box = {
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
  addEventListener() {}, setTimeout() {}, console,
};
box.window = box;
vm.createContext(box);
for (const f of ["trust_utils", "ad_text", "next_steps", "letters", "saved_searches"]) {
  vm.runInContext(fs.readFileSync(fileURLToPath(new URL(`modules/${f}.js`, web)), "utf8"), box);
}
const { AppTrust: trust, AppAdText: ad, AppNextSteps: next, AppLetters: letters, AppSavedSearches: searches } = box;
const reach = (location, more = {}) => ad.reach({ location, title: "Engineer", ...more }).id;

test("tin ở Việt Nam", () => {
  assert.equal(reach("Ho Chi Minh City, Vietnam"), "vietnam");
  assert.equal(reach("Hà Nội"), "vietnam");
  assert.equal(reach("Remote, Vietnam"), "vietnam");
});

test("làm từ xa mà phải ở nước khác thì không tính là làm được từ Việt Nam", () => {
  for (const place of ["Remote, US", "Remote (US)", "Remote, Israel", "Remote, KSA", "Remote, AMER", "Remote - Germany"]) {
    assert.equal(reach(place), "abroad", place);
    assert.equal(ad.matchesPlace({ location: place, title: "Engineer" }, "vnok"), false, place);
  }
  assert.equal(reach("Remote", { title: "Engineer, UK" }), "abroad");
  assert.equal(reach("Worldwide", { workAuth: "US Only" }), "abroad");
});

test("tin nói rõ nhận khắp nơi khác với tin chỉ ghi Remote", () => {
  assert.equal(reach("Worldwide"), "remote");
  assert.equal(reach("Remote, Global"), "remote");
  assert.equal(reach("Remote"), "unclear");
});

test("tên nơi làm", () => {
  assert.equal(ad.placeText("Ho Chi Minh City, Ho Chi Minh City, Vietnam"), "TP. Hồ Chí Minh");
  assert.equal(ad.placeText("Canada, Poland, UK, Germany, France"), "Canada, Ba Lan, Anh và 2 nơi nữa");
  assert.equal(ad.placeText(""), "");
});

test("lương ghi như trong tin, chỉ thêm đơn vị khi chắc chắn", () => {
  assert.equal(ad.salaryText("USD 60,000 - 80,000"), "60.000 đến 80.000 USD mỗi năm");
  assert.equal(ad.salaryText("USD 30 - 45"), "30 đến 45 USD mỗi giờ");
  assert.equal(ad.salaryText("USD 2,000 - 3,000"), "2.000 đến 3.000 USD");
  assert.equal(ad.salaryText("Thỏa thuận"), "Thỏa thuận");
  assert.equal(ad.salaryText(""), "");
});

test("mô tả không lọt thẻ HTML, câu tự điền bị bỏ", () => {
  assert.equal(ad.plainText("<p>Build <b>APIs</b> &amp; tools</p><div cla"), "Build APIs & tools");
  assert.equal(ad.bodyText({ description: "Tuyển dụng trực tiếp tại ACME (HCMC)" }), "");
});

test("trang nhất không in tin nào hai lần", () => {
  const jobs = Array.from({ length: 12 }, (_, i) => ({ id: `j${i}`, company: i < 8 ? "A" : `C${i}`, level: i % 2 ? "Intern" : "Senior", location: "Hanoi, Vietnam", title: "Dev" }));
  const page = ad.frontPage(jobs, 4);
  const ids = page.flatMap((r) => r.shown.map((j) => j.id));
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(page.every((r) => r.shown.length <= 4 && r.shown.length > 0));
});

test("việc cần làm tiếp chỉ dựa vào ngày đã ghi", () => {
  const today = "2026-12-22";
  const kinds = (r) => next.nextSteps([{ id: "1", company: "ACME", ...r }], today).map((s) => s.kind).join();
  assert.equal(kinds({ status: "applied", appliedAt: "2026-12-15" }), "followup");
  assert.equal(kinds({ status: "applied", appliedAt: "2026-12-16" }), "");
  assert.equal(kinds({ status: "applied", appliedAt: "2026-12-01", interviewDate: "2026-12-23" }), "interview");
  assert.equal(kinds({ status: "interview", interviewDate: "2026-12-21" }), "thanks");
  assert.equal(kinds({ status: "interview", interviewDate: "2026-12-21", checklist: ["thankyou"] }), "");
  assert.equal(kinds({ status: "interested", deadline: "2026-12-22" }), "deadline");
  assert.equal(kinds({ status: "interested", deadline: "2026-12-20" }), "late");
  assert.equal(kinds({ status: "offer", interviewDate: "2026-12-23" }), "");
  assert.equal(kinds({ status: "ignored", deadline: "2026-12-23" }), "");
  assert.equal(kinds({ status: "interested", deadline: "hôm nào đó" }), "");
  assert.equal(next.sentThisWeek([{ appliedAt: "2026-12-22" }, { appliedAt: "2026-12-16" }, { appliedAt: "2026-12-15" }, {}], today), 2);
});

test("thư mẫu không viết thay kinh nghiệm của người dùng", () => {
  const item = { title: "Intern", company: "ACME", tags: ["Intern", "React"] };
  for (const lang of ["vi", "en"]) {
    for (const kind of ["apply", "followup", "thanks"]) {
      const text = letters.buildLetter(item, kind, lang, { appliedAt: "2026-12-10" });
      assert.match(text, /\[(họ tên|your name)\]/);
      assert.doesNotMatch(text, /undefined|null|Invalid/);
    }
  }
  assert.match(letters.buildLetter(item, "followup", "vi", { appliedAt: "2026-12-10" }), /ngày 10\/12/);
  assert.match(letters.buildLetter(item, "followup", "en", {}), /\[date\]/);
});

test("cách tìm nhớ từ bản cũ vẫn đọc được, dữ liệu hỏng bị bỏ qua", () => {
  store.set("arj_saved_searches_v1", JSON.stringify([
    { id: "ss-old", label: "Việc VN", filters: { livePreset: "vietnam", vnFriendly: true, tags: ["React"] } }, null, { id: "" }, 5,
  ]));
  const list = searches.loadSavedSearches();
  assert.equal(list.length, 1);
  assert.equal(list[0].filters.livePreset, "vietnam");
  assert.equal(list[0].filters.vnFriendly, true);
  store.set("arj_saved_searches_v1", "{hỏng");
  assert.equal(searches.loadSavedSearches().length, 0);
});

test("không nhớ trùng một cách tìm", () => {
  store.clear();
  const state = { query: "react", liveLevel: "intern", livePlace: "vietnam", tags: [] };
  assert.equal(searches.saveSearchFromState({}, "", ad).reason, "empty");
  assert.equal(searches.saveSearchFromState(state, "", ad).ok, true);
  assert.equal(searches.saveSearchFromState(state, "", ad).reason, "duplicate");
});

test("huy hiệu độ mới dữ liệu tính đúng từ fetchedAt thật, không bịa ngày", () => {
  const baseMs = Date.parse("2026-12-18T12:00:00+00:00");
  const fresh = trust.getDataFreshness("2026-12-18T10:00:00+00:00", baseMs);
  assert.equal(fresh.level, "fresh");
  assert.match(fresh.label, /2 giờ trước/);

  const aging = trust.getDataFreshness("2026-12-16T12:00:00+00:00", baseMs);
  assert.equal(aging.level, "aging");
  assert.match(aging.label, /2 ngày trước/);

  const stale = trust.getDataFreshness("2026-12-10T12:00:00+00:00", baseMs);
  assert.equal(stale.level, "stale");
  assert.match(stale.label, /8 ngày trước/);

  const future = trust.getDataFreshness("2026-12-20T12:00:00+00:00", baseMs);
  assert.equal(future.level, "fresh");
  assert.doesNotMatch(future.label, /-/);

  assert.equal(trust.getDataFreshness("", baseMs).level, "unknown");
  assert.equal(trust.getDataFreshness("not-a-date", baseMs).level, "unknown");
});

test("service worker không precache trùng cặp .js và .json", () => {
  const swText = fs.readFileSync(fileURLToPath(new URL("sw.js", web)), "utf8");
  assert.match(swText, /remote-intern-finder-v8/);
  assert.ok(swText.includes('"./live_jobs.js"'));
  assert.ok(!swText.includes('"./live_jobs.json"'));
  assert.ok(swText.includes('"./data.json"'));
  assert.ok(!swText.includes('"./data.js"'));
});
