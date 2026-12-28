# Chính sách bảo mật

## Preview

Danh sách hiển thị 230 mẫu của thư viện như component của trang, vì mã đó nằm trong kho mã này và được duyệt như phần còn lại của website. Trang chi tiết, Generator và mọi mẫu nhập từ bản sao lưu chạy mã trong iframe có sandbox, không cấp allow-same-origin. CSP chặn tài nguyên mạng mặc định, chỉ cho phép script và style nội tuyến, ảnh data/blob và font từ website. Biểu mẫu không được gửi ra ngoài.

Sandbox không giới hạn CPU hoặc bộ nhớ và không bảo đảm mã lạ hoàn toàn an toàn. Chỉ chạy mã đáng tin cậy, tránh nhập bí mật. Không dùng dữ liệu localStorage để lưu khóa API hoặc mật khẩu.

## Phiên bản được hỗ trợ

Chỉ phiên bản mới nhất trên nhánh `main` được sửa lỗi bảo mật.

## Báo lỗi bảo mật

**Không tạo issue công khai.** Gửi email tới [dev.dangkh0a229@gmail.com](mailto:dev.dangkh0a229@gmail.com) với tiêu đề bắt đầu bằng "Bảo mật", gồm:

- mô tả lỗi và mức ảnh hưởng
- các bước tái hiện
- trình duyệt, thiết bị và ảnh chụp nếu có

Vui lòng không công bố chi tiết trước khi lỗi được sửa, và không truy cập hay thay đổi dữ liệu của người khác khi kiểm thử.
