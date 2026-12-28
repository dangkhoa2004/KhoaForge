import { Legal } from '../../components/legal'
import { describe } from '../../lib/site'

export const metadata = describe('/terms/', 'Terms of Use')
export default function TermsPage() {
  return <Legal file="TERMS.md" />
}
