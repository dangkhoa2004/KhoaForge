import { Cards } from '../../components/cards'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { TEMPLATES, toCard } from '../../lib/catalog'
import { describe } from '../../lib/site'

export const metadata = describe('/templates/', 'Templates')
export default function TemplatesPage() {
  return (
    <>
      <Intro title="Templates">Giao diện hoàn chỉnh, sẵn sàng để tùy chỉnh.</Intro>
      <Cards items={TEMPLATES.map(toCard)} />
      <Entered />
    </>
  )
}
