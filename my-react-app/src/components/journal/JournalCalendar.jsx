import { entryPath } from '../../utils/journalUtils'
import { useMemo, useState } from 'react'
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  parseISO,
  startOfMonth,
} from 'date-fns'
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  Sparkles,
  Target,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { deadlineLabel, deadlineOrder, istInput, overdue, taskDay } from '../../utils/taskTime'
import { moodMeta } from '../../utils/moodUtils'
import MoodFace from './MoodFace'
import './calendarExperience.css'

// Activity belongs to the day it actually happened, not the due date.
function completedOn(task) {
  return taskDay(task.completion_date)
}

export default function JournalCalendar({
  entries = [],
  tasks = [],
  now = Date.now(),
  tasksReady = true,
  journalReady = true,
}) {
  const today = istInput(now).slice(0, 10)
  const [selected, select] = useState(today)
  const date = parseISO(selected)
  const first = startOfMonth(date)
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) })
  const monthKey = format(first, 'yyyy-MM')
  const byDate = useMemo(
    () => new Map(entries.map((entry) => [entry.date?.slice(0, 10), entry])),
    [entries],
  )

  const activity = useMemo(() => {
    const scheduled = new Map()
    const completed = new Map()
    for (const task of tasks) {
      const due = taskDay(task.deadline)
      if (due) {
        if (!scheduled.has(due)) scheduled.set(due, [])
        scheduled.get(due).push(task)
      }
      const finished = completedOn(task)
      if (finished) {
        if (!completed.has(finished)) completed.set(finished, [])
        completed.get(finished).push(task)
      }
    }
    for (const list of scheduled.values()) {
      list.sort((a, b) => deadlineOrder(a.deadline) - deadlineOrder(b.deadline))
    }
    return { scheduled, completed }
  }, [tasks])

  const monthEntries = journalReady
    ? days.filter((day) => byDate.has(format(day, 'yyyy-MM-dd'))).length
    : null
  const monthCompleted = tasksReady
    ? Array.from(activity.completed.entries()).reduce(
        (sum, [key, list]) => sum + (key.startsWith(monthKey) ? list.length : 0),
        0,
      )
    : null
  const activeDays = days.filter((day) => {
    const key = format(day, 'yyyy-MM-dd')
    return (journalReady && byDate.has(key))
      || (tasksReady && (activity.completed.get(key)?.length || 0) > 0)
  }).length
  const entry = byDate.get(selected)
  const scheduled = activity.scheduled.get(selected) || []
  const completed = activity.completed.get(selected) || []
  const pending = scheduled.filter((task) => !task.completion_date && task.status !== 'COMPLETED')
  const late = pending.filter((task) => overdue(task.deadline, now))
  const isFuture = selected > today

  function changeMonth(offset) {
    const next = addMonths(first, offset)
    select(format(next, 'yyyy-MM-dd'))
  }

  return (
    <div className="calendar-layout calendar-experience">
      <section className="calendar-panel calendar-story" aria-label="Your activity calendar">
        <div className="calendar-story-intro">
          <div className="calendar-story-kicker"><Sparkles size={15} /> YOUR CONSISTENCY, AT A GLANCE</div>
          <div className="calendar-head">
            <h2>{format(first, 'MMMM yyyy')}</h2>
            <div className="calendar-nav">
              <button className="icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={19} /></button>
              <button className="calendar-today-link" onClick={() => select(today)}>Today</button>
              <button className="icon-button" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={19} /></button>
            </div>
          </div>
          <p>Every reflection and every finished task is a little proof of progress.</p>
        </div>

        <div className="calendar-progress-strip" aria-label="This month's activity">
          <div><BookOpen size={17} /><strong>{monthEntries ?? '—'}</strong><span>days journaled</span></div>
          <div><CheckCheck size={18} /><strong>{monthCompleted ?? '—'}</strong><span>tasks completed</span></div>
          <div><Target size={18} /><strong>{journalReady || tasksReady ? activeDays : '—'}</strong><span>active days</span></div>
        </div>

        <div className="calendar-weekdays">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((weekday) => <span key={weekday}>{weekday}</span>)}
        </div>
        <div className="calendar-grid calendar-activity-grid">
          {Array.from({ length: getDay(first) }, (_, index) => <span key={'empty-' + index} aria-hidden="true" />)}
          {days.map((day) => {
            const key = format(day, 'yyyy-MM-dd')
            const reflection = journalReady && byDate.get(key)
            const dueTasks = tasksReady ? activity.scheduled.get(key) || [] : []
            const completedTasks = tasksReady ? activity.completed.get(key) || [] : []
            const lateTasks = dueTasks.filter((task) =>
              !task.completion_date && task.status !== 'COMPLETED' && overdue(task.deadline, now),
            )
            const isActive = Boolean(reflection || completedTasks.length)
            const classes = [
              'calendar-activity-day',
              key === today && 'is-today',
              key === selected && 'is-selected',
              key > today && 'is-future',
              isActive && 'is-active',
              reflection && completedTasks.length && 'is-full-day',
            ].filter(Boolean).join(' ')
            return (
              <button
                key={key}
                type="button"
                className={classes}
                aria-pressed={key === selected}
                aria-label={[
                  format(day, 'EEEE, MMMM d'),
                  reflection && 'journal written',
                  completedTasks.length > 0 && completedTasks.length + ' tasks completed',
                  dueTasks.length > 0 && dueTasks.length + ' tasks due',
                  lateTasks.length > 0 && lateTasks.length + ' overdue',
                ].filter(Boolean).join(', ')}
                onClick={() => select(key)}
              >
                <span className="calendar-day-number">{format(day, 'd')}</span>
                <span className="calendar-day-signals">
                  {reflection && <span className="calendar-signal calendar-signal-journal"><BookOpen size={12} /><span>Journal</span></span>}
                  {completedTasks.length > 0 && <span className="calendar-signal calendar-signal-done"><Check size={12} /><span>{completedTasks.length} done</span></span>}
                  {!completedTasks.length && !reflection && lateTasks.length > 0 && <span className="calendar-signal calendar-signal-late"><CircleAlert size={12} /><span>{lateTasks.length} late</span></span>}
                  {!completedTasks.length && !reflection && !lateTasks.length && dueTasks.length > 0 && <span className="calendar-signal calendar-signal-due"><Clock3 size={12} /><span>{dueTasks.length} due</span></span>}
                  {isActive && lateTasks.length > 0 && <span className="calendar-day-warning" title={lateTasks.length + ' overdue'} />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="calendar-legend calendar-story-legend" aria-label="Calendar symbols">
          <span><BookOpen size={14} /> Journal written</span>
          <span><Check size={14} /> Tasks finished that day</span>
          <span><Clock3 size={14} /> Tasks due</span>
          <span><CircleAlert size={14} /> Overdue</span>
        </div>
      </section>

      <section className="calendar-agenda calendar-day-details" aria-label="Selected day details">
        <span className="calendar-details-kicker">YOUR DAILY STORY</span>
        <h2>{format(date, 'EEEE')} <span>{format(date, 'd MMMM')}</span></h2>
        <p className="calendar-detail-lead">
          {entry && completed.length
            ? 'A day of reflection and progress. Keep this rhythm going.'
            : entry
              ? 'You made space to reflect. That matters.'
              : completed.length
                ? 'You showed up and got things done.'
                : isFuture
                  ? 'A fresh opportunity to make progress.'
                  : 'A new page is always worth starting.'}
        </p>

        <div className="calendar-day-score">
          <div><BookOpen size={18} /><strong>{entry ? 'Written' : 'Not yet'}</strong><span>Journal</span></div>
          <div><CheckCheck size={19} /><strong>{completed.length}</strong><span>Completed</span></div>
          <div><Clock3 size={18} /><strong>{pending.length}</strong><span>Still due</span></div>
        </div>

        <div className="calendar-agenda-section">
          <div className="calendar-agenda-section-title"><BookOpen size={17} /><h3>Daily reflection</h3></div>
          {entry ? (
            <div className="calendar-journal-success">
              <span className="calendar-done-icon"><Check size={17} /></span>
              <div><strong>Journal entry written</strong><p>You took time to capture this day.</p></div>
              <span className="calendar-mood-icon"><MoodFace mood={entry.mood} />{moodMeta(entry.mood).label}</span>
            </div>
          ) : (
            <p className="calendar-empty-copy">{journalReady ? 'No entry for this day yet.' : 'Loading reflections…'}</p>
          )}
          {(entry || journalReady) && (
            <Link className="calendar-inline-link" to={entry ? entryPath(entry) : '/app/today?date=' + selected}>
              {entry ? 'Read your reflection' : 'Write a reflection'} <ArrowUpRight size={15} />
            </Link>
          )}
        </div>

        <div className="calendar-agenda-section">
          <div className="calendar-agenda-section-title"><CheckCheck size={17} /><h3>Completed on this day</h3><span>{completed.length}</span></div>
          {completed.length ? completed.map((task) => (
            <Link key={task.id} className="calendar-detail-task" to={'/app/journey/goals/' + task.goal}>
              <span className="calendar-task-check"><Check size={15} /></span>
              <span>{task.title}</span>
              <ArrowUpRight size={14} />
            </Link>
          )) : <p className="calendar-empty-copy">{tasksReady ? 'No completed tasks recorded for this day.' : 'Loading tasks…'}</p>}
        </div>

        {scheduled.length > 0 && (
          <div className="calendar-agenda-section">
            <div className="calendar-agenda-section-title"><Clock3 size={17} /><h3>Scheduled for this day</h3><span>{scheduled.length}</span></div>
            {scheduled.map((task) => (
              <Link key={task.id} className="calendar-scheduled-task" to={'/app/journey/goals/' + task.goal}>
                <span className={task.completion_date || task.status === 'COMPLETED' ? 'calendar-task-check' : 'calendar-task-pending'}>
                  {task.completion_date || task.status === 'COMPLETED' ? <Check size={14} /> : <Clock3 size={14} />}
                </span>
                <span><strong>{task.title}</strong><small>{deadlineLabel(task.deadline)}</small></span>
                {(!task.completion_date && task.status !== 'COMPLETED' && overdue(task.deadline, now)) && <em>Overdue</em>}
              </Link>
            ))}
          </div>
        )}
        {late.length > 0 && <p className="calendar-overdue-note"><CircleAlert size={15} /> {late.length} scheduled {late.length === 1 ? 'task needs' : 'tasks need'} your attention.</p>}
      </section>
    </div>
  )
}
