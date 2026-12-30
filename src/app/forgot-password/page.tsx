import { ForgotPassword } from '../../components/account/password'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { describePrivate } from '../../lib/site'

export const metadata = describePrivate('/forgot-password/', 'Quên mật khẩu', 'Nhập email của bạn để nhận liên kết đặt lại mật khẩu.')
export default function ForgotPasswordPage() {
  return (
    <>
      <div className="account">
        <Intro title="Quên mật khẩu">Nhập email của bạn để nhận liên kết đặt lại mật khẩu.</Intro>
      </div>
      <ForgotPassword />
      <Entered />
    </>
  )
}
