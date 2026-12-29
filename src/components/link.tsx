'use client'
import NextLink from 'next/link'
import { useRouter } from 'next/navigation'
import type { ComponentProps } from 'react'

type LinkProps = Omit<ComponentProps<typeof NextLink>, 'href'> & { href: string }
// Lists hold hundreds of links. Loading every target ahead of time would be wasteful, so a page
// loads when the pointer or the focus reaches its link.
export function Link({ href, ...props }: LinkProps) {
  const router = useRouter()
  const prefetch = () => router.prefetch(href)
  return <NextLink href={href} prefetch={false} onPointerEnter={prefetch} onFocus={prefetch} onPointerDown={prefetch} {...props} />
}
