# Remote & Intern Finder

Bảng tin việc làm **Remote & Thực tập IT** thiết kế theo phong cách trang rao vặt báo giấy, tập trung làm rõ từng vị trí có làm được từ **Việt Nam** hay không, kèm **Sổ dán (Kanban)** lưu tại trình duyệt để theo dõi quy trình ứng tuyển.

## Tính năng chính

- **Tin tuyển mới mỗi ngày**: tổng hợp tự động từ các cổng ATS trực tiếp (Greenhouse, Lever, Ashby, Workable…) và các bảng tin việc remote phổ biến, đánh dấu rõ độ mới dữ liệu theo mốc thời gian thực của `live_jobs.json`.
- **Lọc sát thực tế tại Việt Nam**: phân tách rõ *Làm tại Việt Nam*, *Làm được từ Việt Nam (Worldwide / APAC)*, *Từ xa nhưng chưa rõ nước nào* và *Yêu cầu làm việc ở nước khác / US Work Auth*.
- **Danh bạ tài nguyên**: tuyển chọn hơn 500 liên kết cộng đồng, chương trình thực tập sinh viên, luyện phỏng vấn và công ty *remote-first*, có kiểm tra tình trạng đường dẫn (`link_health.json`).
- **Sổ dán ứng tuyển (Kanban) & nhắc việc**: khoanh tin quan tâm, ghi chú bên lề, theo dõi các bước (*Muốn nộp → Đã nộp → Phỏng vấn → Được nhận*), tạo thư mẫu ứng tuyển / hỏi lại / cảm ơn, xuất lịch phỏng vấn `.ics` và xuất sao lưu `.csv` / `.md` / `.json`.
- **PWA chạy offline**: Service Worker (`web/sw.js`) dùng chiến lược *network-first* có cache dự phòng và tự động dọn cache phiên bản cũ.

## Kiến trúc dự án

```text
remote-intern-finder/
├── web/                        # Ứng dụng tĩnh zero-build (HTML/CSS/JS thuần)
│   ├── index.html              # Trang chính + CSP/Referrer headers
│   ├── styles.css              # Giao diện báo giấy (light & dark-dimmed)
│   ├── app.js                  # Điều phối trạng thái, bộ lọc, Kanban, modal
│   ├── sw.js                   # Service Worker offline (chỉ precache tài nguyên cần dùng)
│   ├── modules/                # Các module thuần: ad_text, trust_utils, next_steps, letters, saved_searches, insights_view
│   ├── fetch_live_jobs.py      # Pipeline thu thập tin tuyển -> live_jobs.json & live_jobs.js
│   ├── build_data.py           # Pipeline gom danh bạ -> data.json & data.js
│   ├── build_dist.py           # Đóng gói & minify sạch sang _site/
│   ├── check_links.py          # Kiểm tra link sống/chết có bộ đệm
│   └── send_daily_alerts.py    # Gửi bản tin email hằng ngày (tùy chọn)
├── supabase/                   # Schema & hướng dẫn bật đồng bộ đám mây (tùy chọn)
└── tests/                      # Unit tests (Node & Python) và E2E smoke test qua headless Chrome CDP
```

## Nguồn dữ liệu

- **Tin tuyển trực tiếp (`web/live_jobs.json`, `web/live_jobs.js`)**: tổng hợp định kỳ từ Vietnam/APAC ATS, Remote-First ATS, SimplifyJobs, SimplifyNewGrad, Jobicy, RemoteOK, WeWorkRemotely, WorkingNomads, Remotive, Himalayas và Arbeitnow.
- **Danh bạ tài nguyên (`web/data.json`, `web/data.js`)**: tạo bởi `web/build_data.py` từ danh sách thực tập tuyển chọn `web/intern_resources.json`, nguồn tham khảo `data/awesome_remote_sources.md` (lưu giữ từ danh sách Awesome Remote Job) và trạng thái kiểm tra đường dẫn `web/link_health.json`.

## Chạy cục bộ & kiểm thử

Yêu cầu: **Node.js >= 20** và **Python 3.11+**. Không cần cài gói npm.

```bash
# 1. Chạy bản web cục bộ
python -m http.server 8000 --directory web
# Mở http://127.0.0.1:8000/

# 2. Chạy kiểm thử đơn vị (JS + Python)
node --test tests/modules.test.mjs
python -m unittest discover tests

# 3. Tạo lại dữ liệu danh bạ & đóng gói bản _site tối ưu
python web/build_data.py
python web/build_dist.py --out _site

# 4. Chạy kiểm thử E2E bằng Chrome/Edge headless (CDP)
node tests/e2e_smoke.mjs --dir _site
```

## Bảo mật & Quyền riêng tư

- **Content Security Policy (CSP)** chặt trong `web/index.html`: `default-src 'self'`, `script-src 'self' https://cdn.jsdelivr.net`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, kèm `Referrer-Policy: strict-origin-when-cross-origin`.
- **Cô lập tài nguyên bên thứ ba & SRI**: toàn bộ phông chữ (`web/fonts/*.woff2`) và logic cốt lõi tự lưu trữ (self-hosted); SDK Supabase tùy chọn chỉ tải khi cấu hình đồng bộ đám mây, và Service Worker bỏ qua hoàn toàn mọi yêu cầu cross-origin.
- **Lọc URL & chống XSS**: mọi mô tả HTML đều được lọc sạch và mã hóa trước khi hiển thị; liên kết bên ngoài được kiểm tra giao thức `http(s)://` kèm `rel="noopener noreferrer"` (không chấp nhận `javascript:` hay `data:`).
- **Quyền riêng tư mặc định**: sổ dán, ghi chú và bộ lọc đã nhớ nằm hoàn toàn trong `localStorage` của trình duyệt; dữ liệu chỉ gửi lên Supabase nếu người dùng chủ động đăng nhập.
