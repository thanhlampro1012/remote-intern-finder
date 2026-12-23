(function (global) {
  "use strict";

  // Đọc một tin tuyển thô và viết lại những gì người tìm việc cần biết:
  // làm ở đâu, ở Việt Nam có nhận không, lương bao nhiêu. Không có DOM ở đây để test bằng node.

  const REMOTE_BOARDS = new Set(["WeWorkRemotely", "RemoteOK", "Jobicy", "Himalayas", "Remotive", "WorkingNomads"]);

  const PLACE_NAMES = {
    "ho chi minh": "TP. Hồ Chí Minh", "ho chi minh city": "TP. Hồ Chí Minh", "thanh pho ho chi minh": "TP. Hồ Chí Minh",
    hcmc: "TP. Hồ Chí Minh", saigon: "TP. Hồ Chí Minh", "thu duc city": "Thủ Đức", hanoi: "Hà Nội", "ha noi": "Hà Nội",
    "da nang": "Đà Nẵng", danang: "Đà Nẵng", vietnam: "Việt Nam", "viet nam": "Việt Nam",
    us: "Mỹ", usa: "Mỹ", "u.s.": "Mỹ", "u.s": "Mỹ", "united states": "Mỹ", "united states of america": "Mỹ", "n america": "Bắc Mỹ",
    "north america": "Bắc Mỹ", americas: "châu Mỹ", amer: "châu Mỹ", latam: "Mỹ Latinh", "latin america": "Mỹ Latinh",
    canada: "Canada", mexico: "Mexico", brazil: "Brazil", argentina: "Argentina", colombia: "Colombia", chile: "Chile",
    uk: "Anh", "united kingdom": "Anh", england: "Anh", ireland: "Ireland", germany: "Đức", france: "Pháp", spain: "Tây Ban Nha",
    portugal: "Bồ Đào Nha", italy: "Ý", netherlands: "Hà Lan", belgium: "Bỉ", switzerland: "Thụy Sĩ", austria: "Áo",
    poland: "Ba Lan", czechia: "Séc", "czech republic": "Séc", hungary: "Hungary", romania: "Romania", bulgaria: "Bulgaria",
    denmark: "Đan Mạch", sweden: "Thụy Điển", norway: "Na Uy", finland: "Phần Lan", ukraine: "Ukraina", turkey: "Thổ Nhĩ Kỳ",
    greece: "Hy Lạp", estonia: "Estonia", lithuania: "Litva", latvia: "Latvia", europe: "châu Âu", eu: "châu Âu", emea: "châu Âu",
    asia: "châu Á", apac: "châu Á", "asia-pacific": "châu Á", oceania: "châu Đại Dương", africa: "châu Phi", "middle east": "Trung Đông",
    singapore: "Singapore", thailand: "Thái Lan", malaysia: "Malaysia", indonesia: "Indonesia", philippines: "Philippines",
    japan: "Nhật", "south korea": "Hàn Quốc", china: "Trung Quốc", taiwan: "Đài Loan", "hong kong": "Hồng Kông", india: "Ấn Độ",
    australia: "Úc", "new zealand": "New Zealand", israel: "Israel", ksa: "Ả Rập Xê Út", "saudi arabia": "Ả Rập Xê Út",
    uae: "UAE", egypt: "Ai Cập", morocco: "Maroc", "south africa": "Nam Phi", nigeria: "Nigeria", kenya: "Kenya",
    sf: "San Francisco", nyc: "New York", "new york city": "New York",
  };
  const CITY_IN_VN = new Set(["TP. Hồ Chí Minh", "Thủ Đức", "Hà Nội", "Đà Nẵng"]);
  const VN_RE = /\b(vietnam|viet nam|ho chi minh|hcmc|saigon|hanoi|ha noi|da nang|danang|thu duc)\b/;
  const GLOBAL_RE = /\b(worldwide|global|anywhere)\b/;
  const ASIA_RE = /\b(asia|apac|asia-pacific)\b/;
  const REMOTE_RE = /\b(remote|home based|work from home)\b/;

  function fold(str) {
    return String(str == null ? "" : str).replace(/[đĐ]/g, "d").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  function stripPlaceWords(token) {
    return token
      .replace(/\(\+\d+\)/g, "")
      .replace(/^(remote|home based|office based)\s*(in|-|–|:)?\s*/i, "")
      .replace(/\s*-\s*remote$/i, "")
      .replace(/\s*\b(only|based|time ?zones?)$/i, "")
      .replace(/^the\s+/i, "")
      .replace(/^\(|\)$/g, "")
      .trim();
  }

  function namePlace(token) {
    const clean = stripPlaceWords(token);
    if (!clean) return "";
    return PLACE_NAMES[fold(clean)] || clean;
  }

  // "Canada, Poland, UK" là danh sách nước; "Melbourne, Victoria, Australia" là một nơi.
  function listPlaces(location) {
    const raw = String(location || "").replace(/\((\+\d+)\)/g, "").trim();
    if (!raw) return [];
    const groups = raw.split(/\s*(?:;|\|)\s*|\s+or\s+/i).filter(Boolean);
    const out = [];
    for (const group of groups) {
      const tokens = group.split(/\s*,\s*(?:and\s+)?/).map((t) => t.trim()).filter(Boolean);
      const named = tokens.map(namePlace).filter((t) => t && !/^[A-Z]{2}$/.test(t));
      if (!named.length) continue;
      const firstIsCountry = Boolean(PLACE_NAMES[fold(stripPlaceWords(tokens[0]))]) && !CITY_IN_VN.has(named[0]);
      if (groups.length > 1) out.push(named[0]);
      else if (firstIsCountry && named.length === 2 && !PLACE_NAMES[fold(stripPlaceWords(tokens[1]))]) out.push(named[1], named[0]);
      else if (firstIsCountry || named.length > 3) out.push(...named);
      else if (named.length > 1) out.push(named[0], named[named.length - 1]);
      else out.push(named[0]);
    }
    const seen = new Set();
    const unique = out.filter((p) => !seen.has(p) && seen.add(p));
    return unique.some((p) => CITY_IN_VN.has(p)) ? unique.filter((p) => p !== "Việt Nam") : unique;
  }

  function placeText(location) {
    const list = listPlaces(location);
    if (list.length <= 3) return list.join(", ");
    return `${list.slice(0, 3).join(", ")} và ${list.length - 3} nơi nữa`;
  }

  // Nhiều tin để nơi làm là "Remote" rồi mới ghi nước trong tên việc hoặc trong bài.
  const HINT_RE = /\b(UK|EU|EMEA|Europe|US|USA|U\.S\.|LATAM|AMER|Americas|Canada|Germany|Poland|India|Brazil|Mexico|Singapore|Japan|Australia|Israel|Netherlands|Spain|France|Ireland)\b/;
  function hiddenPlace(job) {
    const fromTitle = String(job.title || "").match(HINT_RE);
    if (fromTitle) return fromTitle[1];
    const line = String(job.description || "").match(/\bLocation:?\s*([^.;•]{2,40})/);
    const fromBody = line && line[1].match(HINT_RE);
    return fromBody ? fromBody[1] : "";
  }

  function isRemote(job) {
    const loc = fold(job.location);
    return REMOTE_BOARDS.has(job.source) || REMOTE_RE.test(loc) || GLOBAL_RE.test(loc);
  }

  // Người đang ở Việt Nam có làm được việc này không, và làm ở đâu.
  function reach(job) {
    const loc = fold(job.location);
    const remote = isRemote(job);
    const place = placeText(job.location);
    if (job.workAuth) return { id: "abroad", text: `Chỉ nhận người có phép làm việc ở Mỹ` };
    if (VN_RE.test(loc)) return { id: "vietnam", text: remote ? "Làm từ xa trong Việt Nam" : `Làm tại ${place}` };
    if (/time zone|\bcet\b|\bgmt\b|\best\b|\bpst\b/.test(loc)) return { id: "abroad", text: "Làm từ xa theo giờ châu Âu hoặc châu Mỹ" };
    const bare = loc.replace(/\b(remote|home based|job|worldwide|global|anywhere|work from home)\b/g, "").replace(/[^a-z]/g, "");
    if (remote && !bare) {
      const hint = hiddenPlace(job);
      if (hint) return { id: "abroad", text: `Làm từ xa nhưng phải ở ${namePlace(hint)}` };
      return GLOBAL_RE.test(loc)
        ? { id: "remote", text: "Làm từ xa, nhận người khắp nơi" }
        : { id: "unclear", text: "Làm từ xa, tin không ghi nhận người nước nào" };
    }
    if (remote && ASIA_RE.test(loc)) return { id: "remote", text: "Làm từ xa, nhận người ở châu Á" };
    const near = job.region === "APAC";
    if (remote) return { id: near ? "asia" : "abroad", text: place ? `Làm từ xa nhưng phải ở ${place}` : "Làm từ xa" };
    return { id: near ? "asia" : "abroad", text: place ? `Làm tại ${place}` : "Tin không ghi nơi làm" };
  }

  const PLACES = ["any", "vnok", "vietnam", "remote", "unclear", "asia", "abroad"];
  function matchesPlace(job, place) {
    if (!place || place === "any") return true;
    const id = reach(job).id;
    if (place === "vnok") return id === "vietnam" || id === "remote";
    return id === place;
  }

  function isEarly(job) {
    return job.level === "Intern" || job.level === "Junior";
  }
  const LEVELS = ["any", "intern", "early"];
  function matchesLevel(job, level) {
    if (!level || level === "any") return true;
    return level === "intern" ? job.level === "Intern" : isEarly(job);
  }

  const LEVEL_NAMES = { Intern: "Thực tập", Junior: "Mới ra trường", Mid: "Đã có kinh nghiệm", Senior: "Senior" };
  const ROLE_NAMES = {
    "Software/Other": "phần mềm nói chung", "AI/ML/Data": "AI và dữ liệu", "QA/Security": "kiểm thử, bảo mật",
    "DevOps/Cloud": "DevOps, cloud", "Design/Product": "thiết kế, sản phẩm", Fullstack: "fullstack",
    Frontend: "frontend", Backend: "backend", Mobile: "mobile",
  };
  function levelName(level) {
    return LEVEL_NAMES[level] || "";
  }
  function roleName(role) {
    return ROLE_NAMES[role] || String(role || "");
  }

  function groupDigits(num) {
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }
  // Chỉ nói "mỗi năm" hoặc "mỗi giờ" khi con số không thể hiểu cách khác.
  function salaryText(raw) {
    const m = String(raw || "").match(/^\s*([A-Z]{3})\s*([\d,.]+)(?:\s*[-–]\s*([\d,.]+))?\s*$/);
    if (!m) return String(raw || "").trim();
    const lo = Number(m[2].replace(/,/g, ""));
    const hi = m[3] ? Number(m[3].replace(/,/g, "")) : lo;
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || lo <= 0) return String(raw).trim();
    const unit = lo >= 15000 && m[1] !== "VND" && m[1] !== "INR" && m[1] !== "JPY" ? " mỗi năm" : lo >= 12 && hi <= 250 && m[1] !== "VND" ? " mỗi giờ" : "";
    if (!unit && hi < 12) return "";
    const range = lo === hi ? groupDigits(lo) : `${groupDigits(lo)} đến ${groupDigits(hi)}`;
    return `${range} ${m[1]}${unit}`;
  }

  // Khâu lấy tin tự điền câu giới thiệu khi nguồn không có mô tả; câu đó chỉ lặp lại tên công ty nên bỏ.
  const FILLER_RE = /^(tuyển (dụng )?trực tiếp tại|công ty remote-first|chương trình thực tập)/i;
  // Vài nguồn trả mô tả còn nguyên thẻ HTML, có khi bị cắt giữa thẻ.
  function plainText(text) {
    return String(text || "")
      .replace(/<[^>]*(>|$)/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&#39;|&rsquo;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, " ")
      .trim();
  }
  function companyName(raw) {
    const name = String(raw || "").trim();
    return /^[a-z][a-z ]+$/.test(name) ? name.charAt(0).toUpperCase() + name.slice(1) : name;
  }
  function bodyText(job) {
    const raw = plainText(job.description);
    if (!raw) return "";
    if (FILLER_RE.test(raw)) {
      const season = raw.match(/\b(Summer|Fall|Winter|Spring) (20\d\d)\b/);
      const names = { Summer: "hè", Fall: "thu", Winter: "đông", Spring: "xuân" };
      return season ? `Kỳ ${names[season[1]]} ${season[2]}.` : "";
    }
    return raw
      .replace(/^(what you will do|about the role|about us|job description|the role|overview|description)\s*[:•-]?\s*/i, "")
      .replace(/^•\s*/, "")
      .replace(/\s*•\s*/g, "; ")
      .trim();
  }

  function agoText(tsSeconds, nowMs) {
    if (!tsSeconds) return "";
    const now = nowMs || Date.now();
    const start = (ms) => { const d = new Date(ms); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
    const days = Math.max(0, Math.round((start(now) - start(tsSeconds * 1000)) / 86400000));
    if (days === 0) return "hôm nay";
    if (days === 1) return "hôm qua";
    if (days < 30) return `${days} ngày trước`;
    return `${Math.floor(days / 30)} tháng trước`;
  }

  // Mỗi mục trên trang nhất cũng là một bộ lọc, nên bấm "xem cả mục" ra đúng những tin đó.
  const RUBRICS = [
    { id: "vn_early", level: "early", place: "vnok", title: "Thực tập và mới ra trường, làm được từ Việt Nam" },
    { id: "vietnam", level: "any", place: "vietnam", title: "Mọi việc tại Việt Nam" },
    { id: "remote", level: "any", place: "remote", title: "Làm từ xa, nhận người ở Việt Nam" },
    { id: "unclear", level: "any", place: "unclear", title: "Làm từ xa, tin không ghi nhận nước nào" },
    { id: "asia", level: "any", place: "asia", title: "Quanh châu Á, phải sang đó" },
    { id: "early_abroad", level: "early", place: "abroad", title: "Thực tập và mới ra trường ở Mỹ, châu Âu" },
    { id: "abroad", level: "any", place: "abroad", title: "Việc ở nước khác, đủ cấp bậc" },
  ];
  function matchesRubric(job, rubric) {
    return matchesLevel(job, rubric.level) && matchesPlace(job, rubric.place);
  }
  // Trang nhất: mỗi tin chỉ in một lần, ở mục đầu tiên hợp với nó.
  function frontPage(jobs, perRubric) {
    const used = new Set();
    return RUBRICS.map((rubric) => {
      const all = jobs.filter((j) => matchesRubric(j, rubric));
      const shown = [];
      // Vòng đầu mỗi công ty tối đa hai tin, còn chỗ mới in thêm, để một nơi tuyển nhiều không chiếm cả mục.
      for (const cap of [2, Infinity]) {
        const perCompany = {};
        for (const j of all) {
          if (shown.length >= perRubric) break;
          if (used.has(j.id) || (perCompany[j.company] || 0) >= cap) continue;
          perCompany[j.company] = (perCompany[j.company] || 0) + 1;
          used.add(j.id);
          shown.push(j);
        }
      }
      shown.sort((a, b) => all.indexOf(a) - all.indexOf(b));
      return { rubric, total: all.length, shown };
    }).filter((x) => x.shown.length > 0);
  }

  global.AppAdText = {
    PLACES, LEVELS, RUBRICS, fold, listPlaces, placeText, isRemote, reach, matchesPlace, matchesLevel, isEarly,
    levelName, roleName, companyName, plainText, salaryText, bodyText, agoText, matchesRubric, frontPage,
  };
})(typeof window !== "undefined" ? window : globalThis);
