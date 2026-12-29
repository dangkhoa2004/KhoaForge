import { Suspense } from 'react'
import { OwnDetail } from '../../components/own-detail'
import { DetailSkeleton } from '../../components/skeleton'
import { describe } from '../../lib/site'

export const metadata = { ...describe('/local/', 'Mẫu của bạn'), robots: { index: false } }
export default function LocalPage() {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <OwnDetail />
    </Suspense>
  )
}
