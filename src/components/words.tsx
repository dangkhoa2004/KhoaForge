import { Fragment } from 'react'

// Text whose words can move one by one, see lib/motion/entry.ts.
export function Words({ children }: { children: string }) {
  return children.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="tw">{word}</span>
    </Fragment>
  ))
}
