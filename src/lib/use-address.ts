import { usePathname, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { BASE, withoutSlash } from './routes.ts'

// The filters of a list, kept in the address so that a link can open it filtered. The router
// reports changes late, which would lose letters while typing, so the page reads its own copy.
export function useAddress() {
  const search = useSearchParams().toString()
  const arrived = join(usePathname(), search)
  const [address, setAddress] = useState(arrived)
  const [seen, setSeen] = useState(arrived)
  // Addresses that this page wrote and that the router has not reported yet.
  const [written, setWritten] = useState<string[]>([])
  if (seen !== arrived) {
    setSeen(arrived)
    const own = written.indexOf(arrived)
    setWritten(own < 0 ? [] : written.slice(own + 1))
    if (own < 0) setAddress(arrived)
  }
  const [path, query] = address.split('?')
  function write(params: Record<string, string>, to = path) {
    const next = join(to, new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString())
    if (next === address) return
    setAddress(next)
    setWritten([...written, next])
    history.replaceState(null, '', BASE + next)
  }
  return { path: withoutSlash(path), params: new URLSearchParams(query), write }
}
const join = (path: string, query: string) => withoutSlash(path).replace(/(.)$/, (end) => (end === '/' ? end : end + '/')) + (query && '?' + query)
