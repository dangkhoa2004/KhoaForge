import { Intro } from '../../components/section'
import { TemplateList } from '../../components/template-list'
import { TEMPLATES, toCard } from '../../lib/catalog'
import { describe } from '../../lib/site'

export const metadata = describe('/templates/', 'Templates')
export default function TemplatesPage() {
  return (
    <>
      <Intro title="Templates">Giao diện hoàn chỉnh, sẵn sàng để tùy chỉnh.</Intro>
      <TemplateList cards={TEMPLATES.map(toCard)} />
    </>
  )
}
