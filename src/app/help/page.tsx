import { Help } from '../../components/help'
import { Intro } from '../../components/section'
import { describe } from '../../lib/site'

export const metadata = describe('/help/', 'Trợ giúp')
export default function HelpPage() {
  return (
    <>
      <Intro title="Trợ giúp">Hướng dẫn, phím tắt và cách khắc phục sự cố.</Intro>
      <Help />
    </>
  )
}
