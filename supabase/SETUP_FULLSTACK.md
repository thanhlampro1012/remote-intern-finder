# Hướng dẫn bật Fullstack Cloud Sync & Email Alert (Supabase + GitHub Actions)

Hệ thống vẫn chạy miễn phí trên **GitHub Pages** và giữ nguyên chế độ dùng offline qua `localStorage`. Khi cấu hình xong 3 bước dưới đây, người dùng có thể:
1. Đăng nhập (GitHub hoặc Magic Link Email) để **đồng bộ bảng Kanban & ghi chú** trên mọi thiết bị.
2. Đăng ký nhận **email tóm tắt job Intern/Fullstack mới lúc 07:00 sáng (giờ VN)** mỗi ngày.

---

## Bước 1: Tạo Supabase Project & Bảng dữ liệu (3 phút)
1. Vào [Supabase](https://supabase.com/) → tạo Project miễn phí (`New project`).
2. Mở **SQL Editor** → dán toàn bộ nội dung file `supabase/schema.sql` rồi bấm **Run**.
   - File này tạo 2 bảng `public.saved_items` và `public.alert_subscriptions` kèm **Row Level Security (RLS)** đảm bảo mỗi user chỉ đọc/sửa được dữ liệu của chính mình.

## Bước 2: Kết nối Frontend với Supabase
1. Trong Supabase Dashboard → **Project Settings → API**, lấy:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon public** key *(chỉ dùng `anon` key công khai, **tuyệt đối không** đưa `service_role` key vào frontend)*.
2. Bạn có 2 cách kết nối:
   - **Cách nhanh để test ngay:** Mở web → bấm nút **Đồng bộ Cloud** ở góc trên → dán `Project URL` và `anon public key` → bấm **Kết nối Supabase**.
   - **Cách áp dụng cho tất cả người dùng:** Điền 2 giá trị đó vào `web/supabase_config.js` rồi commit & push lên GitHub Pages.
3. Cấu hình đăng nhập trong Supabase → **Authentication → URL Configuration**:
   - **Site URL:** `https://thanhlampro1012.github.io/remote-intern-finder/`
   - **Redirect URLs:** thêm:
     - `https://thanhlampro1012.github.io/remote-intern-finder/`
     - `http://localhost:8765/` *(nếu test local)*
4. *(Tùy chọn)* Để bật đăng nhập bằng GitHub: vào **Authentication → Providers → GitHub**, tạo GitHub OAuth App và dán Client ID / Secret vào Supabase. Đăng nhập bằng Email (Magic Link) hoạt động sẵn mặc định.

## Bước 3: Bật gửi Email tự động lúc 07:00 sáng mỗi ngày
Vào GitHub repo của bạn → **Settings → Secrets and variables → Actions → New repository secret**, thêm:

| Secret | Bắt buộc | Ghi chú |
| :--- | :---: | :--- |
| `SUPABASE_URL` | Có | Project URL ở Bước 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | Có | `service_role` secret key trong Supabase **Project Settings → API** |
| `SMTP_USER` | Chọn 1 trong 2 kênh gửi | Email Gmail của bạn (dùng Gmail SMTP miễn phí) |
| `SMTP_PASS` | 〃 | **App Password** 16 ký tự của Gmail (bật 2FA → App Passwords) |
| `RESEND_API_KEY` | Thay thế SMTP | Nếu dùng Resend API thay cho Gmail SMTP |
| `ALERT_FROM_EMAIL` | Khi dùng Resend | Địa chỉ gửi (ví dụ `Remote & Intern Finder <alerts@yourdomain.com>`) |

> Khi chưa thêm các Secrets này, workflow GitHub Actions vẫn chạy deploy web bình thường và bỏ qua bước gửi email an toàn (exit 0).
