import { Legal } from '../../components/legal'
import { describe } from '../../lib/site'

export const metadata = describe('/licenses/', 'Third-party assets')
export default function LicensesPage() {
  return <Legal file="THIRD_PARTY.md" />
}
