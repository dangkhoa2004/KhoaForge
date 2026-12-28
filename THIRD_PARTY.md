# Third-party assets

- Mã KhoaForge và biểu tượng ứng dụng do dự án phân phối được ghi trong [LICENSE](LICENSE).
- Be Vietnam Pro được phân phối theo [SIL OFL 1.1](OFL.txt).
- Website dùng [Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react) và [Lenis](https://github.com/darkroomengineering/lenis) (cuộn mượt), đều theo giấy phép MIT. Mã được phục vụ cùng website, không tải từ CDN. Bản build kèm toàn văn thông báo trong `third-party-licenses.txt`.
- [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) và [Marked](https://github.com/markedjs/marked) (MIT) chỉ dùng khi build.
- Badge từ [Badge Preview Service](https://github.com/dangkhoa2004/badge-preview-service) giữ thông báo MIT trong `src/data/badges.LICENSE`. Badge bổ sung dùng dữ liệu màu và tên logo từ [Simple Icons](https://simpleicons.org/), dự án phát hành dữ liệu theo [CC0](https://github.com/simple-icons/simple-icons/blob/develop/LICENSE.md). SVG badge do Shields.io cung cấp khi truy cập.
- Generator không chứa mã của bên thứ ba. Dự án tạo ra tải các gói công khai (npm, NuGet, Maven, pub.dev) khi bạn cài đặt, mỗi gói theo giấy phép riêng. Danh sách và phiên bản nằm trong `src/generator/catalog/versions.ts`. Component, template, theme và icon trong dự án là của KhoaForge, theo [LICENSE](LICENSE).
- Logo và nhãn hiệu có thể có điều kiện sử dụng riêng. Không mặc nhiên cấp quyền nhãn hiệu theo MIT hoặc CC0.
- Mẫu và nội dung do người dùng khôi phục từ bản sao lưu thuộc chủ sở hữu tương ứng. Kiểm tra quyền sử dụng hình ảnh, font và mã của từng bên thứ ba trước khi xuất bản.
- Đợt rà soát danh mục không phát hiện thẻ img hoặc URL HTTP ngoài namespace SVG trong HTML, CSS và JavaScript của 69 component và 36 template đầu tiên. Điều này không xác nhận quyền tác giả của từng thiết kế. Kiểm tra nguồn thiết kế và quyền sử dụng trước khi tái phân phối.
