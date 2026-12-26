import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, FileText, Minus, Plus, Sparkles, Trash2, WandSparkles } from 'lucide-react'
import Dialog from '../ui/Dialog'
import { useGrowth } from '../../context/GrowthContext'
import { useAuth } from '../../context/AuthContext'
import { growthApi } from '../../api/growthApi'
import { parseRoadmap } from '../../api/roadmapApi'
import { useToast } from '../ui/Toast'
import './roadmapImporter.css'

const example = 'Day 1 — Go fundamentals\nVariables, functions, structs, slices, maps, pointers, error handling.\n\nDay 2 — REST APIs\nHTTP server, routing, GET, POST, PUT, DELETE, JSON, status codes.'

const CACHE_TTL = 30 * 60 * 1000
const CACHE_PREFIX = 'journal:roadmap:v1:'
const nextKey = () => crypto.randomUUID()

function readDraft(key) {
  if (!key) return null
  try {
    const draft = JSON.parse(localStorage.getItem(key))
    if (draft && draft.expiresAt > Date.now() && Array.isArray(draft.groups) && draft.groups.length) return draft
    localStorage.removeItem(key)
  } catch { /* Storage may be unavailable. */ }
  return null
}

function saveDraft(key, draft) {
  if (!key) return
  try {
    if (draft.expiresAt > Date.now()) localStorage.setItem(key, JSON.stringify(draft))
    else localStorage.removeItem(key)
  } catch { /* Draft remains usable in memory. */ }
}

function clearDraft(key) {
  if (!key) return
  try { localStorage.removeItem(key) } catch { /* Storage may be unavailable. */ }
}

// A previously generated API response can be pasted directly, without consuming AI tokens.
function readGeneratedJson(text) {
  try {
    const { task_groups: groups } = JSON.parse(text)
    if (!Array.isArray(groups) || !groups.length || !groups.every(group =>
      typeof group.title === 'string' && group.title.trim() &&
      Array.isArray(group.tasks) && group.tasks.length &&
      group.tasks.every(task => typeof task.title === 'string' && task.title.trim())
    )) return null
    return groups.map(group => ({
      title: group.title,
      description: typeof group.description === 'string' ? group.description : '',
      tasks: group.tasks.map(task => ({ title: task.title })),
    }))
  } catch { return null }
}
const normalize = (groups) => groups.map(group => ({
  ...group,
  key: nextKey(),
  enabled: true,
  tasks: group.tasks.map(task => ({ ...task, key: nextKey(), enabled: true })),
}))
const chosenGroups = groups => groups.filter(group => group.enabled).map(group => ({
  ...group,
  tasks: group.tasks.filter(task => task.enabled && task.title.trim()),
})).filter(group => group.title.trim() && group.tasks.length)

function getErrorMessage(error) {
  if (error?.name === 'AbortError') return 'The AI request was cancelled. Your text is still here.'
  if (error?.response?.data) {
    const detail = error.response.data
    if (error.response.status >= 500) return 'The server could not complete the request. Please try again after checking your goal.'
    if (typeof detail === 'string' && detail.length <= 300 && !/<html|<!doctype|Traceback/i.test(detail)) return detail
    if (typeof detail.detail === 'string') return detail.detail
  }
  return error?.message || 'Something went wrong. Please try again.'
}

