# KhoaForge Generator

Trang `#/generator` tạo dự án frontend hoàn chỉnh trong trình duyệt. Không có máy chủ, không có bước build cho chính Generator: các tệp trong `generator/` là ES module được nạp khi mở trang.

## Luồng xử lý

1. `core/validate.js` nhận bất kỳ dữ liệu nào (biểu mẫu, liên kết chia sẻ, localStorage) và trả về một cấu hình hợp lệ kèm danh sách lỗi.
2. `core/resolve.js` tính dependency, gói kéo theo và xung đột.
3. `core/generate.js` gom mọi thứ thành một `plan`, rồi gọi generator của framework để ghi vào hệ thống tệp ảo (`core/vfs.js`).
4. Phần xem mã nguồn và ZIP (`core/zip.js`) dùng cùng một kết quả. Cùng cấu hình luôn cho cùng một tệp ZIP.

| Thư mục | Nội dung |
| --- | --- |
| `generator/app.js`, `ui/`, `i18n.js`, `generator.css` | Giao diện, tiếng Việt và tiếng Anh |
| `generator/catalog/` | Framework, dependency, phiên bản, preset, theme, icon, badge, thư viện |
| `generator/core/` | Engine, không phụ thuộc giao diện, chạy được trong Node.js |
| `generator/generators/` | Mã nguồn được tạo ra cho từng framework |

## Thư viện

`catalog/library.js` đọc thẳng component, template, theme và icon từ các khối JSON trong `index.html`, nên mẫu mới thêm vào trang tự có trong Generator. Mỗi mẫu trở thành một component của framework:

- HTML được chuyển sang cú pháp của framework (`core/markup.js`).
- CSS nằm trong `@scope (.kf-<id>)`, không ảnh hưởng phần khác. Cần Chrome 118, Safari 17.4, Firefox 128 trở lên.
- JavaScript thành hàm `mount(element)`, tự dọn sự kiện và bộ đếm khi component bị gỡ. Vì vậy phần hành vi thao tác DOM trực tiếp thay vì dùng state của framework.
- Mẫu có nền và bảng màu riêng giữ màu gốc. Các mẫu còn lại đổi theo theme.

Bản Flutter Web hiển thị component và template trong iframe. Icon, badge và theme là widget Dart thật.

## Dự án được hỗ trợ

| Framework | Ngôn ngữ | Cách cài |
| --- | --- | --- |
| React, Vue, Svelte (Vite), Next.js, Nuxt, SvelteKit, Astro | TypeScript, JavaScript | npm, pnpm, yarn |
| Angular | TypeScript | npm, pnpm, yarn |
| Blazor WebAssembly | C# | .NET SDK |
| Vaadin Flow | Java | JDK, Maven |
| Flutter Web | Dart | Flutter SDK |
| HTML | JavaScript | Không cần |

Dependency nào dùng được với framework nào được khai báo trong `catalog/dependencies.js`. Lựa chọn không dùng được bị ẩn hoặc báo xung đột kèm cách sửa.

## Cập nhật phiên bản

Mọi phiên bản nằm trong `catalog/versions.js`, được ghim chính xác, không dùng `latest`.

1. Chạy `node scripts/check-versions.mjs` để xem gói npm nào có bản mới. Script bỏ qua bản phát hành dưới 3 ngày. Phiên bản .NET, Vaadin, Flutter và GitHub Actions phải xem bằng tay.
2. Sửa phiên bản, tăng `CATALOG.version` và `CATALOG.checkedAt`. Xem lại `CATALOG.node` nếu một gói đổi yêu cầu Node.js.
3. Chạy `npm test` rồi build thật các framework bị ảnh hưởng (xem bên dưới).

TypeScript được giữ ở 6.0 vì typescript-eslint và eslint-config-next chưa nhận 6.1.

## Thêm framework hoặc dependency

- **Framework:** thêm mục vào `catalog/frameworks.js`, viết `generators/<tên>.js`, thêm tệp vào `sw.js` và thêm dự án mẫu vào `scripts/matrix.mjs`.
- **Dependency:** thêm mục vào `catalog/dependencies.js` và phiên bản vào `catalog/versions.js`. Chỉ thêm khi dự án tạo ra thật sự dùng gói đó.

Test sẽ báo lỗi nếu thiếu phần nào.

## Kiểm tra

| Lệnh | Việc |
| --- | --- |
| `npm run check` | Dữ liệu trang, cú pháp và danh sách tệp ngoại tuyến |
| `npm test` | Engine: mọi framework với mọi template, dependency, tên, lỗi, liên kết, ZIP |
| `npm run test:browser` | Giao diện trong Chromium |
| `npm run test:library` | So ảnh 230 mẫu gốc với component được tạo ra |
| `npm run test:generated -- --only=vue-full --dir=../kf-out` | Cài, lint, kiểm tra kiểu, test và build dự án thật, ngoài thư mục này |
| `node scripts/check-built.mjs ../kf-out` | Mở dự án đã build trong trình duyệt |

Hai lệnh trình duyệt cần Playwright: `npm install --no-save playwright` rồi `npx playwright install chromium`, hoặc đặt `CHANNEL=chrome` để dùng Chrome có sẵn. Blazor, Vaadin và Flutter cần SDK tương ứng trong PATH.

## Liên kết và lưu trữ

Liên kết chia sẻ có dạng `#/generator?…` và chỉ chứa phần khác mặc định. Dữ liệu hỏng hoặc lạ được thay bằng giá trị hợp lệ. `generator.html` là trang cho công cụ tìm kiếm và chuyển tới `#/generator`, giữ nguyên tham số. Cấu hình gần nhất nằm trong `localStorage` (`khoaforge:generator`), không có trong bản sao lưu ở Cài đặt.

## Giới hạn

- Không tạo backend, không tạo lockfile. Lockfile xuất hiện sau lần cài đầu tiên.
- Mã JavaScript của mẫu trong thư viện là JavaScript cả trong dự án TypeScript, có kiểu cho hàm `mount`.
- Danh sách phiên bản được kiểm tra vào ngày ghi trong `CATALOG.checkedAt`.
