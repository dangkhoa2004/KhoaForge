import { Assistant } from '../../components/assistant'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { describe } from '../../lib/site'

export const metadata = describe('/ai/', 'KhoaForge AI')
export default function AssistantPage() {
  return (
    <>
      <Intro title="KhoaForge AI">Demo local · Ghép từ khóa với mẫu có sẵn, không kết nối dịch vụ AI.</Intro>
      <Assistant />
      <Entered />
    </>
  )
}
