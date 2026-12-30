import { Register } from '../../components/account/sign-in'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { describePrivate } from '../../lib/site'

export const metadata = describePrivate('/register/', 'Đăng ký', 'Tạo tài khoản miễn phí để giữ mục đã lưu, lượt thích và cài đặt.')
export default function RegisterPage() {
  return (
    <>
      <div className="account">
        <Intro title="Đăng ký">Tạo tài khoản miễn phí để giữ mục đã lưu, lượt thích và cài đặt.</Intro>
      </div>
      <Register />
      <Entered />
    </>
  )
}
