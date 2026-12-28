import { Legal } from '../../components/legal'
import { describe } from '../../lib/site'

export const metadata = describe('/privacy/', 'Privacy Policy')
export default function PrivacyPage() {
  return <Legal file="PRIVACY.md" />
}
