import { Entered } from './entered'
import { Link } from './link'
import { Intro } from './section'

export function NotFound() {
  return (
    <>
      <Intro title="404 · Không tìm thấy">Trang hoặc mẫu này không tồn tại.</Intro>
      <Link className="pill pill-main" href="/">
        Về trang chủ
      </Link>
      <Entered />
    </>
  )
}
