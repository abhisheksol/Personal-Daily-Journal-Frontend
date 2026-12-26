import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Circle,
  Compass,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useGrowth } from '../context/GrowthContext'
import { useToast } from '../components/ui/Toast'
import TaskCatalog from '../components/journey/TaskCatalog'
import AmbitionWorkspace, { Milestone } from '../components/journey/AmbitionWorkspace'
import JourneyEditor from '../components/journey/JourneyEditor'
import { growthApi } from '../api/growthApi'
import { isDone } from '../utils/growthUtils'
import JourneyOverview from '../components/journey/JourneyOverview'
import GoalWorkspace from '../components/journey/GoalWorkspace'
import RoadmapImporter from '../components/journey/RoadmapImporter'
import { cleanText, durationText } from '../components/journey/journeyPresentation'
import '../components/journey/overview.css'

import {
  deadlineLabel,
  deadlineState,
  deadlineOrder,
  taskDay,
  istInput,
} from '../utils/taskTime'

import { Landscape, Traveller } from '../components/motivation/Artwork'

const base = '/app/journey'
const labels = {
  ambitions: 'Ambitions',
  goals: 'Goals',
  tasks: 'Tasks',
  taskGroups: 'Task groups',
}
const same = (a, b) => String(a) === String(b)
const linked = (goal, id) => goal.ambition?.some((a) => same(a, id))
const stateLabels = {
  completed: 'Completed',
  overdue: 'Overdue',
  today: 'Due today',
  soon: 'Due soon',
  upcoming: 'Upcoming',
  unscheduled: 'No deadline',
}
function TaskRow({ task, pending, toggle, edit, context, now }) {
  const state = deadlineState(task, now)
  return (
    <div className="journey-task" data-deadline-state={state}>
      <button
        className="task-toggle"
        aria-label={(isDone(task) ? 'Reopen ' : 'Complete ') + task.title}
        aria-pressed={isDone(task)}
        disabled={pending}
        onClick={() => toggle(task)}
      >
        {pending ? '…' : isDone(task) ? <Check className="completion-check" /> : <Circle />}
      </button>
      <div>
        <strong className={isDone(task) ? 'finished' : ''}>{task.title}</strong>
        <small>
          {[context, cleanText(task.deadline) && 'Deadline · ' + deadlineLabel(task.deadline), durationText(task.estimated_time), task.reminder_enabled === true ? 'Reminder on' : '']
            .filter(Boolean)
            .join(' · ')}
        </small>
        <span className="task-deadline-badge">{stateLabels[state]}</span>
      </div>
      <button
        className="icon-button"
        aria-label={'Edit ' + task.title}
        onClick={() => edit({ kind: 'tasks', record: task })}
      >
        <Pencil />
      </button>
      <button
        className="icon-button"
        aria-label={'Delete ' + task.title}
        onClick={() => edit({ kind: 'tasks', record: task, remove: true })}
      >
        <Trash2 />
      </button>
    </div>
  )
}
export default function Journey({ section = 'ambitions' }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const {
    ambitions,
    goals,
    tasks,
    taskGroups,
    status,
    refresh,
    updateTask,
    now,
  } = useGrowth()
  const toast = useToast()
  const [editor, edit] = useState(null)
  const [roadmapGoal, setRoadmapGoal] = useState(null)
  const locks = useRef(new Set())
  const [pending, setPending] = useState(new Set())
  const today = istInput(now).slice(0, 10)
  const ordered = useMemo(
    () =>
      [...tasks].sort(
        (a, b) => deadlineOrder(a.deadline) - deadlineOrder(b.deadline),
      ),
    [tasks],
  )
  const tasksByGoal = useMemo(() => {
    const index = new Map()
    for (const task of ordered) {
      const key = String(task.goal)
      if (!index.has(key)) index.set(key, [])
      index.get(key).push(task)
    }
    return index
  }, [ordered])
  const due = ordered.filter((t) => taskDay(t.deadline) === today && !isDone(t))
  const ready = (key) => status[key] === 'ready'
  const goal = section === 'goals' && goals.find((g) => same(g.id, id))
  const ambition =
    section === 'ambitions' && ambitions.find((a) => same(a.id, id))
  const gallery = !id && section === 'ambitions'
  const allTasks = section === 'tasks'
  const toggle = async (task) => {
    if (locks.current.has(task.id)) return
    locks.current.add(task.id)
    setPending(new Set(locks.current))
    try {
      const completion_date = isDone(task) ? null : new Date().toISOString()
      const updated = await growthApi.tasks.patch(task.id, { completion_date })
      updateTask({ id: task.id, completion_date, ...updated })
      toast(isDone(task) ? 'Task reopened.' : 'Task completed.')
    } catch {
      toast('Could not update this task. Try again.', 'error')
    } finally {
      locks.current.delete(task.id)
      setPending(new Set(locks.current))
    }
  }
  const taskRow = (task) => (
    <TaskRow
      key={task.id}
      task={task}
      edit={edit}
      toggle={toggle}
      pending={pending.has(task.id)}
      context={goals.find((g) => same(g.id, task.goal))?.title}
      now={now}
    />
  )
  const goalRow = (g) => (
    <Milestone
      key={g.id}
      goal={g}
      tasks={tasksByGoal.get(String(g.id)) || []}
      ready={ready('tasks')}
      groups={taskGroups.filter(group=>same(group.goal,g.id))}
      taskRow={taskRow}
      add={add}
    />
  )
  const add = (kind, parent, label) => (
    <button
      className="button button-secondary"
      onClick={() => edit({ kind, parent })}
    >
      <Plus size={16} />
      {label}
    </button>
  )
  const back = (
    <Link className="back-link" to={base}>
      <ArrowLeft size={16} /> My Journey
    </Link>
  )
  return (
    <div className="page journey">
      {gallery ? (
        <header className="journey-map">
          <div>
            <span className="eyebrow">
              <Compass size={16} /> My Journey
            </span>
            <h1>A little closer to<br/><em>the life you imagine.</em></h1>
            <p>
              Welcome back, {user?.firstName || user?.username || 'traveller'}.{' '}
              {ready('tasks')
                ? due.length
                  ? due.length +
                    (due.length === 1 ? ' task is' : ' tasks are') +
                    ' waiting today.'
                  : 'You have room to plan your next step.'
                : 'Make time for what matters to you.'}
            </p>
            <button
              className="button button-primary"
              onClick={() => edit({ kind: 'ambitions' })}
            >
              <Plus /> Add ambition
            </button>{' '}
            <a className="focus-shortcut" href="#today-focus">
              Today’s commitments ↓
            </a>
          </div>
          <svg viewBox="0 0 480 220" aria-hidden="true">
            <Landscape />
            <path
              d="M28 183Q98 123 166 161T290 133Q325 97 413 110"
              fill="none"
              stroke="#f6e4b4"
              strokeWidth="4"
              strokeDasharray="6 6"
            />
            <Traveller x={239} y={166} size={0.8} />
          </svg>
        </header>
      ) : !goal ? back : null}
      {Object.entries(labels).map(
        ([key, label]) =>
          status[key] === 'error' && (
            <div className="collection-error" role="alert" key={key}>
              {label} could not be refreshed.
              <button onClick={() => refresh(key)}>
                Retry {label.toLowerCase()}
              </button>
            </div>
          ),
      )}
      {Object.keys(labels).some(
        (k) => !status[k] || status[k] === 'loading',
      ) && <p role="status">Loading your journey…</p>}
      {gallery && <JourneyOverview ambitions={ambitions} goals={goals} tasks={ordered} ready={ready} today={today} due={due} add={add} taskRow={taskRow}/>}
      {ambition && <AmbitionWorkspace ambition={ambition} goals={goals.filter(g=>linked(g,id))} tasks={tasks} taskGroups={taskGroups} ready={ready} edit={edit} add={add} taskRow={taskRow} refresh={refresh}/>}
      {section === 'goals' && !id && (
        <>
          <div className="section-title">
            <h1>All goals</h1>
            {ambitions.length > 0 && add('goals', {}, 'Add goal')}
          </div>
          <div className="milestone-grid">{goals.map(goalRow)}</div>
          {ready('goals') && !goals.length && (
            <p>
              Your milestones will appear here. Start with an ambition in your
              vision gallery.
            </p>
          )}
        </>
      )}
      {goal && <GoalWorkspace goal={goal} ambitions={ambitions} tasks={tasksByGoal.get(String(goal.id)) || []} groups={taskGroups.filter(g=>same(g.goal,goal.id))} ready={ready} add={add} edit={edit} importRoadmap={() => setRoadmapGoal(goal)} taskRow={task => <TaskRow key={task.id} task={task} edit={edit} toggle={toggle} pending={pending.has(task.id)} now={now}/>}/>}
      {allTasks && (
        <>
          <div className="section-title">
            <h1>All tasks</h1>
            {goals.length > 0 && add('tasks', {}, 'Add task')}
          </div>
          <TaskCatalog
            ordered={ordered}
            goals={goals}
            taskGroups={taskGroups}
            today={today}
            now={now}
            taskRow={taskRow}
            ready={ready('tasks')}
          />
        </>
      )}
      {id && !goal && !ambition && ready(section) && (
        <h1>
          This {section === 'goals' ? 'goal' : 'ambition'} is unavailable.
        </h1>
      )}
      {roadmapGoal && <RoadmapImporter key={roadmapGoal.id} goal={roadmapGoal} existingGroups={taskGroups.filter(group => same(group.goal, roadmapGoal.id))} close={() => setRoadmapGoal(null)}/>}
      {editor && (
        <JourneyEditor
          action={editor}
          close={() => edit(null)}
          saved={(result) => {
            edit(null)
            if (editor.kind === 'ambitions' && editor.remove)
              navigate(base, { replace: true })
            else if (
              !editor.record &&
              ['ambitions', 'goals'].includes(editor.kind) &&
              result?.id
            )
              navigate(base + '/' + editor.kind + '/' + result.id, { state: { ambitionId: editor.parent?.ambition } })
          }}
        />
      )}
    </div>
  )
}
