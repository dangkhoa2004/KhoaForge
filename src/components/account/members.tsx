'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'
import { isGuest, useAccount, useGuest } from '../../lib/account/account'
import { CONFIG } from '../../lib/account/config'
import { rememberPage } from '../../lib/account/return'
import { useHydrated } from '../../lib/store'

// Leaves out what a visitor only gets after signing in.
export function Members({ children }: { children: ReactNode }) {
  return useGuest() ? null : children
}
// A page that needs an account. A guest signs in first and then comes back to it. This decides what
// the site offers. The data of an account is protected by firestore.rules.
export function MembersPage({ children }: { children: ReactNode }) {
  const router = useRouter()
  const guest = useGuest()
  const account = useAccount()
  const hydrated = useHydrated()
  const wasIn = useRef(false)
  useEffect(() => {
    if (account) wasIn.current = true
    // While React takes over, `guest` is still what the server assumed.
    if (!isGuest()) return
    // Someone who just signed out does not want to sign in again.
    if (wasIn.current) return router.replace('/')
    rememberPage()
    router.replace('/login/')
  }, [account, guest, router])
  if (hydrated) return guest ? null : children
  return (
    <>
      {/* The style sheet hides the page from a guest until React takes over. */}
      {CONFIG && <i className="members-only" hidden />}
      {children}
    </>
  )
}
