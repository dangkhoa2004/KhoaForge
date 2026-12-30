import { MembersPage } from '../../components/account/members'
import { Explorer } from '../../components/explorer'
import { Intro } from '../../components/section'
import { ALL, toCard } from '../../lib/catalog'
import { describe } from '../../lib/site'

export const metadata = describe('/bookmarks/', 'Đã lưu')
export default function BookmarksPage() {
  return (
    <MembersPage>
      <Intro title="Đã lưu">Bộ sưu tập của bạn.</Intro>
      <Explorer cards={ALL.map(toCard)} bookmarks />
    </MembersPage>
  )
}
