'use client'
import { useState } from 'react'
import { register, signIn } from '../../lib/account/account'
import { Link } from '../link'
import { agreedToAll, ASK_TO_AGREE, Consent, NOTHING_AGREED } from './consent'
import { AccountFrame, EmailField, onSubmit, PasswordField, Problem, Submit, useAction, useLeaveSignedIn } from './parts'
import { Providers } from './providers'

export function SignIn() {
  useLeaveSignedIn()
  const action = useAction()
  const [agreed, setAgreed] = useState(NOTHING_AGREED)
  return (
    <AccountFrame>
      <div className="box">
        <form className="grid gap-4" id="login" onSubmit={onSubmit(({ email, password }) => action.run('login', () => signIn(email.trim(), password)))}>
          <EmailField />
          <PasswordField />
          <Link className="text-sm justify-self-end" href="/forgot-password/">
            Quên mật khẩu?
          </Link>
          <Problem>{action.error}</Problem>
          <Submit busy={action.busy === 'login'}>Đăng nhập</Submit>
        </form>
        <Providers action={action} agreed={agreedToAll(agreed)}>
          {/* Google makes an account for someone who has none, so this page asks as well. */}
          <Consent value={agreed} onChange={setAgreed} />
        </Providers>
      </div>
      <p className="account-other">
        Chưa có tài khoản? <Link href="/register/">Đăng ký</Link>
      </p>
    </AccountFrame>
  )
}
export function Register() {
  useLeaveSignedIn()
  const action = useAction()
  const [agreed, setAgreed] = useState(NOTHING_AGREED)
  function create({ name, email, password, again }: Record<string, string>) {
    if (!name.trim()) return action.setError('Hãy nhập tên hiển thị.')
    if (password !== again) return action.setError('Hai mật khẩu không giống nhau.')
    if (!agreedToAll(agreed)) return action.setError(ASK_TO_AGREE)
    void action.run('register', () => register(name.trim(), email.trim(), password))
  }
  return (
    <AccountFrame>
      <div className="box">
        <form className="grid gap-4" id="register" onSubmit={onSubmit(create)}>
          <label className="field">
            Tên hiển thị
            <input name="name" required maxLength={60} autoComplete="name" />
          </label>
          <EmailField />
          <PasswordField fresh />
          <PasswordField name="again" label="Nhập lại mật khẩu" fresh />
          <Consent value={agreed} onChange={setAgreed} />
          <Problem>{action.error}</Problem>
          <Submit busy={action.busy === 'register'}>Tạo tài khoản</Submit>
        </form>
        <Providers action={action} agreed={agreedToAll(agreed)} />
      </div>
      <p className="account-other">
        Đã có tài khoản? <Link href="/login/">Đăng nhập</Link>
      </p>
    </AccountFrame>
  )
}
