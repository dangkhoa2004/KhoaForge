let current = ''
let previous = ''
export function rememberPath(path: string) {
  if (path === current) return
  previous = current
  current = path
}
// Whether "Back" on a design returns to the list that the visitor came from.
export const cameFromList = () => /^\/(components|bookmarks|templates)(\/|$)/.test(previous)
