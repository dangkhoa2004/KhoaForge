import { ResetPassword } from '../../components/account/password'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { describePrivate } from '../../lib/site'

export const metadata = describePrivate('/reset-password/', 'Đặt lại mật khẩu', 'Chọn mật khẩu mới cho tài khoản.')
export default function ResetPasswordPage() {
  return (
    <>
      <div className="account">
        <Intro title="Đặt lại mật khẩu">Chọn mật khẩu mới cho tài khoản.</Intro>
      </div>
      <ResetPassword />
      <Entered />
    </>
  )
}
