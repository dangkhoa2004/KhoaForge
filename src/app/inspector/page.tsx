import { Entered } from '../../components/entered'
import { Inspector } from '../../components/inspector'
import { Intro } from '../../components/section'
import { COMPONENTS } from '../../lib/catalog'
import { describe } from '../../lib/site'

export const metadata = describe('/inspector/', 'Design Inspector')
export default function InspectorPage() {
  return (
    <>
      <Intro title="Design Inspector">Chọn component để chỉnh phần tử gốc. Chỉ những thuộc tính đã sửa mới thay thế kiểu ban đầu.</Intro>
      <Inspector components={COMPONENTS.map(({ id, name }) => ({ id, name }))} />
      <Entered />
    </>
  )
}
