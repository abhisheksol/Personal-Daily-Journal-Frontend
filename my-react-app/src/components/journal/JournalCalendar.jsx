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
  const entry = byDate.get(selected),
    scheduled = plan.get(selected) || []
  function changeMonth(offset) {
    select(format(addMonths(first, offset), 'yyyy-MM-dd'))
  }
  return (
    <div className="calendar-layout">
      <section className="calendar-panel">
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
        <div className="calendar-grid">
          {Array.from({ length: getDay(first) }, (_, i) => (
            <span key={i} />
          ))}
          {days.map((d) => {
            const key = format(d, 'yyyy-MM-dd'),
              reflection = byDate.get(key),
              items = plan.get(key) || []
            const classes = [
              key === today && 'today',
              key === selected && 'selected-day',
              reflection && 'has-entry',
              items.length && 'has-tasks',
              items.some((t) => t.completion_date) && 'has-completed',
              items.some(
                (t) => !t.completion_date && overdue(t.deadline, now),
              ) && 'has-overdue',
            ].filter(Boolean)
            return (
              <button
                key={key}
                className={classes.join(' ')}
                aria-pressed={key === selected}
                aria-label={[
                  format(d, 'MMMM d'),
                  reflection && 'journal entry',
                  items.length > 0 && items.length + ' tasks',
                ]
                  .filter(Boolean)
                  .join(', ')}
                style={
                  reflection
                    ? { '--mood': moodMeta(reflection.mood).color }
                    : undefined
                }
                onClick={() => select(key)}
              >
                <span>{format(d, 'd')}</span>
                {reflection && <i />}
                {items.length > 0 && <b />}
              </button>
            )
          })}
        </div>
        <div className="calendar-legend">
          {[
            ['journal', 'Journal'],
            ['task', 'Task due'],
            ['done', 'Completed'],
            ['late', 'Overdue'],
          ].map(([key, label]) => (
            <span key={key}>
              <i className={'legend-' + key} />
              {label}
            </span>
          ))}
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
            <small>{deadlineLabel(t.deadline)}</small>
          </Link>
        ))}
        {journalReady && tasksReady && !entry && !scheduled.length && (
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
