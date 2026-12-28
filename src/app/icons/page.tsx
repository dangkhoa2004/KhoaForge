import { IconBrowser } from '../../components/icon-browser'
import { Intro } from '../../components/section'
import icons from '../../data/icons.json'
import { describe } from '../../lib/site'

export const metadata = describe('/icons/', 'Icons')
export default function IconsPage() {
  return (
    <>
      <Intro title="Icons">{icons.length} biểu tượng SVG. Rê chuột hoặc nhấn vào icon để xem hoạt ảnh, tùy chỉnh rồi sao chép.</Intro>
      <IconBrowser />
    </>
  )
}
