# KhoaForge

**Design. Build. Create.** · Đăng Khoa

Thư viện UI tiếng Việt viết bằng HTML5, Tailwind CSS, ES Modules và JSON. Hiện có 150 component, 80 template, 30 theme và 500 icon SVG.

## Chạy local

Mở trực tiếp `index.html` để xem thư viện. Để giữ cùng vùng lưu trữ qua các lần làm việc, chạy `npm start` rồi mở [KhoaForge](http://localhost:4173/). Lần đầu npx có thể cần mạng để tải công cụ phục vụ tệp tĩnh.

## Cấu trúc và cách sửa

- `index.html` chứa giao diện, SVG, hiệu ứng trong `style#motion`, mẫu trang chủ trong `template#home` và JavaScript trong `script#app` ở cuối trang.
- Tìm `components-data`, `templates-data`, `categories-data`, `themes-data` và `icons-data` trong HTML để cập nhật các khối JSON. Khi thêm ví dụ có thẻ đóng script, ghi `<\/script>` trong JSON.
- `preview-base` và `preview-utilities` chứa CSS cho iframe và bản Full Code. Nếu thêm utility mới cho mẫu đóng gói, bổ sung quy tắc tương ứng vào CSS của mẫu hoặc `preview-utilities`.
- `tailwind.css` khai báo token, lớp giao diện và font Be Vietnam Pro ở cuối tệp (tệp font nằm trong `fonts/`). Tailwind chỉ quét `index.html` để tạo `style.css`. Không sửa trực tiếp tệp đã biên dịch.
- `generator/` chứa KhoaForge Generator, `generator.html` là trang giới thiệu cho công cụ tìm kiếm. Xem [docs/generator.md](docs/generator.md).
- `manifest.webmanifest`, `sw.js` và thư mục `icons/` cho phép cài KhoaForge lên Android, iPhone và mở khi mất mạng.
- `check.js` kiểm tra cú pháp JavaScript, JSON, trường dữ liệu, ID, danh mục, bảng màu và một số lớp CSS. Thư mục `reference/` chỉ dùng để đối chiếu nội bộ, được loại khỏi Git.

## Build và kiểm tra

```sh
npm ci
npm run build
npm run check
npm test
```

Dùng `npm run watch` khi chỉnh giao diện để Tailwind tự cập nhật `style.css`. Commit cả bản CSS đã biên dịch.

## Dùng thư viện

| Khu vực | Thao tác |
| --- | --- |
| `#/components` | Lọc theo danh mục, tag, từ khóa và thứ tự. Ctrl/Cmd + K mở tìm kiếm toàn thư viện. |
| `#/component/glass-dashboard` | Thử đổi tuần, kích thước, nền preview. Copy Code lấy tài liệu HTML hoàn chỉnh. Copy All kèm thông tin và hướng dẫn. |
| `#/icons` | Rê chuột hoặc nhấn để xem hoạt ảnh, chọn kiểu hoạt ảnh. Copy động lấy SVG kèm CSS chuyển động. |
| `#/badges` | Tìm theo tên trong 500 badge, xem trước và nhấn vào thẻ để sao chép Markdown. |
| `#/generator` | Tạo dự án frontend hoàn chỉnh và tải về dạng ZIP. |
| `#/inspector` | Chọn component, chỉnh phần tử gốc đầu tiên và sao chép CSS hoặc HTML. |
| `#/ai` | Thử “Create a purple pricing card”. Demo chọn mẫu theo từ khóa và thay màu. |
| `#/help` | Xem phím tắt và cách sao lưu dữ liệu. |

## KhoaForge Generator

Mở `#/generator` để tạo dự án frontend chạy được ngay. Mọi thứ diễn ra trong trình duyệt, không cần máy chủ.

1. Đặt tên dự án, chọn framework, ngôn ngữ và trình quản lý gói.
2. Chọn một template và, nếu cần, component, theme, icon, badge và dependency.
3. Xem trước giao diện và mã nguồn, rồi nhấn **Generate ZIP**.
4. Giải nén và làm theo README trong dự án, ví dụ `npm install` rồi `npm run dev`.

| Nhóm | Framework |
| --- | --- |
| npm, pnpm, yarn | React, Vue, Svelte (Vite), Next.js, Nuxt, SvelteKit, Angular, Astro |
| SDK riêng | Blazor WebAssembly (.NET), Vaadin (Java, Maven), Flutter Web (Dart) |
| Không cần cài đặt | HTML, CSS, JavaScript |

Generator dùng chính thư viện của KhoaForge: 150 component, 80 template, 30 theme và 500 icon. Icon và badge cũng tải riêng được. Cách hoạt động, thêm framework và cập nhật phiên bản nằm trong [docs/generator.md](docs/generator.md).

## Dữ liệu và giới hạn

Danh mục `badges.js` gồm 381 badge từ [Badge Preview Service](https://github.com/dangkhoa2004/badge-preview-service) theo giấy phép MIT và 119 badge bổ sung dựa trên dữ liệu [Simple Icons](https://simpleicons.org/). KhoaForge chỉ tải danh mục khi mở Badges. Ảnh xem trước cần kết nối đến Shields.io và chỉ tải khi thẻ xuất hiện trên màn hình. Tìm kiếm chạy trong trình duyệt.

Lượt thích ban đầu là số liệu minh họa. Top Today xếp theo lượt thích. Bookmark, lượt thích mới, hồ sơ, lịch sử và thông báo lưu trong localStorage theo từng địa chỉ website và hồ sơ trình duyệt. Không có đồng bộ, tài khoản, AI từ xa hay gửi email thật.

Preview chạy trong iframe sandbox giới hạn tài nguyên mạng. Tài liệu HTML sao chép ra ngoài chạy độc lập với sandbox của KhoaForge.

## Triển khai GitHub Pages

1. Chạy build và kiểm tra. Đưa các tệp dự án lên nhánh `main` của repository `khoaforge`. Đặt index.html, style.css, badges.js, generator.html, generator/, lenis.min.js, manifest.webmanifest, sw.js, fonts/ và icons/ cùng cấp ở gốc, kèm OFL.txt và LICENSE.
2. Mở **Settings → Pages → Build and deployment**. Chọn **Deploy from a branch**, nhánh **main**, thư mục **/(root)** và **Save** theo [hướng dẫn GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
3. Mở URL do Pages cung cấp, thử `#/components/buttons` và tải lại. Đường dẫn tài nguyên tương đối và hash routing cho phép chạy dưới thư mục con.

Font Be Vietnam Pro được phân phối kèm [giấy phép OFL](OFL.txt).

Mã dự án sử dụng [MIT](LICENSE). Xem [Privacy Policy](PRIVACY.md), [Terms of Use](TERMS.md) và [giấy phép tài nguyên bên thứ ba](THIRD_PARTY.md).

## Contributors

Các trợ lý AI hỗ trợ phát triển KhoaForge

- Codex
- Antigravity
