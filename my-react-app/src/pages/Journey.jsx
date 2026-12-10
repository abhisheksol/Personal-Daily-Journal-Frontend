import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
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
import JourneyEditor from '../components/journey/JourneyEditor'
import { growthApi } from '../api/growthApi'
import { coverOf, isDone, progressForGoal } from '../utils/growthUtils'

import {
  deadlineLabel,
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
function GoalLink({ goal, tasks, ready, expanded }) {
  const numeric = goal.progress_type === 'NUMERIC'
  const percent = Math.round(progressForGoal(goal, tasks))
  return (
    <Link className="goal-link" to={base + '/goals/' + goal.id}>
      <div>
        <strong>{expanded ? 'Open goal details' : goal.title}</strong>
        <ChevronRight size={18} />
      </div>
      {(ready || numeric) && (
        <>
          <span className="progress-line">
            <motion.i
              initial={{ scaleX: 0 }}
              animate={{ scaleX: percent / 100 }}
            />
          </span>
          <small>
            {numeric
              ? [goal.current_value, 'of', goal.target_value, goal.unit].join(
                  ' ',
                )
              : percent + '% complete'}
            {goal.ambition?.length > 1 && ' · Shared goal'}
          </small>
        </>
      )}
    </Link>
  )
}
function TaskRow({ task, pending, toggle, edit, context }) {
  return (
    <div className="journey-task">
      <button
        className="task-toggle"
        aria-label={(isDone(task) ? 'Reopen ' : 'Complete ') + task.title}
        aria-pressed={isDone(task)}
        disabled={pending}
        onClick={() => toggle(task)}
      >
        {pending ? '…' : isDone(task) ? <Check /> : <Circle />}
      </button>
      <div>
        <strong className={isDone(task) ? 'finished' : ''}>{task.title}</strong>
        <small>
          {[context, deadlineLabel(task.deadline), task.estimated_time]
            .filter(Boolean)
            .join(' · ')}
        </small>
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
  const goalsByAmbition = useMemo(() => {
    const index = new Map()
    for (const goal of goals) {
      for (const id of goal.ambition || []) {
        const key = String(id)
        if (!index.has(key)) index.set(key, [])
        index.get(key).push(goal)
      }
    }
    return index
  }, [goals])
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
    />
  )
  const goalRow = (g) => (
    <GoalLink
      key={g.id}
      goal={g}
      tasks={tasksByGoal.get(String(g.id)) || []}
      ready={ready('tasks')}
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
  const focus = (
    <section id="today-focus" className="journey-section focus-section">
      <div className="section-title">
        <h2>Today’s focus</h2>
        <Link to={base + '/tasks'}>
          All tasks <ArrowUpRight size={16} />
        </Link>
      </div>
      {due.length > 0 && <h3>Today’s timeline (IST)</h3>}
      {due.map(taskRow)}
      {ready('tasks') && !due.length && <p>Your list is clear for today.</p>}
      <Link className="back-link" to="/app/today">
        Reflect in your journal <ArrowUpRight size={16} />
      </Link>
    </section>
  )
  return (
    <div className="page journey">
      {gallery ? (
        <header className="journey-map">
          <div>
            <span className="eyebrow">
              <Compass size={16} /> My Journey
            </span>
            <h1>Your vision board</h1>
            <p>
              Welcome back, {user?.firstName || user?.username}.{' '}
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
              Today’s focus ↓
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
      ) : (
        back
      )}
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
      {gallery && (
        <>
          <div className="section-title">
            <h2>Vision gallery</h2>
            <Link to={base + '/goals'}>
              All goals <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="vision-grid">
            {ambitions.map((a, index) => {
              const related = goalsByAmbition.get(String(a.id)) || []
              const next = ordered.find(
                (t) => !isDone(t) && related.some((g) => same(g.id, t.goal)),
              )
              return (
                <motion.article
                  className="vision-card"
                  key={a.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index, 4) * 0.035 }}
                >
                  <Link className="vision-art" to={base + '/ambitions/' + a.id}>
                    {coverOf(a)?.image_url ? (
                      <img
                        src={coverOf(a).image_url}
                        alt={coverOf(a).caption || ''}
                        loading="lazy"
                      />
                    ) : (
                      <Compass className="vision-monogram" aria-hidden="true" />
                    )}
                    <div>
                      <small>{a.status?.replaceAll('_', ' ')}</small>
                      <h3>{a.title}</h3>
                    </div>
                  </Link>
                  <div className="vision-body">
                    <p>{a.motivation || a.description}</p>
                    {ready('goals') && (
                      <details>
                        <summary>
                          {related.length} linked{' '}
                          {related.length === 1 ? 'goal' : 'goals'}
                        </summary>
                        {related.map((g) => {
                          const goalTasks = tasksByGoal.get(String(g.id)) || []
                          return (
                            <details className="inline-milestone" key={g.id}>
                              <summary>{g.title}</summary>
                              <GoalLink
                                goal={g}
                                tasks={goalTasks}
                                ready={ready('tasks')}
                                expanded
                              />
                              {taskGroups
                                .filter((group) => same(group.goal, g.id))
                                .map((group) => (
                                  <details key={group.id}>
                                    <summary>{group.title}</summary>
                                    {goalTasks
                                      .filter((t) =>
                                        same(t.task_group, group.id),
                                      )
                                      .map(taskRow)}
                                    {add(
                                      'tasks',
                                      { goal: g.id, group: group.id },
                                      'Add task',
                                    )}
                                  </details>
                                ))}
                              {goalTasks
                                .filter((t) => !t.task_group)
                                .map(taskRow)}
                              <div className="journey-actions">
                                {add('taskGroups', { goal: g.id }, 'Add group')}
                                {add('tasks', { goal: g.id }, 'Add task')}
                              </div>
                            </details>
                          )
                        })}
                      </details>
                    )}
                    {next && (
                      <Link
                        className="next-step"
                        to={base + '/goals/' + next.goal}
                      >
                        Next · {next.title} <ArrowUpRight size={15} />
                      </Link>
                    )}
                    {add('goals', { ambition: a.id }, 'Add goal')}
                  </div>
                </motion.article>
              )
            })}
          </div>
          {ready('ambitions') && !ambitions.length && (
            <section className="journey-empty">
              <Compass />
              <div>
                <h3>What would you love to work toward?</h3>
                <p>Add your first ambition, then give it a milestone.</p>
              </div>
            </section>
          )}
          {goals.some((g) => !g.ambition?.length) && (
            <section className="journey-section">
              <h2>Goals without an ambition</h2>
              {goals.filter((g) => !g.ambition?.length).map(goalRow)}
            </section>
          )}
          {focus}
        </>
      )}
      {ambition && (
        <>
          <header
            className="journey-cover detail"
            style={{
              '--cover':
                'url("' +
                (coverOf(ambition)?.image_url || '/journey-mountains.jpg') +
                '")',
            }}
          >
            <div>
              <span className="eyebrow">Ambition</span>
              <h1>{ambition.title}</h1>
              <p>{ambition.motivation}</p>
            </div>
          </header>
          <section className="journey-section">
            <h2>Behind this ambition</h2>
            <p>{ambition.description}</p>
            <small>
              {[
                ambition.status?.replaceAll('_', ' '),
                ambition.achivement_date,
                ambition.reminder_enabled ? 'Reminders on' : 'Reminders off',
              ]
                .filter(Boolean)
                .join(' · ')}
            </small>
            <div className="journey-actions">
              <button
                onClick={() => edit({ kind: 'ambitions', record: ambition })}
              >
                Edit ambition
              </button>
              <button
                onClick={() =>
                  edit({ kind: 'ambitions', record: ambition, remove: true })
                }
              >
                Delete ambition
              </button>
            </div>
          </section>
          <section className="journey-section">
            <div className="section-title">
              <h2>Connected goals</h2>
              {add('goals', { ambition: id }, 'Add goal')}
            </div>
            {goals.filter((g) => linked(g, id)).map(goalRow)}
            {ready('goals') && !goals.some((g) => linked(g, id)) && (
              <p>Add a milestone to start planning.</p>
            )}
          </section>
          <section className="journey-section">
            <div className="section-title">
              <h2>Vision images</h2>
              {add(
                'images',
                { ambition: id, first: !ambition.images?.length },
                'Add image',
              )}
            </div>
            <div className="vision-grid">
              {ambition.images?.map((im) => (
                <figure key={im.id}>
                  <img src={im.image_url} alt={im.caption || ambition.title} />
                  <figcaption>{im.caption}</figcaption>
                  <div className="journey-actions">
                    <button
                      onClick={() => edit({ kind: 'images', record: im })}
                    >
                      Edit caption
                    </button>
                    <button
                      onClick={() =>
                        edit({ kind: 'images', record: im, remove: true })
                      }
                    >
                      Remove image
                    </button>
                  </div>
                </figure>
              ))}
            </div>
          </section>
        </>
      )}
      {section === 'goals' && !id && (
        <>
          <div className="section-title">
            <h1>All goals</h1>
            {ambitions.length > 0 && add('goals', {}, 'Add goal')}
          </div>
          {goals.map(goalRow)}
          {ready('goals') && !goals.length && (
            <p>
              Your milestones will appear here. Start with an ambition in your
              vision gallery.
            </p>
          )}
        </>
      )}
      {goal && (
        <>
          <header className="journey-section">
            <span className="eyebrow">Goal</span>
            <h1>{goal.title}</h1>
            <p>{goal.description}</p>
            <div className="journey-actions">
              {ambitions
                .filter((a) => linked(goal, a.id))
                .map((a) => (
                  <Link key={a.id} to={base + '/ambitions/' + a.id}>
                    {a.title} <ArrowUpRight size={15} />
                  </Link>
                ))}
            </div>
            {(ready('tasks') || goal.progress_type === 'NUMERIC') && (
              <p>
                {Math.round(progressForGoal(goal, tasks))}% complete ·{' '}
                {goal.progress_type === 'NUMERIC'
                  ? [
                      goal.current_value,
                      'of',
                      goal.target_value,
                      goal.unit,
                    ].join(' ')
                  : 'Measured by completed tasks'}
              </p>
            )}
          </header>
          <section className="journey-section">
            <div className="section-title">
              <h2>Task groups</h2>
              {add('taskGroups', { goal: id }, 'Add group')}
            </div>
            {taskGroups
              .filter((g) => same(g.goal, id))
              .sort((a, b) => a.position - b.position)
              .map((group) => (
                <details className="group-branch" key={group.id}>
                  <summary>{group.title}</summary>
                  <div>
                    <p>{group.description}</p>
                    {ordered
                      .filter(
                        (t) => same(t.task_group, group.id) && same(t.goal, id),
                      )
                      .map(taskRow)}
                    <div className="journey-actions">
                      {add('tasks', { goal: id, group: group.id }, 'Add task')}
                      <button
                        onClick={() =>
                          edit({
                            kind: 'taskGroups',
                            record: group,
                            remove: true,
                          })
                        }
                      >
                        Delete group
                      </button>
                    </div>
                  </div>
                </details>
              ))}
          </section>
          <section className="journey-section">
            <div className="section-title">
              <h2>Tasks under this goal</h2>
              {add('tasks', { goal: id }, 'Add task')}
            </div>
            {ordered
              .filter((t) => same(t.goal, id) && !t.task_group)
              .map(taskRow)}
          </section>
        </>
      )}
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
              navigate(base + '/' + editor.kind + '/' + result.id)
          }}
        />
      )}
    </div>
  )
}
