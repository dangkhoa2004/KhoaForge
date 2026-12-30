'use client'
import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { checkReset, finishReset, requestReset, useAccounts } from '../../lib/account/account'
import { explain } from '../../lib/account/errors'
import { Link } from '../link'
import { Bone } from '../skeleton'
import { AccountFrame, EmailField, Message, onSubmit, PasswordField, Problem, Submit, useAction } from './parts'

export function ForgotPassword() {
  const action = useAction()
  const [sent, setSent] = useState('')
  async function send(email: string) {
    if (await action.run('send', () => requestReset(email))) setSent(email)
  }
  return (
    <AccountFrame>
      {sent ? (
        <Message
          icon="check"
          title="Hãy kiểm tra hộp thư"
          text={<>Nếu <b className="text-ink">{sent}</b> có tài khoản, email đặt lại mật khẩu sẽ đến trong vài phút. Hãy xem cả mục Thư rác.</>}
        >
          <Link className="pill pill-main" href="/login/">
            Về trang đăng nhập
          </Link>
          <button type="button" className="pill pill-soft" onClick={() => setSent('')}>
            Dùng email khác
          </button>
        </Message>
      ) : (
        <div className="box">
          <form className="grid gap-4" id="forgot" onSubmit={onSubmit(({ email }) => void send(email.trim()))}>
            <EmailField />
            <Problem>{action.error}</Problem>
            <Submit busy={!!action.busy}>Gửi email đặt lại</Submit>
          </form>
        </div>
      )}
      <p className="account-other">
        Đã nhớ ra? <Link href="/login/">Đăng nhập</Link>
      </p>
    </AccountFrame>
  )
}

export function ResetPassword() {
  return (
    <AccountFrame>
      <Suspense fallback={<Waiting />}>
        <Reset />
      </Suspense>
    </AccountFrame>
  )
}
export const Waiting = () => <Bone className="h-60 w-full" />
function Reset() {
  const code = useSearchParams().get('oobCode') ?? ''
  const enabled = useAccounts()
  const action = useAction()
  const [email, setEmail] = useState('')
  const [invalid, setInvalid] = useState('')
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!code || !enabled) return
    let left = false
    checkReset(code).then(
      (address) => left || setEmail(address),
      (error) => left || setInvalid(explain(error)),
    )
    return () => void (left = true)
  }, [code, enabled])
  async function change({ password, again }: Record<string, string>) {
    if (password !== again) return action.setError('Hai mật khẩu không giống nhau.')
    if (await action.run('reset', () => finishReset(code, password))) setDone(true)
  }
  if (done)
    return (
      <Message icon="check" title="Đã đổi mật khẩu" text="Từ giờ hãy đăng nhập bằng mật khẩu mới.">
        <Link className="pill pill-main" href="/login/">
          Đăng nhập
        </Link>
      </Message>
    )
  if (!code || invalid)
    return (
      <Message icon="warning" title="Cần một liên kết mới" text={invalid || 'Hãy mở trang này từ liên kết trong email đặt lại mật khẩu.'}>
        <Link className="pill pill-main" href="/forgot-password/">
          Gửi email đặt lại
        </Link>
      </Message>
    )
  if (!email) return <Waiting />
  return (
    <div className="box">
      <form className="grid gap-4" id="reset" onSubmit={onSubmit((data) => void change(data))}>
        <p className="text-sm text-ink2">
          Mật khẩu mới cho <b className="text-ink">{email}</b>
        </p>
        {/* Password managers store the new password under this name. */}
        <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
        <PasswordField label="Mật khẩu mới" fresh />
        <PasswordField name="again" label="Nhập lại mật khẩu" fresh />
        <Problem>{action.error}</Problem>
        <Submit busy={!!action.busy}>Đổi mật khẩu</Submit>
      </form>
    </div>
  )
}
