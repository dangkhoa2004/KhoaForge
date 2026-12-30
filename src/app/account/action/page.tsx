import { EmailAction } from '../../../components/account/action'
import { Entered } from '../../../components/entered'
import { Intro } from '../../../components/section'
import { describePrivate } from '../../../lib/site'

export const metadata = describePrivate('/account/action/', 'Liên kết từ email', 'Đang mở trang phù hợp.')
export default function EmailActionPage() {
  return (
    <>
      <div className="account">
        <Intro title="Liên kết từ email">Đang mở trang phù hợp.</Intro>
      </div>
      <EmailAction />
      <Entered />
    </>
  )
}
