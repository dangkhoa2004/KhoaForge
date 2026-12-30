'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { Link } from '../link'
import { AccountFrame, Message } from './parts'
import { Waiting } from './password'

// Firebase knows a single address for the links in all of its emails. This one passes them on.
const TARGETS: Record<string, string> = { resetPassword: '/reset-password/', verifyEmail: '/verify-email/' }

export function EmailAction() {
  return (
    <AccountFrame>
      <Suspense fallback={<Waiting />}>
        <Forward />
      </Suspense>
    </AccountFrame>
  )
}
function Forward() {
  const router = useRouter()
  const params = useSearchParams()
  const code = params.get('oobCode')
  const target = code && TARGETS[params.get('mode') ?? '']
  useEffect(() => {
    if (target) router.replace(`${target}?oobCode=${encodeURIComponent(code)}`)
  }, [router, target, code])
  if (target) return <Waiting />
  return (
    <Message icon="warning" title="Liên kết không đầy đủ" text="Hãy mở lại liên kết trong email, hoặc sao chép toàn bộ địa chỉ của nó.">
      <Link className="pill pill-main" href="/login/">
        Đăng nhập
      </Link>
    </Message>
  )
}
