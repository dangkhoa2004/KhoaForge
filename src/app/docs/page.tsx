import { Docs } from '../../components/docs'
import { Intro } from '../../components/section'
import { describe } from '../../lib/site'

export const metadata = describe('/docs/', 'Docs')
export default function DocsPage() {
  return (
    <>
      <Intro title="Docs">Hướng dẫn sử dụng, phím tắt và cách khắc phục sự cố.</Intro>
      <Docs />
    </>
  )
}
