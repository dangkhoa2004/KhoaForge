import { Intro } from '../../components/section'
import { ThemeShortcuts } from '../../components/theme-cards'
import { ThemeList } from '../../components/theme-list'
import themes from '../../data/themes.json'
import { describe } from '../../lib/site'

export const metadata = describe('/themes/', 'Themes')
export default function ThemesPage() {
  return (
    <>
      <Intro title="Themes">Áp dụng bảng màu trên thiết bị này.</Intro>
      <ThemeShortcuts />
      <ThemeList themes={themes} />
    </>
  )
}
