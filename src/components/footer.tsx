import { Link } from './link'
import { Logo } from './logo'

const GROUPS = [
  ['Explore', [['/components/', 'Components'], ['/templates/', 'Templates'], ['/themes/', 'Themes'], ['/icons/', 'Icons'], ['/badges/', 'Badges']]],
  ['Tools', [['/generator/', 'Generator'], ['/inspector/', 'Design Inspector'], ['/ai/', 'KhoaForge AI']]],
  ['Help', [['/', 'Trang chủ'], ['/bookmarks/', 'Đã lưu'], ['/settings/', 'Hồ sơ & cài đặt'], ['/help/', 'Trợ giúp']]],
] as const

export function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="wrap grid grid-cols-3 gap-x-4 gap-y-8 lg:grid-cols-[2fr_1fr_1fr_1fr] py-8 lg:py-12">
        <div className="col-span-3 lg:col-span-1">
          <Logo />
          <p className="mt-3">Design. Build. Create.</p>
          <p>Thư viện UI của Đăng Khoa.</p>
        </div>
        {GROUPS.map(([title, links]) => (
          <nav aria-label={title} key={title}>
            <b>{title}</b>
            {links.map(([href, name]) => (
              <Link href={href} key={href}>
                {name}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      <address className="wrap border-t border-line py-5 not-italic">
        <p>
          <b>Đơn vị chủ quản và người chịu trách nhiệm:</b> Cao Đăng Khoa (Chủ sở hữu website).
        </p>
        <p>
          <b>Địa chỉ:</b> Hải An, Hải Phòng
        </p>
      </address>
      <div className="wrap border-t border-line py-5 flex flex-wrap gap-4 items-center">
        <span>© {new Date().getFullYear()} KhoaForge</span>
        <Link href="/privacy/">Privacy Policy</Link>
        <Link href="/terms/">Terms of Use</Link>
        <Link href="/licenses/">Giấy phép tài nguyên</Link>
      </div>
    </footer>
  )
}
