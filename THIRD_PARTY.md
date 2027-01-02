# Giấy phép và ghi công

Mã, component, template, theme, icon và biểu tượng ứng dụng của KhoaForge theo [giấy phép MIT](LICENSE). Một phần được viết với sự hỗ trợ của trợ lý AI và do chủ dự án chọn, sửa và kiểm tra. Phần còn lại dưới đây là của bên thứ ba.

## Có trong website

| Thành phần | Giấy phép | Ghi chú |
| --- | --- | --- |
| [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro) | [SIL OFL 1.1](OFL.txt) | Font, phục vụ cùng website |
| [Next.js](https://github.com/vercel/next.js), [React](https://github.com/facebook/react) | MIT | |
| [Lenis](https://github.com/darkroomengineering/lenis) | MIT | Cuộn mượt |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | MIT | CSS nền |
| [Firebase JavaScript SDK](https://github.com/firebase/firebase-js-sdk) | Apache-2.0 | Chỉ tải ở trang tài khoản và khi đã đăng nhập |
| [idb](https://github.com/jakearchibald/idb) | ISC | Đi cùng Firebase |
| [Badge Preview Service](https://github.com/dangkhoa2004/badge-preview-service) | MIT | Dữ liệu của 381 badge |
| [Simple Icons](https://github.com/simple-icons/simple-icons) | CC0-1.0 | Tên và mã màu của 119 badge. Logo của từng thương hiệu có thể có điều kiện riêng, xem [lưu ý của dự án](https://github.com/simple-icons/simple-icons/blob/develop/DISCLAIMER.md) |
| [vnlogos](https://github.com/RinNguyens/vnlogos) | MIT | Danh mục 903 thương hiệu, 78 ngân hàng, 1.898 logo lập trình và 263 quốc kỳ trên trang Logos. Logo của từng thương hiệu và tổ chức thuộc chủ sở hữu tương ứng |

Toàn văn các giấy phép nằm trong [third-party-licenses.txt](https://dangkhoa2004.github.io/KhoaForge/third-party-licenses.txt).

## Dịch vụ bên ngoài

Ảnh badge do [Shields.io](https://shields.io/) tạo khi hiển thị, ảnh logo trên trang Logos tải từ [jsDelivr](https://www.jsdelivr.com/) (gói `vnlogos`). Đăng nhập dùng Firebase, thống kê dùng Google Analytics. Dữ liệu các dịch vụ này nhận có trong [Chính sách quyền riêng tư](PRIVACY.md).

## Chỉ dùng khi phát triển

[Marked](https://github.com/markedjs/marked), TypeScript, ESLint, Playwright và các gói khác trong `package-lock.json` không được phân phối cùng website. Mỗi gói theo giấy phép riêng.

## Dự án do Generator tạo ra

Dự án chứa mã của KhoaForge theo giấy phép MIT, kèm tệp `KHOAFORGE-LICENSE.txt`. Generator không chép mã của bên thứ ba. Khi bạn cài đặt, trình quản lý gói tải thư viện từ npm, NuGet, Maven hoặc pub.dev, mỗi gói theo giấy phép riêng. Danh sách và phiên bản nằm trong [versions.ts](src/generator/catalog/versions.ts).

## Nhãn hiệu

Google, GitHub và mọi tên, logo khác thuộc chủ sở hữu tương ứng, chỉ dùng để nhận biết dịch vụ. Giấy phép MIT và CC0 không cấp quyền nhãn hiệu.

## Nguồn gốc của thư viện

HTML, CSS và JavaScript của 150 component và 80 template không tải ảnh, font hay mã từ địa chỉ bên ngoài. Test của dự án kiểm tra việc này. Nếu bạn cho rằng một mẫu dùng tác phẩm của bạn, hãy báo theo mục 7 của [Điều khoản sử dụng](TERMS.md).
