# VSTEP Master — Luyện thi VSTEP.3-5 (400 đề chuẩn) & Đóng gói APK tự cập nhật qua GitHub

## 1. Chạy ngay trên máy tính
Nhấn đúp [run_app.bat](run_app.bat) hoặc [index.html](index.html) (hoặc chạy `py -m http.server 8766`).

## 2. Đóng gói Android APK & Cập nhật tự động qua GitHub (Cloud Build — không cần cài Android Studio!)

### Bước 1: Tạo repo mới trên GitHub
1. Trên Chrome (bạn đã đăng nhập GitHub), vào **https://github.com/new**.
2. Đặt tên repository: `vstep-master`, chọn **Public** → bấm **Create repository**.

### Bước 2: Đưa toàn bộ thư mục dự án lên GitHub
* **Cách dễ nhất (không cần cài Git):** Trong trang repo vừa tạo, bấm **uploading an existing file**, kéo thả toàn bộ file/thư mục trong `C:\Users\Dong\.gemini\antigravity\scratch\vstep-master` vào (nhớ bao gồm thư mục `.github/workflows/build-apk.yml` và thư mục `js/`) → bấm **Commit changes**.
* **Cách dùng Git CLI (nếu có cài Git):**
  ```powershell
  cd C:\Users\Dong\.gemini\antigravity\scratch\vstep-master
  git init
  git add .
  git commit -m "Initial release v4.0.0"
  git branch -M main
  git remote add origin https://github.com/<TEN_GITHUB>/vstep-master.git
  git push -u origin main
  ```

### Bước 3: Tự động build file `.apk` bằng GitHub Actions
* Vào tab **Actions** trên repo GitHub → chọn workflow **Build Android APK & Release** → bấm **Run workflow** để nhận file `.apk` ngay trong mục **Artifacts**.
* Hoặc mỗi khi muốn **phát hành phiên bản APK mới**, tạo tag `v4.1.0` trên GitHub (**Releases → Create a new release → Tag `v4.1.0`** hoặc `git tag v4.1.0 && git push --tags`). GitHub Actions sẽ **tự build `.apk` và gắn thẳng lên trang Release**.

### Bước 4: Bật cập nhật tự động trong ứng dụng
1. Mở app **VSTEP Master → Cài đặt → 🚀 Cập nhật tự động Online qua GitHub**.
2. Điền repo dạng `<TEN_GITHUB>/vstep-master`.
3. Bấm **🔗 Gắn tự động Raw feed.json** (để cập nhật **ngân hàng đề mới online mà không cần cài lại APK**) và **🔍 Kiểm tra bản APK mới** (để tải bản APK mới từ GitHub Releases).
