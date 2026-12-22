# Trang của Tizia

Từ 22/12/2026 **mọi trang do Next (`web-next/`) dựng động, URL không có đuôi `.html`**. Express chỉ còn API, WebSocket
và tài nguyên tĩnh (`/js`, `/img`, `/vendor`, `/models`…); `public/` không chứa trang HTML nào.

- **Trang React**: `app/<ten>/page.tsx`.
- **Trang JavaScript thuần** (nhà thuốc thực hành, phòng bào chế, trò chơi…): dùng khung `components/trang-cu/TrangCu.tsx`.
  Thân trang ở `noi-dung.ts`, kiểu ở `trang.css`, mã ở `public/trang/<ten>.js` hoặc `/js/…` của Express.
  Trang cần đăng nhập gọi `canDangNhap()`.
- **Khung 3D nhúng trong iframe**: `app/khung/*` (`/khung/khuon-vien`, `/khung/khuon-vien-sua`, `/khung/dao-truong`).
- **Địa chỉ cũ** `/ten.html` tự chuyển vĩnh viễn (308) sang `/ten`, khai báo chung trong `next.config.mjs`, không cần thêm tên.
- **Số phiên bản file của Nhà thuốc thực hành**: sửa ở `public/js/tu-thuoc/phien-ban.json` (một nơi duy nhất).
- Đường dẫn Express mới mà trình duyệt gọi trực tiếp (không phải `/api`, không có dấu chấm ở cuối) phải thêm vào `fallback`.
