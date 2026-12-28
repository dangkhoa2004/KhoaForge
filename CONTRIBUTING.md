# Đóng góp cho KhoaForge

Cảm ơn bạn đã quan tâm. Khi tham gia, bạn đồng ý với [Quy tắc ứng xử](CODE_OF_CONDUCT.md).

## Báo lỗi và đề xuất

Tìm trong danh sách issue trước để tránh trùng, rồi tạo issue mới theo mẫu có sẵn. Lỗi bảo mật thì làm theo [Chính sách bảo mật](SECURITY.md), không đăng công khai.

## Gửi thay đổi

1. Fork kho mã nguồn và tạo nhánh mới từ `main`.
2. Cài công cụ bằng `npm install` (cần Node.js).
3. Sửa `index.html` hoặc `tailwind.css`, rồi chạy `npm run build` để cập nhật `style.css`. Không sửa trực tiếp `style.css`.
4. Chạy `npm run check` và `npm test`. Xem lại trang ở cỡ điện thoại và máy tính, cả giao diện sáng và tối.
5. Mở pull request, mô tả thay đổi và kèm ảnh chụp nếu có đổi giao diện.

Khi sửa Generator (`generator/`), chạy thêm `npm run test:browser` và build thật framework bạn đã sửa, ví dụ `npm run test:generated -- --only=vue-full`. Thêm tệp mới vào danh sách trong `sw.js`. Khi sửa component hoặc template trong `index.html`, chạy `npm run test:library` để so bản gốc với bản Generator tạo ra. Xem [docs/generator.md](docs/generator.md).

Mỗi pull request nên chỉ giải quyết một việc. Không đưa khóa API, mật khẩu hay thông tin cá nhân vào mã nguồn.

Các đóng góp được phát hành theo [giấy phép MIT](LICENSE) của dự án.
