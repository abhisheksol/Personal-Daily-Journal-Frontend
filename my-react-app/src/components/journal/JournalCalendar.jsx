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
import { ArrowUpRight, ChevronLeft, ChevronRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  deadlineLabel,
  deadlineOrder,
  istInput,
  overdue,
  taskDay,
} from '../../utils/taskTime'
import { moodMeta } from '../../utils/moodUtils'
import MoodFace from './MoodFace'
import './calendarExperience.css'

export default function JournalCalendar({
  entries,
  tasks = [],
  now = Date.now(),
  tasksReady = true,
  journalReady = true,
}) {
  const today = istInput(now).slice(0, 10)
  const [selected, select] = useState(today)
  const date = parseISO(selected),
    first = startOfMonth(date)
  const days = eachDayOfInterval({ start: first, end: endOfMonth(first) })
  const byDate = useMemo(
    () => new Map(entries.map((e) => [e.date, e])),
    [entries],
  )
  const plan = useMemo(() => {
    const dates = new Map()
    for (const task of tasks
      .slice()
      .sort((a, b) => deadlineOrder(a.deadline) - deadlineOrder(b.deadline))) {
      const key = taskDay(task.deadline)
      if (!dates.has(key)) dates.set(key, [])
      dates.get(key).push(task)
    }
    return dates
  }, [tasks])
  // A completion is credited on the actual completion date, not its deadline.
  const completions = useMemo(() => {
    const dates = new Map()
    for (const task of tasks) {
      const key = taskDay(task.completion_date)
      if (!key) continue
      if (!dates.has(key)) dates.set(key, [])
      dates.get(key).push(task)
    }
    return dates
  }, [tasks])
  const entry = byDate.get(selected),
    scheduled = plan.get(selected) || [],
    completedHere = completions.get(selected) || []
  const extraCompleted = completedHere.filter((task) =>
    !scheduled.some((item) => item.id === task.id),
  )
  function changeMonth(offset) {
    select(format(addMonths(first, offset), 'yyyy-MM-dd'))
  }
  return (
    <div className="calendar-layout">
      <section className="calendar-panel activity-calendar">
        <div className="calendar-head">
          <h2>{format(first, 'MMMM yyyy')}</h2>
          <div>
            <button
              className="icon-button"
              aria-label="Previous month"
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon-button"
              aria-label="Next month"
              onClick={() => changeMonth(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="calendar-weekdays">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="calendar-grid calendar-activity-grid">
          {Array.from({ length: getDay(first) }, (_, i) => (
            <span key={i} />
          ))}
          {days.map((d) => {
            const key = format(d, 'yyyy-MM-dd'),
              reflection = byDate.get(key),
              items = plan.get(key) || []
            const done = completions.get(key) || []
            const pending = items.filter((t) => !t.completion_date && t.status !== 'COMPLETED')
            const late = pending.filter((t) => overdue(t.deadline, now))
            const due = pending.length - late.length
            const classes = [
              'activity-day',
              key === today && 'today',
              key === selected && 'selected-day',
              reflection && 'activity-journal',
              done.length > 0 && 'activity-completed',
            ].filter(Boolean)
            const description = [
              format(d, 'EEEE, MMMM d, yyyy'),
              reflection && 'Journal written',
              done.length > 0 && done.length + ' completed',
              due > 0 && due + ' due',
              late.length > 0 && late.length + ' overdue',
              journalReady && tasksReady && !reflection && !done.length && !pending.length && 'No activity',
            ].filter(Boolean).join(' · ')

            return (
              <button
                key={key}
                className={classes.join(' ')}
                aria-pressed={key === selected}
                aria-current={key === today ? 'date' : undefined}
                aria-label={description}
                title={description}
                onClick={() => select(key)}
              >
                <span className="activity-date">{format(d, 'd')}</span>
                <span className="activity-markers" aria-hidden="true">
                  {reflection && <span className="activity-dot dot-journal" />}
                  {done.length > 0 && <span className="activity-dot dot-completed"><Check size={9} strokeWidth={3} /></span>}
                  {due > 0 && <span className="activity-dot dot-due" />}
                  {late.length > 0 && <span className="activity-dot dot-overdue" />}
                </span>
              </button>
            )
          })}
        </div>
        <div className="calendar-legend">
          <span><span className="activity-dot dot-journal" aria-hidden="true" />Journal written</span>
          <span><span className="activity-dot dot-completed" aria-hidden="true"><Check size={9} strokeWidth={3} /></span>Task completed</span>
          <span><span className="activity-dot dot-due" aria-hidden="true" />Task due</span>
          <span><span className="activity-dot dot-overdue" aria-hidden="true" />Overdue</span>
        </div>
      </section>
      <section className="calendar-agenda">
        <span className="eyebrow">{format(date, 'MMMM yyyy')}</span>
        <h2>{format(date, 'EEEE, d')}</h2>
        {entry && (
          <div className="agenda-mood">
            <MoodFace mood={entry.mood} />
            <span>{moodMeta(entry.mood).label}</span>
          </div>
        )}
        {scheduled.map((t) => (
          <Link
            key={t.id}
            className="agenda-task"
            to={'/app/journey/goals/' + t.goal}
          >
            <strong>
              {t.completion_date && <Check size={15} />} {t.title}
            </strong>
            <small>
              {deadlineLabel(t.deadline)}
              {taskDay(t.completion_date) === selected && ' · Completed on this day'}
            </small>
          </Link>
        ))}
        {extraCompleted.map((t) => (
          <Link
            key={t.id}
            className="agenda-task"
            to={'/app/journey/goals/' + t.goal}
          >
            <strong><Check size={15} /> {t.title}</strong>
            <small>Completed on this day</small>
          </Link>
        ))}
        {journalReady && tasksReady && !entry && !scheduled.length && !extraCompleted.length && (
          <p>No reflections or commitments for this day.</p>
        )}
        {(entry || journalReady) && (
          <Link
            className="button button-secondary"
            to={
              entry ? entryPath(entry) : '/app/today?date=' + selected
            }
          >
            {entry ? 'Read reflection' : 'Write a reflection'}
            <ArrowUpRight size={16} />
          </Link>
        )}
      </section>
    </div>
  )
}
