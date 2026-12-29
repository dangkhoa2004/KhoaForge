import { memo, useMemo, useState } from 'react'
import { TEMPLATES } from '../../generator/catalog/library'
import { foldersOf, nest, type Folder } from '../../generator/file-tree'
import { highlight } from '../../generator/highlight'
import type { Translate } from '../../generator/i18n'
import type { ProjectFile } from '../../generator/types'
import { copy } from '../../lib/feedback'
import { Icon } from '../icon'
import { useGenerator } from './context'

const symbolOf = (name: string) => (name.endsWith('.svg') ? 'fileimage' : /\.(md|txt)$|^\./.test(name) ? 'filetext' : 'filecode')
interface TreeProps {
  folder: Folder
  open: Set<string>
  selected: string
  onFolder: (path: string) => void
  onFile: (path: string) => void
}
function Tree({ folder, ...props }: TreeProps) {
  const { open, selected, onFolder, onFile } = props
  return (
    <ul>
      {[...folder.folders].map(([name, child]) => {
        const on = open.has(child.path)
        return (
          <li key={name}>
            <button type="button" data-g="folder" data-id={child.path} aria-expanded={on} onClick={() => onFolder(child.path)}>
              <Icon name="down" size={14} />
              <Icon name={on ? 'folderopen' : 'folder'} size={16} />
              <span>{name}</span>
            </button>
            {on && <Tree folder={child} {...props} />}
          </li>
        )
      })}
      {folder.files.map(({ path }) => {
        const name = path.split('/').at(-1)!
        return (
          <li key={path}>
            <button type="button" className="g-file" data-g="file" data-id={path} aria-current={path === selected ? 'true' : undefined} onClick={() => onFile(path)}>
              <Icon name={symbolOf(name)} size={16} />
              <span>{name}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
const Source = memo(function Source({ path, content, language, t }: Pick<ProjectFile, 'path' | 'content' | 'language'> & { t: Translate }) {
  const text = content.replace(/\n$/, '')
  const n = text.split('\n').length
  return (
    <>
      <div className="g-source-head">
        <code title={path}>{path}</code>
        <small>{t('lines', { n })}</small>
        <button type="button" className="chip" data-g="copy-file" onClick={() => copy(content, t('copied', { name: path }))}>
          <Icon name="copy" size={15} />
          {t('copy')}
        </button>
      </div>
      <div className="g-code" tabIndex={0} role="region" aria-label={t('source', { path })}>
        <pre className="g-lines" aria-hidden="true">
          {Array.from({ length: n }, (_, i) => i + 1).join('\n')}
        </pre>
        <pre>
          <code dangerouslySetInnerHTML={{ __html: highlight(text, language) }} />
        </pre>
      </div>
    </>
  )
})
export function SourceView({ files }: { files: ProjectFile[] | null }) {
  const { config, errors, t } = useGenerator()
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set(['src', 'src/templates']))
  const [path, setPath] = useState('')
  const root = useMemo(() => files && nest(files), [files])
  if (!files || !root)
    return (
      <>
        <div id="g-tree" className="g-tree" />
        <div id="g-file">
          <p className="g-none">{t(errors.length ? 'fixFirst' : 'generating')}</p>
        </div>
      </>
    )
  const template = new RegExp(`/${TEMPLATES[config.pages[0].templateId]?.component ?? 'HomeView'}\\.(tsx|jsx|vue|svelte|astro|razor|java|ts)$`)
  const file = files.find((f) => f.path === path) ?? files.find((f) => template.test(f.path)) ?? files.find((f) => /(^|\/)(index\.html|main\.dart)$/.test(f.path)) ?? files[0]
  if (file.path !== path) {
    setPath(file.path)
    // Shows where the file is.
    setOpen(new Set([...open, ...foldersOf(file.path)]))
  }
  function switchFolder(folder: string) {
    const next = new Set(open)
    if (!next.delete(folder)) next.add(folder)
    setOpen(next)
  }
  return (
    <>
      <div id="g-tree" className="g-tree" data-lenis-prevent>
        <h3>
          {t('files')} <small>{files.length}</small>
        </h3>
        <Tree folder={root} open={open as Set<string>} selected={file.path} onFolder={switchFolder} onFile={setPath} />
      </div>
      <div id="g-file">
        <Source path={file.path} content={file.content} language={file.language} t={t} key={file.path} />
      </div>
    </>
  )
}
