interface InstallPrompt extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<unknown>
}
let offer: InstallPrompt | null = null
export function listenForInstall() {
  const listen = (e: Event) => (offer = e as InstallPrompt)
  addEventListener('beforeinstallprompt', listen)
  return () => removeEventListener('beforeinstallprompt', listen)
}
// Resolves to false when the browser has not offered to install the site.
export async function install() {
  if (!offer) return false
  await offer.prompt()
  await offer.userChoice
  offer = null
  return true
}
