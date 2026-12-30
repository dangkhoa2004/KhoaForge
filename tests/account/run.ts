// Runs inside the emulators of Firebase: npm run build && npm run test:account. Needs Java 21.
import './rules.ts'
import './pages.ts'
import { runAll } from '../browser/harness.ts'

await runAll(process.argv.slice(2))
