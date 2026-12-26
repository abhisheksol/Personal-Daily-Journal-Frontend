import { useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, ChevronUp, FileText, Minus, Plus, Sparkles, Trash2, WandSparkles } from 'lucide-react'
import Dialog from '../ui/Dialog'
import { useGrowth } from '../../context/GrowthContext'
import { growthApi } from '../../api/growthApi'
import { parseRoadmap } from '../../api/roadmapApi'
import { useToast } from '../ui/Toast'
import './roadmapImporter.css'

const example = 'Day 1 — Go fundamentals\nVariables, functions, structs, slices, maps, pointers, error handling.\n\nDay 2 — REST APIs\nHTTP server, routing, GET, POST, PUT, DELETE, JSON, status codes.'

const nextKey = (() => { let counter = 0; return () => `roadmap-${++counter}` })()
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
    if (typeof detail === 'string') return detail
    if (typeof detail.detail === 'string') return detail.detail
  }
  return error?.message || 'Something went wrong. Please try again.'
}

export default function RoadmapImporter({ goal, existingGroups, close }) {
  const { refresh, status } = useGrowth()
  const toast = useToast()
  const [text, setText] = useState('')
  const [groups, setGroups] = useState([])
  const [stage, setStage] = useState('paste')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [failed, setFailed] = useState(null)
  const [consent, setConsent] = useState(false)
  const [expanded, setExpanded] = useState({})
  const lock = useRef(false)
  const abortRef = useRef(null)
  const selection = useMemo(() => chosenGroups(groups), [groups])
  const taskCount = selection.reduce((sum, group) => sum + group.tasks.length, 0)
  const canImport = selection.length > 0 && status.taskGroups === 'ready' && status.tasks === 'ready'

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
    if (lock.current || !text.trim() || !consent) return
    lock.current = true
    setBusy(true)
    setError('')
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const roadmap = await parseRoadmap(text, { signal: controller.signal })
      if (!Array.isArray(roadmap.task_groups) || !roadmap.task_groups.length)
        throw new Error('The AI could not find any tasks in this text. Try adding more detail.')
      const draft = normalize(roadmap.task_groups)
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
      toast(`Imported ${selected.length} task groups and ${taskCount} tasks.`)
      await Promise.allSettled([refresh('taskGroups'), refresh('tasks')])
      close()
    } catch (err) {
      setFailed({ active, done })
      setError(`${getErrorMessage(err)} Some records may already be saved. Do not import the same selection again without checking your goal.`)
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
        <label htmlFor="roadmap-source">Paste your roadmap</label>
        <textarea id="roadmap-source" value={text} onChange={e => setText(e.target.value)}
          maxLength={20000} minLength={1} required rows={10}
          placeholder={example} disabled={busy}/>
        <div className="roadmap-note"><FileText size={16}/><span>Supports paragraphs, lists and Markdown. AI extracts topics already present in your text; it does not create an entire plan from a vague idea.</span></div>
        <label className="roadmap-consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} disabled={busy}/>
          <span>Send this text to the external AI service (OpenRouter and its model provider) to organize it. Their data policies apply.</span>
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <footer className="roadmap-footer">
          <button className="button button-secondary" type="button" onClick={handleClose} disabled={busy}>Cancel</button>
          <button className="button button-primary" type="submit" disabled={!text.trim() || !consent || busy}><WandSparkles size={16}/>{busy ? 'Analyzing…' : 'Analyze roadmap'}</button>
        </footer>
      </form>}
      {stage === 'preview' && <>
        <div className="roadmap-summary"><Sparkles size={20}/><div><strong>Ready to review</strong><p>{selection.length} groups · {taskCount} tasks selected</p></div></div>
        <p className="roadmap-hint">Edit titles, add or remove tasks, and uncheck anything you do not want imported. Nothing has been saved yet.</p>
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
        {!canImport && <p className="roadmap-hint" role="status">Your task groups and tasks need to finish loading before importing.</p>}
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
        <p>Review the imported records on your goal before starting another import. Retrying blindly may create duplicates.</p>
        <footer className="roadmap-footer"><button type="button" className="button button-primary" onClick={handleClose}>Return to goal</button></footer>
      </div>}
    </div>
  </Dialog>
}
