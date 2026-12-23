(function (global) {
  "use strict";

  // Từ ngày tháng người dùng đã ghi trong sổ dán, rút ra việc cần làm tiếp. Không đoán thêm gì khác.

  const FOLLOW_UP_AFTER_DAYS = 7;
  const THANK_YOU_WITHIN_DAYS = 3;

  function dayDiff(isoDate, todayIso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate || "")) return null;
    return Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${todayIso}T00:00:00Z`)) / 86400000);
  }

  function whenText(days) {
    if (days === 0) return "hôm nay";
    if (days === 1) return "ngày mai";
    if (days === 2) return "ngày kia";
    return `${days} ngày nữa`;
  }

  // records: [{ id, title, company, status, appliedAt, deadline, interviewDate, checklist, gone }]
  function nextSteps(records, todayIso) {
    const steps = [];
    for (const r of records) {
      const who = r.company || r.title;
      if (r.status === "ignored" || r.status === "offer") continue;
      const iv = dayDiff(r.interviewDate, todayIso);
      const dl = dayDiff(r.deadline, todayIso);
      const applied = dayDiff(r.appliedAt, todayIso);
      const notSent = r.status === "interested" || r.status === "none";

      if (iv !== null && iv >= 0 && iv <= 7) {
        steps.push({ id: r.id, kind: "interview", days: iv, order: iv, text: `Phỏng vấn ${who} ${whenText(iv)}` });
      } else if (iv !== null && iv < 0 && iv >= -THANK_YOU_WITHIN_DAYS && !(r.checklist || []).includes("thankyou")) {
        steps.push({ id: r.id, kind: "thanks", days: iv, order: 4, text: `Gửi thư cảm ơn ${who} sau buổi phỏng vấn` });
      }
      if (notSent && dl !== null && dl >= 0 && dl <= 5) {
        steps.push({ id: r.id, kind: "deadline", days: dl, order: dl - 0.5, text: dl === 0 ? `Hôm nay hết hạn nộp ${who}` : `Hạn nộp ${who} ${whenText(dl)}` });
      } else if (notSent && dl !== null && dl < 0) {
        steps.push({ id: r.id, kind: "late", days: dl, order: 20, text: `${who} đã quá hạn nộp ${-dl} ngày` });
      } else if (notSent && r.gone) {
        steps.push({ id: r.id, kind: "gone", days: 0, order: 21, text: `Tin của ${who} không còn trong danh sách hôm nay` });
      }
      if (r.status === "applied" && iv === null && applied !== null && applied <= -FOLLOW_UP_AFTER_DAYS) {
        steps.push({ id: r.id, kind: "followup", days: applied, order: 8, text: `Nộp ${who} ${-applied} ngày chưa có tin, viết thư hỏi lại` });
      }
    }
    return steps.sort((a, b) => a.order - b.order);
  }

  // Trong 7 ngày gần nhất đã nộp mấy nơi.
  function sentThisWeek(records, todayIso) {
    return records.filter((r) => {
      const d = dayDiff(r.appliedAt, todayIso);
      return d !== null && d <= 0 && d > -7;
    }).length;
  }

  global.AppNextSteps = { nextSteps, sentThisWeek, dayDiff, whenText, FOLLOW_UP_AFTER_DAYS };
})(typeof window !== "undefined" ? window : globalThis);
