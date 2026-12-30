'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { refreshAccount, resendVerification, useAccount, useAccounts, verifyEmail } from '../../lib/account/account'
import { pageAfterSignIn } from '../../lib/account/return'
import { explain } from '../../lib/account/errors'
import { toast } from '../../lib/feedback'
import { Link } from '../link'
import { AccountFrame, Message, Problem, useAction } from './parts'
import { Waiting } from './password'

export function VerifyEmail() {
  return (
    <AccountFrame>
      <Suspense fallback={<Waiting />}>
        <Verify />
      </Suspense>
    </AccountFrame>
  )
}
function Verify() {
  const code = useSearchParams().get('oobCode')
  return code ? <Confirm code={code} /> : <Pending />
}
function Confirm({ code }: { code: string }) {
  const enabled = useAccounts()
  const account = useAccount()
  const [result, setResult] = useState<{ error: string } | null>(null)
  useEffect(() => {
    if (!enabled) return
    let left = false
    verifyEmail(code).then(
      () => left || setResult({ error: '' }),
      (error) => left || setResult({ error: explain(error) }),
    )
    return () => void (left = true)
  }, [code, enabled])
  if (!result) return <Waiting />
  // A link that was opened twice has done its work.
  if (result.error && !account?.verified)
    return (
      <Message icon="warning" title="Chưa xác minh được" text={result.error}>
        <Link className="pill pill-main" href="/verify-email/">
          Gửi lại email
        </Link>
      </Message>
    )
  return (
    <Message icon="check" title="Đã xác minh email" text="Cảm ơn bạn. Tài khoản đã sẵn sàng.">
      <Link className="pill pill-main" href={account ? pageAfterSignIn() : '/login/'}>
        {account ? 'Tiếp tục' : 'Đăng nhập'}
      </Link>
    </Message>
  )
}
function Pending() {
  const router = useRouter()
  const account = useAccount()
  const action = useAction()
  async function check() {
    await action.run('check', async () => {
      if (await refreshAccount()) toast('Đã xác minh email')
      else action.setError('Email chưa được xác minh. Hãy mở liên kết trong email rồi thử lại.')
    })
  }
  if (account === undefined) return <Waiting />
  if (!account)
    return (
      <Message icon="user" title="Bạn chưa đăng nhập" text="Hãy đăng nhập để nhận lại email xác minh.">
        <Link className="pill pill-main" href="/login/">
          Đăng nhập
        </Link>
      </Message>
    )
  if (account.verified)
    return (
      <Message icon="check" title="Email đã được xác minh" text={account.email}>
        <Link className="pill pill-main" href={pageAfterSignIn()}>
          Tiếp tục
        </Link>
      </Message>
    )
  return (
    <>
      <Message icon="bell" title="Hãy kiểm tra hộp thư" text={<>Mở liên kết trong email gửi tới <b className="text-ink">{account.email}</b>. Nếu chưa thấy, hãy xem mục Thư rác.</>}>
        <button type="button" className="pill pill-main" data-do="check-verified" disabled={!!action.busy} onClick={check}>
          Tôi đã xác minh
        </button>
        <button
          type="button"
          className="pill pill-soft"
          data-do="resend"
          disabled={!!action.busy}
          onClick={async () => (await action.run('resend', resendVerification)) && toast('Đã gửi lại email')}
        >
          Gửi lại email
        </button>
      </Message>
      <Problem>{action.error}</Problem>
      <p className="account-other">
        <button type="button" className="link" onClick={() => router.push(pageAfterSignIn())}>
          Để sau, tiếp tục
        </button>
      </p>
    </>
  )
}
