# Việc của người vận hành

Tài liệu này dành cho người đưa KhoaForge hoặc một bản sao của nó lên mạng tại Việt Nam. Đây là bản tóm tắt để chuẩn bị, không phải tư vấn pháp lý. Hãy đối chiếu với văn bản gốc hoặc hỏi luật sư.

Văn bản chính: [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?pageid=27160&docid=214590) và Nghị định 356/2025/NĐ-CP, cùng có hiệu lực từ 01/01/2026.

## Trước khi mở đăng ký

1. Sửa tên, địa chỉ và email trong [PRIVACY.md](../PRIVACY.md), [TERMS.md](../TERMS.md), [SECURITY.md](../SECURITY.md) và chân trang nếu bạn vận hành một bản sao.
2. Đăng [firestore.rules](../firestore.rules) lên Firebase. Bản này có thêm `consents`, nơi lưu bằng chứng đồng ý. Thiếu bước này, đăng nhập vẫn chạy nhưng bằng chứng không được lưu.
3. Trong Google Analytics, đặt thời gian giữ dữ liệu không quá 14 tháng, đúng như PRIVACY.md.
4. Đọc và chấp nhận điều khoản xử lý dữ liệu của Firebase và Google Analytics trong phần cài đặt của từng dịch vụ.

## Hồ sơ phải nộp

| Hồ sơ | Căn cứ | Hạn |
| --- | --- | --- |
| Đánh giá tác động chuyển dữ liệu cá nhân xuyên biên giới | Điều 20 của Luật, Điều 17 và 18 của Nghị định, Mẫu 09 | 60 ngày từ ngày đầu tiên chuyển dữ liệu |
| Đánh giá tác động xử lý dữ liệu cá nhân | Điều 21 của Luật | 60 ngày từ ngày đầu tiên xử lý |

Lưu dữ liệu người dùng trên Firebase là chuyển dữ liệu ra nước ngoài. Hồ sơ gửi tới cơ quan chuyên trách bảo vệ dữ liệu cá nhân thuộc Bộ Công an, trực tuyến, trực tiếp hoặc qua bưu chính.

Điều 38 cho doanh nghiệp nhỏ và doanh nghiệp khởi nghiệp chọn không thực hiện Điều 21, 22 và khoản 2 Điều 33 trong 5 năm, và miễn cho hộ kinh doanh, doanh nghiệp siêu nhỏ. Miễn trừ không áp dụng khi trực tiếp xử lý dữ liệu nhạy cảm. Điều khoản không nhắc tới cá nhân không đăng ký kinh doanh, và không miễn Điều 20. Google Analytics có thể được coi là theo dõi hành vi, tức dữ liệu nhạy cảm. Hãy hỏi cơ quan chuyên trách nếu chưa rõ.

## Khi nhận yêu cầu về dữ liệu

Phản hồi trong 2 ngày làm việc. Thời hạn thực hiện theo Điều 5 của Nghị định:

| Yêu cầu | Tự thực hiện | Có bên xử lý hoặc bên thứ ba |
| --- | --- | --- |
| Xem, chỉnh sửa, cung cấp | 10 ngày | 15 ngày |
| Rút lại đồng ý, hạn chế, phản đối | 15 ngày | 20 ngày |
| Xóa | 20 ngày | 30 ngày |

Mở Firebase console, tìm email trong Authentication để lấy UID, rồi xem hoặc xóa `users/{uid}` và `consents/{uid}` trong Firestore và xóa tài khoản trong Authentication. Chỉ làm khi yêu cầu đến từ email của tài khoản. Ghi lại ngày nhận và ngày xong.

## Khi có sự cố dữ liệu

1. Chặn nguyên nhân: đổi khóa, siết quy tắc, tạm tắt đăng nhập.
2. Ghi lại thời điểm, loại và lượng dữ liệu, hậu quả, việc đã làm.
3. Thông báo cho cơ quan chuyên trách trong 72 giờ nếu thuộc Điều 23 của Luật, theo Mẫu 08 của Nghị định.
4. Báo cho người bị ảnh hưởng.

## Khi đổi cách xử lý dữ liệu

Sửa PRIVACY.md, đổi ngày cập nhật và `POLICY_VERSION` trong [config.ts](../src/lib/account/config.ts). Test báo lỗi khi hai ngày khác nhau. Mục đích mới cần sự đồng ý mới. Xem lại hồ sơ đã nộp mỗi 6 tháng nếu nội dung thay đổi.
