# Phông biểu tượng Tizia

Gắn hình [Lucide](https://lucide.dev) (giấy phép ISC) vào mã Unicode của emoji, nên chữ trong mã nguồn và cơ sở dữ liệu giữ nguyên mà giao diện hiện biểu tượng nét mảnh.

- Thêm hoặc đổi hình: sửa bảng `M` trong `build.py`.
- Dựng lại: tải gói npm `lucide-static` vào thư mục này rồi chạy `python3 build.py` (cần `fonttools`, `brotli`), chuyển `tizia-icons.ttf` sang woff2, chép vào `web-next/public/fonts/` và thay `unicode-range` trong `tizia-icons.css` bằng nội dung `range.txt`.
- Emoji không có trong bảng (con vật, trái cây, xe cộ, cờ) vẫn là emoji màu, vì bài học cho trẻ dùng chúng làm hình minh hoạ.
