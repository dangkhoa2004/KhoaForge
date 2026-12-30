# Tài khoản

Người xem cần tài khoản để dùng Generator, Hồ sơ & cài đặt, Đã lưu, lưu và thích mẫu. Firebase Authentication lo việc đăng nhập và gửi email, Cloud Firestore giữ dữ liệu đồng bộ. Khi chưa có cấu hình Firebase, website không hiện mục đăng nhập và mọi trang mở cho mọi người.

## Bật tài khoản

Làm trong [Firebase console](https://console.firebase.google.com/). Gói Spark miễn phí là đủ, không cần thẻ thanh toán.

1. **Tạo dự án** và thêm một **Web app**. Không cần Firebase Hosting hay Google Analytics.
2. **Authentication → Sign-in method:** bật **Email/Password** và **Google**.
3. **Authentication → Settings → Authorized domains:** thêm `dangkhoa2004.github.io`. Muốn thử khi chạy `npm run dev` thì thêm `localhost`.
4. **Firestore Database:** tạo cơ sở dữ liệu ở chế độ production. Vị trí gần Việt Nam là `asia-southeast1` (Singapore). Vị trí không đổi được về sau.
5. **Firestore Database → Rules:** dán toàn bộ [firestore.rules](../firestore.rules) rồi nhấn Publish. Thiếu bước này thì đồng bộ sẽ báo lỗi. Đăng lại mỗi khi tệp này thay đổi.
6. **Authentication → Templates:** sửa một mẫu email bất kỳ, chọn **customize action URL** và nhập `https://dangkhoa2004.github.io/KhoaForge/account/action/`. Thiết lập này áp dụng cho mọi email. Nếu bỏ qua, liên kết trong email mở trang mặc định của Firebase và vẫn dùng được.
7. Chép `apiKey`, `authDomain`, `projectId`, `appId` của Web app vào `CONFIG` trong [src/lib/account/config.ts](../src/lib/account/config.ts), rồi build lại.

Bốn giá trị ở bước 7 là [thông tin công khai](https://firebase.google.com/docs/projects/api-keys). Quy tắc Firestore mới là thứ bảo vệ dữ liệu. Không đưa tệp service account lên kho mã.

Để thêm GitHub: tạo OAuth App trên GitHub, bật GitHub trong Sign-in method, rồi thêm `'github'` vào `PROVIDERS` trong cùng tệp.

Giới hạn của gói miễn phí: 150 email đặt lại mật khẩu và 1.000 email xác minh mỗi ngày, 50.000 lượt đọc và 20.000 lượt ghi Firestore mỗi ngày.

## Khi phiên kết thúc

Đăng xuất, xóa tài khoản hoặc đổi mật khẩu trên máy khác đều làm dữ liệu tài khoản rời khỏi thiết bị. Trước khi tạo tài liệu mới trên Firestore, máy hỏi Firebase xem tài khoản còn tồn tại không, nên dữ liệu đã xóa không quay lại từ một máy còn đăng nhập.

## Sự đồng ý

Trước khi đăng ký hoặc tiếp tục với Google, người dùng tự đánh dấu hai ô: điều khoản và độ tuổi, xử lý dữ liệu cá nhân. Phiên bản chính sách (`POLICY_VERSION`) và thời điểm đồng ý được ghi vào `consents/{uid}` để chứng minh sau này. Nghĩa vụ của người vận hành nằm trong [legal.md](legal.md).

## Các trang

Khi chưa đăng nhập, header chỉ có nút Đăng nhập. Đã lưu và Hồ sơ & cài đặt hiện trong header và chân trang sau khi đăng nhập. Liên kết Đăng ký nằm ở trang đăng nhập.

`/generator/`, `/profile/` và `/bookmarks/` nằm trong `MembersPage` ([members.tsx](../src/components/account/members.tsx)). Người chưa đăng nhập mở các trang này, hoặc nhấn lưu hay thích, sẽ tới `/login/` rồi quay lại đúng chỗ sau khi đăng nhập. Thêm một trang cần đăng nhập: đặt nội dung của nó trong `MembersPage`.

Website là các tệp tĩnh, nên việc chặn chạy trong trình duyệt và chỉ quyết định website mời dùng gì. Mã của Generator vẫn là tệp công khai. Dữ liệu tài khoản do [firestore.rules](../firestore.rules) bảo vệ.

| Địa chỉ | Việc |
| --- | --- |
| `/login/`, `/register/` | Đăng nhập, đăng ký bằng email hoặc Google |
| `/forgot-password/`, `/reset-password/` | Yêu cầu email và chọn mật khẩu mới |
| `/verify-email/` | Xác minh email, gửi lại email |
| `/profile/` | Hồ sơ và cài đặt. Mục Tài khoản có đồng bộ, đổi mật khẩu, đăng xuất, xóa tài khoản |
| `/account/action/` | Nhận liên kết từ email và chuyển tới trang phù hợp |

## Đồng bộ

- Mỗi tài khoản có một tài liệu `users/{uid}` gồm `prefs`, `likes`, `saves` và `updatedAt`. Chế độ nhẹ, lịch sử, thông báo, mẫu tự nhập và dự án Generator ở lại thiết bị.
- Thiết bị nhớ trạng thái đã thống nhất lần trước (`khoaforge-synced`). `merge.ts` so trạng thái đó với dữ liệu hiện tại để biết mục nào mới thêm, mục nào đã xóa, nên hai máy cùng thay đổi vẫn giữ được cả hai.
- Lần đăng nhập đầu trên một máy: danh sách được gộp, còn hồ sơ và giao diện lấy theo tài khoản.
- Đăng xuất: đồng bộ lần cuối, xóa hồ sơ, danh sách, lịch sử và thông báo khỏi máy, rồi về trang chủ. Dự án Generator và mẫu tự nhập ở lại vì không có trong tài khoản.
- Xóa tài khoản: xóa dữ liệu trên máy chủ và cùng những phần đó trên máy đang dùng.
- Đăng nhập tài khoản khác khi phiên trước hết hạn mà chưa đăng xuất: chỉ phần thêm sau lần đồng bộ cuối đi vào tài khoản mới.
- Đồng bộ chạy khi mở trang, 1,5 giây sau một thay đổi, khi có mạng lại và khi quay lại tab sau hơn một phút.

Mã của Firebase chỉ tải khi mở trang tài khoản hoặc khi trình duyệt đã đăng nhập từ trước.

## Kiểm tra

`npm run build && npm run test:account` chạy bộ giả lập của Firebase trên máy, không cần dự án thật và không gửi email. Lệnh thử quy tắc Firestore cùng mọi trang ở trên. Bộ giả lập cần Java 21 trở lên. Trang chỉ dùng bộ giả lập khi mở từ `localhost` và có khóa `khoaforge-emulator` trong localStorage. Giá trị `off` tắt tài khoản, `npm run test:browser` dùng giá trị này để thử Generator và hồ sơ.
