# Hướng dẫn đóng góp

Cảm ơn bạn đã muốn góp sức. Phần lớn đóng góp là **một luật phát hiện**, và bạn không cần biết TypeScript để viết.

## Thêm một luật (khoảng một buổi tối)

1. **Chọn issue** có nhãn `good first issue` hoặc `rule`, rồi comment để nhận việc. Nếu có ý tưởng riêng, mở issue "New rule" trước để không ai làm trùng.
2. **Chép file mẫu:** `rules/_template.yaml` thành `rules/<ecosystem>/<id>.yaml`. `id` viết kiểu kebab-case và phải trùng tên file.
3. **Tạo fixture:**
   - `fixtures/<id>/bad/`: vài file nhỏ nhất đủ để luật bắt được.
   - `fixtures/<id>/good/`: một dự án bình thường, giống thật, mà luật **không** được bắt. Đây là phần giúp tránh báo nhầm, nên hãy làm giống code thật (ví dụ phần `scripts` mặc định trong `composer.json` của Laravel).
4. **Chạy thử từ thư mục gốc của repo `safe-takehome`:** dùng Node.js 20 trở lên. Chạy `npm ci --ignore-scripts` để cài các gói theo lockfile mà không chạy script cài đặt, rồi chạy `npm test -- --rule <id>`. Thay `<id>` bằng ID của luật.
5. **Mở PR** theo mẫu. Maintainer phản hồi trong 48 giờ.

Định dạng đầy đủ ở [docs/rule-format.md](docs/rule-format.md).

## Quy tắc an toàn cho fixture

Fixture nằm trong repo công khai và bị phần mềm diệt virus quét. Chúng phải vô hại.

- Mọi URL dùng `example.invalid` (hoặc tên miền con của nó). Bộ test sẽ báo lỗi nếu gặp host khác.
- Không bao giờ dán payload thật, mã độc thật, địa chỉ ví thật hay thông tin đăng nhập thật. Fixture chỉ cần đúng *hình dạng* mà luật tìm.
- Không dùng file nhị phân thật. Một file tên `helper.exe` chứa chữ thường là đủ.
- Không chạy `npm install` hay `composer install` bên trong thư mục fixture.

## Thế nào là một luật tốt

- **Mỗi luật một dấu hiệu.** Hai ý tưởng thì làm hai luật (và hai PR).
- **Ưu tiên chính xác.** Luật báo nhầm trên các dự án phổ biến sẽ bị người dùng bỏ qua. Trước khi mở PR, quét thử 2-3 dự án thật trong hệ sinh thái đó: `npm run scan -- duong/dan/du-an`.
- **Mức độ:** `high` = tự chạy và tải hoặc giấu code; `medium` = bất thường, nên đọc trước khi cài; `low` = gợi ý yếu.
- **`why`** hiện ra cho người dùng đọc. Viết rõ cái gì chạy, chạy lúc nào, và dự án bình thường sẽ làm gì thay vào đó.
- **References:** dẫn link bài viết công khai về kỹ thuật đó nếu có.

## Các kiểu đóng góp khác

- **Báo một chiêu bạn từng gặp:** dùng form "Report a trap". Xoá mọi thông tin nhận diện nạn nhân.
- **Sửa engine** (kiểu match mới, định dạng output, chế độ container sắp tới): mở issue thảo luận trước.
- **Dịch tài liệu** luôn được hoan nghênh.

## Quy tắc ứng xử

Xem [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Để báo lỗ hổng của chính safe-takehome, xem [SECURITY.md](SECURITY.md).
