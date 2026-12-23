# Hướng dẫn Publish lên GitHub Pages (0đ, tự cập nhật mỗi ngày)

## 1. Chuẩn bị repository trên GitHub
1. Tạo một repository mới trên GitHub cá nhân của bạn (ví dụ `remote-intern-finder`).
2. Cập nhật biến `DEFAULT_REPO_URL` ở đầu file `web/app.js` thành URL repo của bạn để nút **Đóng góp** và **Báo lỗi link** trỏ đúng về GitHub Issues của bạn.

## 2. Đẩy code lên GitHub
```powershell
git add web/ .github/
git commit -m "Add Remote & Intern Finder web app"
git push -u origin master
```

## 3. Bật GitHub Pages & Actions
1. Vào repo trên GitHub → chọn **Settings** → **Pages**.
2. Ở mục **Build and deployment → Source**, chọn **GitHub Actions**.
3. Chuyển sang tab **Actions** → chọn workflow **Update Live Jobs & Deploy GitHub Pages** → bấm **Run workflow** lần đầu.

## 4. Tự động hóa hằng ngày
- Mỗi ngày vào **07:00 sáng (giờ Việt Nam)**, GitHub Actions sẽ tự động:
  - Kéo tin thực tập & remote job mới nhất (`fetch_live_jobs.py`).
  - Kiểm tra lại link chết theo cache 7 ngày (`check_links.py`).
  - Build lại dữ liệu (`build_data.py`) và deploy bản mới lên `https://<username>.github.io/<repo>/`.

## 5. Chạy thử trên máy cá nhân
```powershell
python web/fetch_live_jobs.py
python web/build_data.py
python web/check_links.py --workers 30 --timeout 5
python web/build_data.py
python -m http.server 8765 --directory web
```
Sau đó mở trình duyệt vào `http://127.0.0.1:8765/` hoặc mở trực tiếp file `web/index.html`.

## 6. Chạy test trước khi đẩy lên
```powershell
node --test tests/modules.test.mjs
python -m unittest discover tests
python web/build_dist.py --out _site
node tests/e2e_smoke.mjs --dir _site
```
