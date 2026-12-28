// All Generator text. Catalog entries carry their own [vi, en] pair.
export type Lang = 'vi' | 'en'
export const LANGUAGES = [['vi', 'Tiếng Việt'], ['en', 'English']] as const
const vi = {
  intro: 'Chọn framework, giao diện và thư viện. Tải về một dự án frontend chạy được ngay.',
  language: 'Ngôn ngữ', presets: 'Mẫu sẵn', share: 'Chia sẻ', reset: 'Đặt lại',
  s1: 'Cấu hình dự án', s2: 'Template', s3: 'UI Component', s4: 'Theme', s5: 'Icon', s6: 'Badge', s7: 'Thư viện bổ sung', s8: 'Live Preview', s9: 'Mã nguồn',
  s2d: '80 template của KhoaForge. Mỗi dự án dùng đúng một mẫu.',
  s3d: '150 component của KhoaForge. Mẫu bạn chọn có thư mục riêng trong dự án và hiện ở trang thư viện.',
  s4d: '30 theme của KhoaForge. Chọn từ hai theme để dự án có nút đổi theme.',
  s5d: '500 icon của KhoaForge. Dự án chỉ chứa những icon bạn chọn.',
  s6d: 'Màu badge tự theo theme đang dùng.',
  s7d: 'Phiên bản đã được kiểm tra cùng nhau.',
  selectAll: 'Chọn hết', selectFound: 'Chọn {n} kết quả', chosenOf: 'Đã chọn {n} trên {all}', onlyChosen: 'Chỉ hiện mục đã chọn', find_template: 'Tìm template', find_component: 'Tìm component', noItems: 'Không có mẫu phù hợp. Thử từ khóa khác.', current: 'Đang dùng', themed: 'đổi theo theme', ownPalette: 'Template {name} có bảng màu riêng nên theme chỉ đổi phần xung quanh.',
  page: 'Trang', page_home: 'Trang chủ', page_library: 'Thư viện', less: 'Thu gọn', moreOf: 'Hiện thêm {n} icon', useComponent: 'Thêm component này', text: 'Màu chữ', textColor: 'Theo màu chữ', cancel: 'Hủy', resetDetail: 'Mọi lựa chọn hiện tại sẽ mất. Bạn không thể hoàn tác.', noNpm: '{name} không dùng gói npm.',
  framework: 'Framework', name: 'Tên dự án', nameHint: 'Chữ thường, số và dấu gạch ngang. Cũng là tên thư mục trong ZIP.',
  description: 'Mô tả', projectVersion: 'Phiên bản dự án', author: 'Tác giả', codeLanguage: 'Ngôn ngữ lập trình', packageManager: 'Trình quản lý gói',
  previewTemplate: 'Xem thử {name}', look: 'Xem thử', looking: 'Đang xem', makeDefault: 'Đặt mặc định', isDefault: 'Mặc định',
  oneTheme: 'Một theme, không có nút đổi theme.', manyThemes: '{n} themes, dự án có nút đổi theme.', lastTheme: 'Cần ít nhất một theme.',
  searchIcons: 'Tìm icon bằng tiếng Anh', category: 'Nhóm', all: 'Tất cả', noIcons: 'Không có icon phù hợp. Thử từ khóa khác.',
  size: 'Cỡ', stroke: 'Độ dày nét', color: 'Màu', custom: 'Tự chọn', customColor: 'Mã màu', chosenIcons: '{n} icon đã chọn', clear: 'Xóa hết', remove: 'Bỏ {name}', getSvg: 'Tải SVG {name}',
  downloadIcon: 'Tải SVG', downloadIcons: 'Tải ZIP icon', needIcon: 'Chọn ít nhất một icon để tải.', downloadBadges: 'Tải ZIP badge', needBadge: 'Chọn ít nhất một badge để tải.',
  badgeText: 'Nội dung', tone: 'Màu', shape: 'Hình dạng', icon: 'Icon', noIcon: 'Không có', customise: 'Tùy chỉnh badge', needIconFirst: 'Chọn icon ở mục 5 để gắn vào badge.',
  sm: 'Nhỏ', md: 'Vừa', lg: 'Lớn', rounded: 'Bo góc', pill: 'Viên thuốc', square: 'Vuông',
  success: 'Success', warning: 'Warning', error: 'Error', info: 'Info', accent: 'Accent', muted: 'Muted',
  addDeps: 'Thêm thư viện', noDeps: 'Chưa thêm thư viện nào. Dự án vẫn chạy đầy đủ.', chosenDeps: '{n} thư viện đã chọn', searchDeps: 'Tìm theo tên, mô tả hoặc từ khóa', noMatch: 'Không có thư viện phù hợp.', done: 'Xong',
  packages: 'Gói sẽ cài', runtime: 'dependencies', development: 'devDependencies', base: 'bắt buộc', auto: 'tự thêm',
  ui: 'Giao diện', routing: 'Điều hướng', state: 'Trạng thái', data: 'Dữ liệu', forms: 'Biểu mẫu', testing: 'Kiểm thử', quality: 'Chất lượng mã', devops: 'Triển khai',
  view: 'Khung xem trước', hide: 'Thu gọn', show: 'Mở lại', device: 'Kích thước', desktop: 'Máy tính', phone: 'Điện thoại', previewTheme: 'Theme đang xem', previewing: 'Đang xem {name}', defaultIs: 'Mặc định {name}', expand: 'Xem lớn',
  files: 'Tệp dự án', copy: 'Sao chép', copied: 'Đã sao chép {name}', lines: '{n} dòng', fixFirst: 'Sửa lỗi trong cấu hình để xem mã nguồn.', source: 'Nội dung {path}',
  generate: 'Generate ZIP', generating: 'Đang tạo…', summary: '{n} tệp, {size}', problems: '{n} lỗi cần sửa', done_zip: 'Đã tạo {file}', failed: 'Không tạo được tệp. Hãy thử lại.',
  linkCopied: 'Đã sao chép liên kết cấu hình', ignored: 'Đã bỏ qua giá trị không hợp lệ trong liên kết: {ids}', badLink: 'Liên kết không đọc được, có thể thuộc phiên bản khác. Đang dùng cấu hình gần nhất.', resetAsk: 'Đưa toàn bộ cấu hình về mặc định?', wasReset: 'Đã đặt lại cấu hình', close: 'Đóng', use: 'Dùng template này',
  previewFailed: 'Không hiển thị được bản xem trước.', fix: 'Cách sửa', keep: 'Giữ {name}', drop: 'Bỏ {name}', swap: 'Đổi sang {name}',
  e_required: 'Trường này là bắt buộc.', e_long: 'Tối đa {max} ký tự.', e_slug: 'Chỉ dùng chữ thường, số và dấu gạch ngang.', e_useSlug: 'Dùng {slug}', e_reserved: 'Windows không cho phép tên này.', e_semver: 'Dùng dạng 1.0.0.', e_choice: 'Giá trị không hợp lệ.', e_duplicate: 'Có mục bị lặp.', e_unknownIds: 'Không có trong danh mục: {ids}.', e_noTheme: 'Chọn ít nhất một theme.', e_defaultTheme: 'Theme mặc định phải nằm trong các theme đã chọn.', e_color: 'Dùng mã màu dạng #112233.', e_badgeOption: 'Tùy chọn badge không hợp lệ.', e_badgeIcon: 'Badge {id} dùng icon chưa được chọn.', e_nameIsPackage: '{name} là tên một gói mà dự án cài đặt. Hãy đổi tên dự án.', e_unknown: 'Không có thư viện {id}.', e_unsupported: '{id} chưa hỗ trợ framework này.', e_unsupportedInstead: '{id} không dùng được với framework này.', e_exclusive: 'Chỉ dùng một trong các thư viện: {ids}.', w_ciWithoutChecks: 'CI chỉ chạy build. Thêm ESLint hoặc Vitest để có thêm bước kiểm tra.',
}
export type TextKey = keyof typeof vi
const en: Record<TextKey, string> = {
  intro: 'Pick a framework, a design and your libraries. Download a frontend project that runs right away.',
  language: 'Language', presets: 'Presets', share: 'Share', reset: 'Reset',
  s1: 'Project configuration', s2: 'Template', s3: 'UI components', s4: 'Themes', s5: 'Icons', s6: 'Badges', s7: 'Dependencies', s8: 'Live preview', s9: 'Source code',
  s2d: 'The 80 KhoaForge templates. A project uses exactly one.',
  s3d: 'The 150 KhoaForge components. Each one you select gets its own folder and appears on the library page.',
  s4d: 'The 30 KhoaForge themes. Pick two or more and the project gets a theme switcher.',
  s5d: 'The 500 KhoaForge icons. The project contains only the ones you select.',
  s6d: 'Badge colours follow the active theme.',
  s7d: 'These versions were tested together.',
  selectAll: 'Select all', selectFound: 'Select {n} results', chosenOf: '{n} of {all} selected', onlyChosen: 'Show selected only', find_template: 'Search templates', find_component: 'Search components', noItems: 'Nothing matches. Try another word.', current: 'In use', themed: 'follows the theme', ownPalette: 'The {name} template has its own palette, so a theme only changes the parts around it.',
  page: 'Page', page_home: 'Home', page_library: 'Library', less: 'Show less', moreOf: 'Show {n} more icons', useComponent: 'Add this component', text: 'Text colour', textColor: 'Text colour', cancel: 'Cancel', resetDetail: 'Every current choice will be lost. This cannot be undone.', noNpm: '{name} does not use npm packages.',
  framework: 'Framework', name: 'Project name', nameHint: 'Lowercase letters, numbers and hyphens. Also the folder name in the ZIP.',
  description: 'Description', projectVersion: 'Project version', author: 'Author', codeLanguage: 'Programming language', packageManager: 'Package manager',
  previewTemplate: 'Preview {name}', look: 'Preview', looking: 'Previewing', makeDefault: 'Make default', isDefault: 'Default',
  oneTheme: 'One theme, no theme switcher.', manyThemes: '{n} themes, with a theme switcher.', lastTheme: 'At least one theme is needed.',
  searchIcons: 'Search icons', category: 'Category', all: 'All', noIcons: 'No matching icon. Try another word.',
  size: 'Size', stroke: 'Stroke width', color: 'Colour', custom: 'Custom', customColor: 'Colour code', chosenIcons: '{n} selected icons', clear: 'Clear all', remove: 'Remove {name}', getSvg: 'Download {name} as SVG',
  downloadIcon: 'Download SVG', downloadIcons: 'Download icon ZIP', needIcon: 'Select at least one icon to download.', downloadBadges: 'Download badge ZIP', needBadge: 'Select at least one badge to download.',
  badgeText: 'Text', tone: 'Colour', shape: 'Shape', icon: 'Icon', noIcon: 'None', customise: 'Customise badges', needIconFirst: 'Select icons in section 5 to use them in badges.',
  sm: 'Small', md: 'Medium', lg: 'Large', rounded: 'Rounded', pill: 'Pill', square: 'Square',
  success: 'Success', warning: 'Warning', error: 'Error', info: 'Info', accent: 'Accent', muted: 'Muted',
  addDeps: 'Add dependencies', noDeps: 'Nothing added yet. The project works without extras.', chosenDeps: '{n} selected', searchDeps: 'Search by name, description or keyword', noMatch: 'No matching dependency.', done: 'Done',
  packages: 'Packages to install', runtime: 'dependencies', development: 'devDependencies', base: 'required', auto: 'added',
  ui: 'Interface', routing: 'Routing', state: 'State', data: 'Data', forms: 'Forms', testing: 'Testing', quality: 'Code quality', devops: 'Delivery',
  view: 'Preview panel', hide: 'Collapse', show: 'Expand', device: 'Size', desktop: 'Desktop', phone: 'Phone', previewTheme: 'Previewed theme', previewing: 'Previewing {name}', defaultIs: 'Default {name}', expand: 'Enlarge',
  files: 'Project files', copy: 'Copy', copied: 'Copied {name}', lines: '{n} lines', fixFirst: 'Fix the configuration to see the source code.', source: 'Contents of {path}',
  generate: 'Generate ZIP', generating: 'Generating…', summary: '{n} files, {size}', problems: '{n} to fix', done_zip: 'Created {file}', failed: 'The file could not be created. Please try again.',
  linkCopied: 'Configuration link copied', ignored: 'Ignored invalid values in the link: {ids}', badLink: 'The link cannot be read and may belong to another version. Using your latest configuration.', resetAsk: 'Reset the whole configuration?', wasReset: 'Configuration reset', close: 'Close', use: 'Use this template',
  previewFailed: 'The preview could not be shown.', fix: 'Fixes', keep: 'Keep {name}', drop: 'Remove {name}', swap: 'Switch to {name}',
  e_required: 'This field is required.', e_long: 'Use at most {max} characters.', e_slug: 'Use lowercase letters, numbers and hyphens only.', e_useSlug: 'Use {slug}', e_reserved: 'Windows does not allow this name.', e_semver: 'Use a version such as 1.0.0.', e_choice: 'This value is not valid.', e_duplicate: 'An entry is repeated.', e_unknownIds: 'Not in the catalog: {ids}.', e_noTheme: 'Select at least one theme.', e_defaultTheme: 'The default theme has to be one of the selected themes.', e_color: 'Use a colour such as #112233.', e_badgeOption: 'A badge option is not valid.', e_badgeIcon: 'The {id} badge uses an icon that is not selected.', e_nameIsPackage: '{name} is a package that the project installs. Choose another project name.', e_unknown: 'There is no dependency {id}.', e_unsupported: '{id} does not support this framework.', e_unsupportedInstead: '{id} cannot be used with this framework.', e_exclusive: 'Use only one of these: {ids}.', w_ciWithoutChecks: 'CI only runs the build. Add ESLint or Vitest for more checks.',
}
export const DICTIONARY = { vi, en }
export type Translate = (key: TextKey, params?: object) => string
export const translator = (lang: Lang): Translate => (key, params = {}) => {
  const text = DICTIONARY[lang][key]
  if (text === undefined) throw Error('Missing text: ' + key)
  return text.replace(/\{(\w+)\}/g, (_, name: string) => String((params as Record<string, unknown>)[name]))
}
