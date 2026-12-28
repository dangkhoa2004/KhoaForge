// Shows a failure on the summary page of a GitHub run, which people can read without the log.
export function annotate(title: string, message: string) {
  if (!process.env.GITHUB_ACTIONS) return
  const escape = (text: string) => text.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
  console.log(`::error title=${escape(title).replaceAll(':', '%3A').replaceAll(',', '%2C')}::${escape(message)}`)
}
