import { SignIn } from '../../components/account/sign-in'
import { Entered } from '../../components/entered'
import { Intro } from '../../components/section'
import { describePrivate } from '../../lib/site'

export const metadata = describePrivate('/login/', 'Đăng nhập', 'Dùng cùng mục đã lưu và cài đặt trên mọi thiết bị.')
export default function LoginPage() {
  return (
    <>
      <div className="account">
        <Intro title="Đăng nhập">Dùng cùng mục đã lưu và cài đặt trên mọi thiết bị.</Intro>
      </div>
      <SignIn />
      <Entered />
    </>
  )
}
