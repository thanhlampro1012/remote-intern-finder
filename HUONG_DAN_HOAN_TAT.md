# Hướng dẫn hoàn tất & vận hành Remote & Intern Finder

Tất cả phần mã nguồn, database, bảo mật RLS và tự động hóa có thể xử lý bằng công cụ đã được cài đặt xong. File này ghi rõ **những gì đã chạy tự động** và **vài thao tác Dashboard còn lại bạn tự bấm (~5–8 phút)**.

---

## Đã được thiết lập sẵn (Bạn KHÔNG cần làm lại)

- [x] **Web Public & Cron 07:00 sáng:** Deploy tự động qua GitHub Pages tại `https://thanhlampro1012.github.io/remote-intern-finder/`, cập nhật tin tuyển dụng live & kiểm tra link hỏng mỗi ngày.
- [x] **Supabase Project & Database:** Đã tạo project riêng `remote-intern-finder` (`ooskgorrxymxtsnwbqfr`, region Singapore `ap-southeast-1`) và chạy xong 3 bảng có Row Level Security (RLS):
  - `public.saved_items` (lưu thẻ Kanban & ghi chú theo từng user)
  - `public.alert_subscriptions` (lưu cấu hình nhận email 07:00 sáng)
  - `public.page_events` (đếm lượt truy cập & tương tác ẩn danh, không cookie, không lưu thông tin cá nhân)
- [x] **Kết nối Frontend → Supabase:** Đã điền Project URL & Publishable Key công khai vào `web/supabase_config.js` và tạm ẩn nút *Tiếp tục với GitHub* (`enableGithubAuth: false`) để tránh người xem bấm trúng nút khi bạn chưa bật GitHub OAuth.
- [x] **GitHub Secret `SUPABASE_URL`:** Đã set sẵn trên repo.

---

## Phần 1 — Bắt buộc làm (1 phút) để đăng nhập Email & nâng cấp DB mới hoạt động