export default function RoadmapImporter({ goal, existingGroups, close }) {
  const { refresh, status } = useGrowth()
  const toast = useToast()
  const { user } = useAuth()
  const cacheKey = user?.id ? `${CACHE_PREFIX}${user.id}:${goal.id}` : null
  const [initialDraft] = useState(() => readDraft(cacheKey))
  const [text, setText] = useState(initialDraft?.text || '')
  const [draftText, setDraftText] = useState(initialDraft?.text || '')
  const [expiresAt, setExpiresAt] = useState(initialDraft?.expiresAt || 0)
  const [groups, setGroups] = useState(initialDraft?.groups || [])
  const [interrupted, setInterrupted] = useState(Boolean(initialDraft?.interrupted || ['importing', 'failed'].includes(initialDraft?.stage)))
  const [reviewed, setReviewed] = useState(false)
  const [stage, setStage] = useState(() => initialDraft
    ? (['importing', 'failed'].includes(initialDraft.stage) ? 'failed' : 'preview')
    : 'paste')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(initialDraft?.stage === 'importing' ? 'The previous import was interrupted.' : initialDraft?.error || '')
  const [progress, setProgress] = useState(initialDraft?.progress || { done: 0, total: 0 })
  const [failed, setFailed] = useState(initialDraft?.failed || null)
  const [consent, setConsent] = useState(false)
  const [expanded, setExpanded] = useState(() => Object.fromEntries(groups.map(group => [group.key, true])))
  const lock = useRef(false)
  const abortRef = useRef(null)
  const selection = useMemo(() => chosenGroups(groups), [groups])
  const taskCount = selection.reduce((sum, group) => sum + group.tasks.length, 0)
  const canImport = selection.length > 0 && status.taskGroups === 'ready' && status.tasks === 'ready' && (!interrupted || reviewed)
  const localGroups = useMemo(() => readGeneratedJson(text), [text])
  const canReuse = groups.length > 0 && expiresAt > Date.now() && draftText === text
  const completed = useRef(false)

  useEffect(() => {
    if (completed.current || !expiresAt) return
    saveDraft(cacheKey, { text: draftText, groups, expiresAt, stage, progress, failed, error, interrupted })
  }, [cacheKey, draftText, groups, expiresAt, stage, progress, failed, error, interrupted])

  useEffect(() => {
    if (!cacheKey || !expiresAt) return
    const timer = setTimeout(() => clearDraft(cacheKey), Math.max(0, expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [cacheKey, expiresAt])

  function updateGroup(key, changes) {
    setGroups(current => current.map(group => group.key === key ? { ...group, ...changes } : group))
  }
  function updateTask(groupKey, taskKey, changes) {
    setGroups(current => current.map(group => group.key === groupKey
      ? { ...group, tasks: group.tasks.map(task => task.key === taskKey ? { ...task, ...changes } : task) }
      : group))
  }
  function removeTask(groupKey, taskKey) {
    setGroups(current => current.map(group => group.key === groupKey
      ? { ...group, tasks: group.tasks.filter(task => task.key !== taskKey) } : group))
  }
  function removeGroup(groupKey) {
    setGroups(current => current.filter(group => group.key !== groupKey))
  }
  async function analyze(event) {
    event.preventDefault()
    if (lock.current || !text.trim() || (!consent && !localGroups && !canReuse)) return
    if (canReuse) { setError(''); setStage('preview'); return }
    lock.current = true
    setBusy(true)
    setError('')
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const roadmap = localGroups ? { task_groups: localGroups } : await parseRoadmap(text, { signal: controller.signal })
      if (!Array.isArray(roadmap.task_groups) || !roadmap.task_groups.length)
        throw new Error('The AI could not find any tasks in this text. Try adding more detail.')
      const draft = normalize(roadmap.task_groups)
      const expiry = Date.now() + CACHE_TTL
      saveDraft(cacheKey, { text, groups: draft, expiresAt: expiry, stage: 'preview', interrupted })
      setDraftText(text)
      setExpiresAt(expiry)
      setGroups(draft)
      setExpanded(Object.fromEntries(draft.map(group => [group.key, true])))
      setStage('preview')
    } catch (err) {
      if (err.name !== 'AbortError') setError(getErrorMessage(err))
    } finally {
      abortRef.current = null
      lock.current = false
      setBusy(false)
    }
  }
  async function importSelected() {
    if (lock.current || !canImport || stage !== 'preview') return
    const selected = chosenGroups(groups)
    lock.current = true
    setBusy(true)
    setError('')
    setFailed(null)
    setStage('importing')
    const total = selected.length + selected.reduce((n, group) => n + group.tasks.length, 0)
    setProgress({ done: 0, total })
    setReviewed(false)
    // Mark the cache before the first POST. Reloading mid-import must not retry blindly.
    saveDraft(cacheKey, { text: draftText, groups, expiresAt, stage: 'importing', progress: { done: 0, total }, interrupted: true })
    let done = 0
    let active = null
    const existingMax = existingGroups.reduce((max, group) => Math.max(max, Number(group.position) || 0), -1)
    try {
      // Calls must be sequential: each task requires the created task group's ID.
      for (const [index, group] of selected.entries()) {
        const createdGroup = await growthApi.taskGroups.create({
          goal: goal.id,
          title: group.title.trim(),
          description: group.description.trim() || group.title.trim(),
          position: existingMax + index + 1,
        })
        if (!createdGroup?.id) throw new Error('The task group API did not return its ID.')
        active = { group: group.title, groupId: createdGroup.id, task: null }
        done += 1
        setProgress({ done, total })
        for (const task of group.tasks) {
          active.task = task.title
          await growthApi.tasks.create({
            goal: goal.id,
            task_group: createdGroup.id,
            title: task.title.trim(),
            deadline: null,
            original_deadline: null,
            completion_date: null,
            estimated_time: null,
          })
          done += 1
          setProgress({ done, total })
        }
        active = null
      }
      completed.current = true
      clearDraft(cacheKey)
      toast(`Imported ${selected.length} task groups and ${taskCount} tasks.`)
      await Promise.allSettled([refresh('taskGroups'), refresh('tasks')])
      close()
    } catch (err) {
      setFailed({ active, done })
      setInterrupted(true)
      setError(getErrorMessage(err))
      setStage('failed')
      await Promise.allSettled([refresh('taskGroups'), refresh('tasks')])
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function handleClose() {
    if (busy) return
    abortRef.current?.abort()
    close()
  }
  return <Dialog title="Import roadmap with AI" busy={busy} onClose={handleClose}>
    <div className="roadmap-importer">
      <p className="roadmap-intro">Turn a learning roadmap, paragraph or plan into organized tasks for <strong>{goal.title}</strong>.</p>
      {stage === 'paste' && <form onSubmit={analyze}>
        <label htmlFor="roadmap-source">Paste your roadmap or generated JSON</label>
        <textarea id="roadmap-source" value={text} onChange={e => setText(e.target.value)}
          maxLength={20000} minLength={1} required rows={10}
          placeholder={example} disabled={busy}/>
        <div className="roadmap-note"><FileText size={16}/><span>Supports paragraphs, lists, Markdown and generated roadmap JSON. Valid JSON opens directly without an AI request.</span></div>
        {!localGroups && !canReuse && <label className="roadmap-consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} disabled={busy}/>
          <span>Send this text to the external AI service (OpenRouter and its model provider) to organize it. Their data policies apply.</span>
        </label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="roadmap-footer">
          <button className="button button-secondary" type="button" onClick={handleClose} disabled={busy}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={!text.trim() || (!consent && !localGroups && !canReuse) || busy}><WandSparkles size={16}/>{busy ? 'Analyzing…' : localGroups || canReuse ? 'Review roadmap' : 'Analyze roadmap'}</button>
        </footer>
      </form>}
      {stage === 'preview' && <>
        <div className="roadmap-summary"><Sparkles size={20}/><div><strong>Ready to review</strong><p>{selection.length} groups · {taskCount} tasks selected</p></div></div>
        <p className="roadmap-hint">Edit titles, add or remove tasks, and uncheck anything you do not want imported. Your generated draft is cached in this browser for 30 minutes.</p>
        <div className="roadmap-list">
          {groups.map((group, groupIndex) => <section className="roadmap-group" key={group.key}>
            <div className="roadmap-group-head">
              <input type="checkbox" aria-label={`Include ${group.title}`} checked={group.enabled}
                onChange={e => updateGroup(group.key, { enabled: e.target.checked })}/>
              <button type="button" className="roadmap-expand" aria-label={`Toggle ${group.title}`}
                onClick={() => setExpanded(current => ({ ...current, [group.key]: !current[group.key] }))}>
                {expanded[group.key] ? <ChevronUp size={17}/> : <ChevronDown size={17}/>}
              </button>
              <span className="roadmap-group-index">{String(groupIndex + 1).padStart(2, '0')}</span>
              <input type="text" aria-label="Task group title" value={group.title} maxLength={255}
                onChange={e => updateGroup(group.key, { title: e.target.value })}/>
              <button type="button" className="roadmap-icon" aria-label={`Remove ${group.title}`}
                onClick={() => removeGroup(group.key)}><Trash2 size={16}/></button>
            </div>
            {expanded[group.key] && <div className="roadmap-group-body">
              <label>Description<textarea rows={2} value={group.description} maxLength={2000}
                onChange={e => updateGroup(group.key, { description: e.target.value })}/></label>
              <div className="roadmap-task-list">{group.tasks.map(task => <div key={task.key} className="roadmap-task">
                <input type="checkbox" aria-label={`Include ${task.title}`} checked={task.enabled}
                  onChange={e => updateTask(group.key, task.key, { enabled: e.target.checked })}/>
                <input type="text" value={task.title} maxLength={255} aria-label="Task title"
                  onChange={e => updateTask(group.key, task.key, { title: e.target.value })}/>
                <button type="button" className="roadmap-icon" aria-label={`Remove ${task.title}`} onClick={() => removeTask(group.key, task.key)}><Minus size={16}/></button>
              </div>)}</div>
              <button type="button" className="roadmap-add" onClick={() => updateGroup(group.key, { tasks: [...group.tasks, { key: nextKey(), title: '', enabled: true }] })}><Plus size={15}/> Add task</button>
            </div>}
          </section>)}
        </div>
        <button type="button" className="roadmap-add" onClick={() => setGroups(current => [...current, { key: nextKey(), enabled: true, title: '', description: '', tasks: [{ key: nextKey(), title: '', enabled: true }] }])}><Plus size={15}/> Add task group</button>
        {interrupted && <label className="roadmap-consent"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)}/><span>I reviewed the existing records and removed any partial import or excluded already-created groups. I understand retrying may create duplicates.</span></label>}
        {(status.taskGroups !== 'ready' || status.tasks !== 'ready') && <p className="roadmap-hint" role="status">Your task groups and tasks need to finish loading before importing.</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="roadmap-footer"><button className="button button-secondary" type="button" onClick={() => setStage('paste')}>Back</button>
          <button className="button button-primary" type="button" disabled={!canImport} onClick={importSelected}><Check size={16}/> Import {taskCount} tasks</button></footer>
      </>}
      {stage === 'importing' && <div className="roadmap-progress" role="status" aria-live="polite">
        <strong>Creating your roadmap…</strong><p>{progress.done} of {progress.total} records created</p>
        <progress max={progress.total || 1} value={progress.done}/>
        <small>Please keep this window open while tasks are being saved.</small>
      </div>}
      {stage === 'failed' && <div className="roadmap-failure" role="alert">
        <strong>Import stopped after {failed?.done ?? progress.done} of {progress.total} records.</strong>
        {failed?.active && <p>Stopped near: {failed.active.group}{failed.active.task ? ` → ${failed.active.task}` : ''}.</p>}
        <p className="form-error">{error}</p>
        <p>Your draft is retained for 30 minutes from generation. Review or remove any partially imported records on your goal before retrying.</p>
        <footer className="roadmap-footer"><button type="button" className="button button-secondary" onClick={handleClose}>Return to goal</button><button type="button" className="button button-primary" onClick={() => { setError(''); setReviewed(false); setStage('preview') }}>Review saved draft</button></footer>
      </div>}
    </div>
  </Dialog>
}
