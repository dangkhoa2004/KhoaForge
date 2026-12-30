import { MembersPage } from '../../components/account/members'
import { Entered } from '../../components/entered'
import { Profile } from '../../components/profile'
import { Intro } from '../../components/section'
import icons from '../../data/icons.json'
import themes from '../../data/themes.json'
import { COMPONENTS, TEMPLATES } from '../../lib/catalog'
import { describePrivate } from '../../lib/site'

export const metadata = describePrivate('/profile/', 'Hồ sơ & cài đặt', 'Hồ sơ, tài khoản, giao diện và dữ liệu của bạn.')
export default function ProfilePage() {
  const size = `${COMPONENTS.length} components, ${TEMPLATES.length} templates, ${themes.length} themes, ${icons.length} icons.`
  return (
    <MembersPage>
      <Intro title="Hồ sơ & cài đặt">Mọi thay đổi có hiệu lực ngay.</Intro>
      <Profile librarySize={size} />
      <Entered />
    </MembersPage>
  )
}