1. **Cập nhật Schema mới (nếu bạn đã chạy bản SQL cũ trước đó):**
   - Mở [Supabase SQL Editor](https://supabase.com/dashboard/project/ooskgorrxymxtsnwbqfr/sql/new) → dán toàn bộ nội dung file `supabase/schema.sql` rồi bấm **Run**.
   - Script này chạy lại hoàn toàn an toàn (không mất dữ liệu cũ), bổ sung 2 cột `regions` & `sent_job_ids` cho bảng `alert_subscriptions` (lọc khu vực + chống gửi trùng email mỗi sáng) và giới hạn kích thước `payload` trên bảng `page_events`.

2. **Cấu hình Redirect URL cho đăng nhập Magic Link:**
   Nếu chưa làm bước này, người dùng bấm link đăng nhập trong email sẽ bị chuyển về `localhost:3000` bị lỗi.
   - Mở: https://supabase.com/dashboard/project/ooskgorrxymxtsnwbqfr/auth/url-configuration
   - Ở ô **Site URL**, dán đúng:
     ```text
     https://thanhlampro1012.github.io/remote-intern-finder/
     ```
   - Ở mục **Redirect URLs**, bấm **Add URL** và thêm:
     ```text
     https://thanhlampro1012.github.io/remote-intern-finder/
     ```
     *(Tùy chọn: thêm thêm `http://localhost:8765/` nếu bạn còn test đăng nhập ở máy cá nhân).*
   - Bấm **Save**.

---

## Phần 2 — Tùy chọn: Bật gửi Email tóm tắt job mới lúc 07:00 sáng (3 phút)

> Nên làm vì vừa giúp người dùng nhận tin Intern/Fullstack mới mỗi sáng, vừa giúp GitHub Actions gọi Supabase hằng ngày để project Free **không bao giờ bị pause sau 7 ngày không hoạt động**.

### Bước 2.1: Lấy 2 giá trị bí mật
1. **Supabase Service Role Key:**
   - Mở: https://supabase.com/dashboard/project/ooskgorrxymxtsnwbqfr/settings/api
   - Copy key **service_role** (hoặc **secret key** trong API Keys). *(Tuyệt đối không dán key này lên code public hay chat).*
2. **Gmail App Password (miễn phí):**
   - Vào Tài khoản Google → **Bảo mật (Security)** → bật **Xác minh 2 bước (2-Step Verification)**.
   - Vào **Mật khẩu ứng dụng (App passwords)** → tạo tên `Remote Intern Finder` → copy chuỗi **16 ký tự**.

### Bước 2.2: Thêm 3 Secrets còn lại vào GitHub repo
*(Secret `SUPABASE_URL` đã được tạo sẵn giúp bạn rồi).*
1. Mở: https://github.com/thanhlampro1012/remote-intern-finder/settings/secrets/actions
2. Bấm **New repository secret** và thêm lần lượt **3 secret**:

| Tên Secret (chính xác) | Giá trị |
| :--- | :--- |
| `SUPABASE_SERVICE_ROLE_KEY` | Key `service_role` vừa copy |
| `SMTP_USER` | Địa chỉ Gmail của bạn (VD: `tenban@gmail.com`) |
| `SMTP_PASS` | Mật khẩu ứng dụng 16 ký tự của Gmail |

*(Nếu dùng dịch vụ Resend thay Gmail, thay `SMTP_USER`/`SMTP_PASS` bằng `RESEND_API_KEY` và `ALERT_FROM_EMAIL`).*

---

## Phần 3 — Tùy chọn: Bật đăng nhập bằng GitHub (3 phút)

> Nút GitHub hiện đang được ẩn tạm trên giao diện. Khi nào bạn muốn bật đăng nhập 1 chạm bằng GitHub cho sinh viên IT, làm 3 bước sau:

1. Mở https://github.com/settings/developers → **OAuth Apps** → **New OAuth App**:
   - **Application name:** `Remote & Intern Finder`
   - **Homepage URL:** `https://thanhlampro1012.github.io/remote-intern-finder/`
   - **Authorization callback URL:** `https://ooskgorrxymxtsnwbqfr.supabase.co/auth/v1/callback`
2. Copy **Client ID** và **Client Secret** → mở https://supabase.com/dashboard/project/ooskgorrxymxtsnwbqfr/auth/providers → bật **GitHub** → dán 2 key vào → **Save**.
3. Mở file `web/supabase_config.js` → đổi `enableGithubAuth: false` thành `enableGithubAuth: true` → commit & push lên `master`.

---

## Phần 4 — Checklist test nghiệm thu trước khi chia sẻ (2 phút)

- [ ] Mở https://thanhlampro1012.github.io/remote-intern-finder/ trên laptop và điện thoại → bấm **Đăng nhập** → nhập Email nhận Magic Link → bấm link xác nhận quay lại đúng web.
- [ ] Gõ tìm kiếm không dấu (`thuc tap`, `viet nam`) kiểm tra highlight đúng từ có dấu; bấm **Lưu** 1 job → mở **Kanban** → thử **+ Thêm job ngoài**, kéo thẻ sang **Đã nộp CV** (kiểm tra tự điền ngày nộp CV & thống kê phễu) → mở **Chi tiết** đặt hạn nộp / lịch phỏng vấn và ghi chú.
- [ ] Thử bấm bỏ lưu 1 mục có ghi chú → xác nhận xóa thành công và không bị hồi sinh sau khi đồng bộ Cloud trên trình duyệt khác.
- [ ] Kiểm tra mục **Tuyển tại Việt Nam**, **Junior / New Grad**, bộ lọc **Ẩn US Work Auth** và mở **Thị trường Tech** xem biểu đồ + **Bản tin Thị trường Tuyển dụng**.
- [ ] Bật **Nhận email tóm tắt job mới lúc 07:00 sáng** → chọn **Khu vực ưu tiên** (`Vietnam`, `APAC`, `Worldwide`) → bấm **Lưu cài đặt Email** → vào https://github.com/thanhlampro1012/remote-intern-finder/actions → chọn **Update Live Jobs & Deploy GitHub Pages** → bấm **Run workflow** → kiểm tra hộp thư xem nhận được email kèm link hủy đăng ký chưa.

---

## Phần 5 — Xem số liệu người dùng thật để đưa vào CV

Mở [Supabase SQL Editor](https://supabase.com/dashboard/project/ooskgorrxymxtsnwbqfr/sql/new) và chạy câu lệnh sau bất kỳ lúc nào để lấy số liệu thực tế:

```sql
select
  count(*) filter (where event_type = 'pageview') as tong_luot_xem,
  count(distinct session_id) as tong_phien_truy_cap,
  count(*) filter (where event_type = 'kanban_open') as luot_mo_kanban,
  count(*) filter (where event_type = 'bookmark') as luot_luu_job,
  (select count(distinct user_id) from public.saved_items) as so_user_dong_bo_cloud,
  (select count(*) from public.alert_subscriptions where enabled = true) as so_user_nhan_email
from public.page_events;
```
