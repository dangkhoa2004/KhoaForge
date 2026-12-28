import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { Settings } from '../../components/settings'
import icons from '../../data/icons.json'
import themes from '../../data/themes.json'
import { COMPONENTS, TEMPLATES } from '../../lib/catalog'
import { describe } from '../../lib/site'

export const metadata = describe('/settings/', 'Hồ sơ & cài đặt')
export default function SettingsPage() {
  const size = `${COMPONENTS.length} components, ${TEMPLATES.length} templates, ${themes.length} themes, ${icons.length} icons.`
  return (
    <>
      <Intro title="Hồ sơ & cài đặt">Mọi thay đổi có hiệu lực ngay và chỉ lưu trên trình duyệt này.</Intro>
      <Settings librarySize={size} />
      <Entered />
    </>
  )
}
