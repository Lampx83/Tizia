# Dữ liệu dùng cho nghiên cứu và cải tiến

Phạm vi: phần thực hành của sinh viên đại học, cao đẳng (Nhà thuốc thực hành, ca tư vấn với người bệnh ảo, lượt gọi AI). Phần phổ thông và mầm non **không** nằm trong bản xuất.

Tizia giữ nguyên các bảng nhật ký đang có, không ghi thêm bảng thứ hai. Khi cần, `server/nghien-cuu/anh-xa.js` ánh xạ chúng sang lược đồ sự kiện chung, bản 1.0.

## Ai được đưa vào bản xuất

- Vai trò sinh viên và đã khai từ 18 tuổi. Chưa khai tuổi thì coi như chưa rõ, không xuất.
- Bỏ tài khoản thử, khách, giảng viên, giảng viên xem thử.
- Tên tài khoản trùng giữa hai người thì bỏ cả hai.
- Mã người là HMAC với muối riêng (`NGHIEN_CUU_SALT`), không có tên, email, mã sinh viên. `pid` để trống: chưa ghép người giữa các hệ thống.
- `consent.version` là `null`: chưa có thông báo dùng dữ liệu cho nghiên cứu, nên hiện chỉ dùng để vận hành và cải tiến sản phẩm.

## Từ điển

| Sự kiện | Bảng gốc | Trường đi kèm (`payload`) |
|---|---|---|
| `tt.mission_step` | `tt_activity` | `m` nhiệm vụ, `from` bước trước, `step` bước mới |
| `tt.mission_result` | `tt_activity` | `m`, `errors` số lỗi, `asks` số lần hỏi trợ lý, `ms` thời gian làm, `hintsOff` đã ẩn gợi ý, `tier` bậc |
| `tt.mission_done`, `tt.ca_done` | `tt_activity` | `m`, `tier` |
| `tt.error` | `tt_activity` | `id` mã lỗi, `m` |
| `tt.tutor_ask` | `tt_activity` | `m`. Câu hỏi không được xuất |
| `tt.heartbeat` | `tt_activity` | Mỗi phút một nhịp, chỉ khi tab đang hiện và người học vừa thao tác trong 60 giây; dùng để tính thời gian hoạt động |
| `tt.click`, `tt.input`, `tt.page_open`, `tt.pos_open`, `tt.pos_close`, `tt.state`, `tt.login`, `tt.quy_*`, `tt.ca_more`, `tt.feedback` | `tt_activity` | Chỉ có thời điểm, không có nội dung |
| `pharmacomm.started`, `pharmacomm.completed` | `pharmacy_practice_session` | mã và phiên bản ca, phiên bản tiêu chí chấm, mô hình, thời gian, điểm |
| `ai.<đường dẫn>` | `ai_token_usage` | `model_requested`, `model_served`, `provider`, `prompt_version`, `fallback`, `latency_ms`, `tokens_in`, `tokens_out`, `status` |

- `ai_token_usage.prompt_version`: số ở `server/ai-prompts.js`, tăng mỗi lần đổi câu lệnh. Để trống ở các lượt trước 29/12/2026.
- `ai_token_usage.fallback`: 1 là mô hình hỏng và người học nhận câu mẫu. Khi đó `model_served` để trống. Lượt trước 29/12/2026 chưa ghi nên không biết.
- `tokens_in`, `tokens_out` bằng 0 ở các lượt trước 29/12/2026 nghĩa là chưa đo, không phải không dùng.
- `context.is_exam` luôn là `false`: Tizia chưa có chế độ thi.
- Bản xuất chỉ nhận mã ngắn và số. Muốn thêm trường thì thêm vào `CHO_PHEP` trong `anh-xa.js` và viết test.

## Lệnh

```bash
docker exec tizia node server/scripts/dq-check.mjs
```

In một dòng JSON định dạng `dq-1`, chỉ có số gộp. Chỉ đọc.

```bash
docker exec -e NGHIEN_CUU_SALT tizia node server/scripts/xuat-nghien-cuu.mjs 2026-09-01 2026-12-31 > su-kien.ndjson
```

Tệp xuất ở lại máy chủ. Giữ nguyên một muối cho một nghiên cứu, không đưa muối vào kho mã.

## Giữ bao lâu

Không bảng nào ở trên tự xoá. Người học xoá tài khoản thì xem `server/contexts/admin/erase-user.js`.
