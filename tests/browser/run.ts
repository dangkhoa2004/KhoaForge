// Drives the built site in a browser: npm run build && npm run test:browser [-- word]
// Uses Playwright's Chromium (npx playwright install chromium), or CHANNEL=chrome.
import './generator.ts'
import './site.ts'
import { runAll } from './harness.ts'

await runAll(process.argv.slice(2))
