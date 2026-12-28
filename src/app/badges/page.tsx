import { BadgeBrowser } from '../../components/badge-browser'
import { Intro } from '../../components/section'
import { describe } from '../../lib/site'

export const metadata = describe('/badges/', 'Badges')
export default function BadgesPage() {
  return (
    <>
      <Intro title="Badges">Chọn badge cho README của bạn. Nhấn vào thẻ để sao chép Markdown.</Intro>
      <BadgeBrowser />
    </>
  )
}
