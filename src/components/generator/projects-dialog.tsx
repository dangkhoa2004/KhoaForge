import { useCallback, useEffect, useState } from 'react'
import { FRAMEWORKS } from '../../generator/catalog/frameworks'
import { fromFile, toFile } from '../../generator/core/storage'
import { slugify } from '../../generator/core/validate'
import type { Config } from '../../generator/types'
import { saveFile } from '../../lib/backup'
import { ask, toast } from '../../lib/feedback'
import { pickFile } from '../../lib/pictures'
import { deleteProject, listProjects, newId, putProject, updateProject, type SavedProject } from '../../lib/projects'
import { Button, IconButton } from '../button'
import { Icon } from '../icon'
import { closeModal, Modal } from '../modal'
import { useGenerator } from './context'

// Pictures make a file large, but nobody has one of this size.
const LARGEST = 100_000_000
interface ProjectsDialogProps {
  // The saved project that is open now.
  open: string | null
  // Without a configuration, a new project starts.
  onOpen: (config: Config | null, project: string | null) => void
  // The open project was saved for the first time, or deleted.
  onProject: (project: string | null) => void
  onClose: () => void
}
export function ProjectsDialog({ open, onOpen, onProject, onClose }: ProjectsDialogProps) {
  const { config, t, lang } = useGenerator()
  const [list, setList] = useState<SavedProject[] | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const refresh = useCallback(async () => setList(await listProjects()), [])
  useEffect(() => {
    let shown = true
    listProjects().then(
      (projects) => shown && setList(projects),
      () => shown && setList([]),
    )
    return () => {
      shown = false
    }
  }, [])
  // Private windows of some browsers and full disks refuse to store anything.
  const attempt = async (work: () => Promise<unknown>) => {
    try {
      await work()
      await refresh()
    } catch (error) {
      console.error(error)
      toast(t('projectsFailed'))
    }
  }
  const current = list?.find((project) => project.id === open)
  const add = async (title: string, config: Config) => {
    const id = newId()
    await putProject({ id, title, saved: Date.now(), config })
    return id
  }
  const save = () =>
    attempt(async () => {
      onProject(await add(config.name || t('untitled'), config))
      toast(t('projectSaved'))
    })
  const read = () =>
    attempt(async () => {
      const file = await pickFile('.json,application/json')
      if (!file) return
      const found = file.size < LARGEST ? fromFile(await file.text()) : null
      if (!found) return toast(t('badProject'))
      await add(found.title, found.config)
      toast(t('projectRead', found))
    })
  // The open project may have changes that are not in the list yet.
  const latest = (project: SavedProject) => (project.id === open ? config : project.config)
  async function remove(project: SavedProject) {
    if (!(await ask(t('deleteProjectAsk', project), { detail: t('deleteProjectDetail'), yes: t('deleteProject'), no: t('cancel'), danger: true }))) return
    await attempt(async () => {
      if (project.id === open) onProject(null)
      await deleteProject(project.id)
    })
  }
  function rename(project: SavedProject, title: string) {
    setRenaming(null)
    if (title.trim() && title.trim() !== project.title) void attempt(() => updateProject(project.id, { title: title.trim() }))
  }
  const time = new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <Modal label={t('projects')} className="g-projects-modal" onClose={onClose}>
      <div className="g-dialog g-projects" lang={lang}>
        <div className="toolbar">
          <h2>{t('projects')}</h2>
          <button type="button" className="ib" data-do="close" aria-label={t('close')} onClick={closeModal}>
            <Icon name="close" />
          </button>
        </div>
        <p className="g-lead">{current ? t('projectOpen', current) : t('projectsLead')}</p>
        <div className="g-get">
          <Button icon="save" className="pill pill-main" data-g="project-save" onClick={save}>
            {t(current ? 'saveCopy' : 'saveProject')}
          </Button>
          <Button icon="plus" data-g="project-new" onClick={() => onOpen(null, null)}>
            {t('newProject')}
          </Button>
          <Button className="pill pill-quiet" icon="upload" data-g="project-import" onClick={read}>
            {t('importProject')}
          </Button>
        </div>
        {list && !list.length && <p className="g-none g-empty">{t('noProjects')}</p>}
        <ul className="g-project-list" data-lenis-prevent>
          {list?.map((project) => {
            const { id, title, saved, config } = project
            return (
              <li key={id} data-project={id} data-on={id === open ? '' : undefined}>
                <div>
                  {renaming === id ? (
                    <input
                      className="control"
                      name="project.title"
                      aria-label={t('projectTitle')}
                      defaultValue={title}
                      maxLength={80}
                      autoComplete="off"
                      ref={(input) => input?.select()}
                      onBlur={(e) => rename(project, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') rename(project, e.currentTarget.value)
                        // Escape would close the dialog as well.
                        if (e.key === 'Escape') {
                          e.preventDefault()
                          setRenaming(null)
                        }
                      }}
                    />
                  ) : (
                    <b>{title}</b>
                  )}
                  <small>
                    {FRAMEWORKS[config.framework].name} · {t('pageCount', { n: config.pages.length })} · {time.format(saved)}
                  </small>
                </div>
                {id === open ? (
                  <small className="g-default">{t('isOpen')}</small>
                ) : (
                  <button type="button" className="chip" data-g="project-open" onClick={() => onOpen(config, id)}>
                    {t('openProject')}
                  </button>
                )}
                <IconButton icon="edit" size={18} data-g="project-rename" label={`${t('rename')}: ${title}`} onClick={() => setRenaming(id)} />
                <IconButton icon="copy" size={18} data-g="project-copy" label={`${t('duplicate')}: ${title}`} onClick={() => attempt(() => add(t('copyOf', project), latest(project)))} />
                <IconButton
                  icon="download"
                  size={18}
                  data-g="project-export"
                  label={`${t('exportProject')}: ${title}`}
                  onClick={() => saveFile(new Blob([toFile(title, latest(project))], { type: 'application/json' }), `${slugify(title) || 'project'}.khoaforge.json`)}
                />
                <IconButton icon="trash" size={18} data-g="project-delete" label={`${t('deleteProject')}: ${title}`} onClick={() => remove(project)} />
              </li>
            )
          })}
        </ul>
      </div>
    </Modal>
  )
}
