// Chạy trước khi vẽ trang để không chớp nền trắng khi đang đọc ban đêm.
(function () {
  var stored = null;
  try { stored = localStorage.getItem("arj_theme_v1"); } catch (_) {}
  var dark = stored ? stored !== "light" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", dark ? "dark-dimmed" : "light");
})();
