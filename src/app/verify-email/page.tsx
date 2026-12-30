import { VerifyEmail } from '../../components/account/verify'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { describePrivate } from '../../lib/site'

export const metadata = describePrivate('/verify-email/', 'Xác minh email', 'Xác nhận địa chỉ email này là của bạn.')
export default function VerifyEmailPage() {
  return (
    <>
      <div className="account">
        <Intro title="Xác minh email">Xác nhận địa chỉ email này là của bạn.</Intro>
      </div>
      <VerifyEmail />
      <Entered />
    </>
  )
}
