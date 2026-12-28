import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { ThemeCards, ThemeShortcuts } from '../../components/theme-cards'
import themes from '../../data/themes.json'
import { describe } from '../../lib/site'

export const metadata = describe('/themes/', 'Themes')
export default function ThemesPage() {
  return (
    <>
      <Intro title="Themes">Áp dụng bảng màu trên thiết bị này.</Intro>
      <ThemeShortcuts />
      <ThemeCards themes={themes} heading="h2" />
      <Entered />
    </>
  )
}
