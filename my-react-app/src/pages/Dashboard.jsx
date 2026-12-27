import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { addDays, format, parseISO, startOfWeek } from 'date-fns'
import {
  ArrowUpRight,
  Check,
  Circle,
  CalendarDays,
  Sunrise,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useJournal } from '../context/JournalContext'
import { useGrowth } from '../context/GrowthContext'
import { useToast } from '../components/ui/Toast'
import { growthApi } from '../api/growthApi'
import {
  deadlineOrder,
  deadlineLabel,
  istInput,
  taskDay,
  overdue,
} from '../utils/taskTime'
import { NotificationInvite } from '../components/notifications/Notifications'
import MotivationCard from '../components/motivation/MotivationCard'
import JournalArt from '../components/journal/JournalArt'
import ProductivityToday from '../components/productivity/ProductivityToday'
import './home.css'

const prompts = [
  ['sun', 'Good moments', 'What made you smile?', 2],
  ['book', 'Lessons learned', 'What did today teach you?', 3],
  ['sprout', 'Tomorrow’s focus', 'What will you carry forward?', 5],
]
export default function Dashboard() {
  const { user } = useAuth()
  const { entries, error, loading } = useJournal()
  const { tasks, status, now, refresh, updateTask } = useGrowth()
  const day = istInput(now).slice(0, 10)
  const [picked, setPicked] = useState(null)
  const [productivityRevision, setProductivityRevision] = useState(0)
  const selected = picked || day
  const current = parseISO(day)
  const week = startOfWeek(current, { weekStartsOn: 1 })
  const entry = entries.find((e) => e.date === selected)
  const ordered = tasks
    .slice()
    .sort((a, b) => deadlineOrder(a.deadline) - deadlineOrder(b.deadline))
  const commitments = ordered.filter((t) => taskDay(t.deadline) === selected)
  const upcoming = ordered.filter(
    (t) => !t.completion_date && t.deadline && !overdue(t.deadline, now),
  )
  const late = ordered.filter(
    (t) => !t.completion_date && overdue(t.deadline, now),
  )
  const done = tasks.filter((t) => taskDay(t.completion_date) === day).length
  const ready = status.tasks === 'ready'
  const locks = useRef(new Set())
  const [pending, setPending] = useState(new Set())
  const toast = useToast()
  async function toggle(task) {
    if (locks.current.has(task.id)) return
    locks.current.add(task.id)
    setPending(new Set(locks.current))
    try {
      const completion_date = task.completion_date
        ? null
        : new Date().toISOString()
      const result = await growthApi.tasks.patch(task.id, { completion_date })
      updateTask({ ...task, ...result, completion_date })
      setProductivityRevision((revision) => revision + 1)
      toast(completion_date ? 'Commitment complete.' : 'Commitment reopened.')
    } catch {
      toast('Could not update this commitment. Try again.', 'error')
    } finally {
      locks.current.delete(task.id)
      setPending(new Set(locks.current))
    }
  }
  const hour = Number(istInput(now).slice(11, 13))
  return (
    <div className="page home-spread">
      <header className="morning-header">
        <div>
          <span className="home-date">
            <Sunrise size={18} /> {format(current, 'EEEE, d MMMM yyyy')}
          </span>
          <h1>
            Good {hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'},{' '}
            <em>{user?.firstName || user?.username}.</em>
          </h1>
        </div>
        <Link className="home-journey" to="/app/journey">
          My Journey <ArrowUpRight size={17} />
        </Link>
      </header>
      <div className="home-lead">
        <MotivationCard
          day={day}
          now={now}
          next={ready ? upcoming[0] : null}
          completed={ready ? done : null}
        />
        <div className="daybook">
          <section className="week-card">
            <div className="home-title">
              <h2>Your week</h2>
              <Link aria-label="Open calendar" to="/app/calendar">
                <CalendarDays size={19} />
              </Link>
            </div>
            <div className="week-strip">
              {Array.from({ length: 7 }, (_, i) => {
                const d = addDays(week, i),
                  key = format(d, 'yyyy-MM-dd')
                return (
                  <button
                    key={key}
                    aria-label={format(d, 'EEEE, d MMMM')}
                    aria-pressed={key === selected}
                    onClick={() => setPicked(key)}
                  >
                    <small>{format(d, 'EEEEE')}</small>
                    <strong>{format(d, 'd')}</strong>
                    {entries.some((e) => e.date === key) && <i />}
                  </button>
                )
              })}
            </div>
          </section>
          <Link className="journal-invite" to={'/app/today?date=' + selected}>
            <div>
              <small>
                {format(parseISO(selected), 'MMM d')} · Daily journal
              </small>
              <h2>
                {entry ? 'Revisit your reflection' : 'A page for your day'}
              </h2>
              <span>
                {entry ? 'Open entry' : 'Write a reflection'}{' '}
                <ArrowUpRight size={16} />
              </span>
            </div>
            <JournalArt />
          </Link>
        </div>
      </div>
      <ProductivityToday userId={user?.id} day={day} revision={productivityRevision} variant="compact" />
      <section className="quick-section">
        <div className="home-title">
          <h2>Quick journal</h2>
          <Link to="/app/history">
            History <ArrowUpRight size={16} />
          </Link>
        </div>
        <div className="quick-grid">
          {prompts.map(([kind, title, copy, field]) => (
            <Link
              key={kind}
              className={'prompt-tile ' + kind}
              to={'/app/today?date=' + selected + '&prompt=' + field}
            >
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </div>
              <JournalArt kind={kind} />
            </Link>
          ))}
        </div>
      </section>
      <div className="home-lower">
        <section className="commitments">
          <div className="home-title">
            <h2>
              {selected === day
                ? 'Today’s commitments'
                : format(parseISO(selected), 'MMM d') + ' commitments'}
            </h2>
            <Link to="/app/journey/tasks" aria-label="Open all tasks">
              <ArrowUpRight />
            </Link>
          </div>
          {status.tasks === 'error' && (
            <p role="alert">
              Commitments could not be refreshed.{' '}
              <button className="back-link" onClick={() => refresh('tasks')}>
                Retry
              </button>
            </p>
          )}
          {!ready && status.tasks !== 'error' && (
            <p role="status">Loading commitments…</p>
          )}
          {ready && !commitments.length && (
            <p>
              No tasks scheduled for this day.{' '}
              <Link to="/app/journey">Plan your next step</Link>
            </p>
          )}
          {commitments.map((t) => (
            <div className="home-task" key={t.id}>
              <button
                disabled={pending.has(t.id)}
                aria-label={
                  (t.completion_date ? 'Reopen ' : 'Complete ') + t.title
                }
                onClick={() => toggle(t)}
              >
                {t.completion_date ? <Check /> : <Circle />}
              </button>
              <Link to={'/app/journey/goals/' + t.goal}>
                <strong>{t.title}</strong>
                <small>{deadlineLabel(t.deadline)}</small>
              </Link>
            </div>
          ))}
          {ready && (
            <small className="day-summary">
              {done} completed today
              {!loading &&
                !error &&
                ' · ' +
                  entries.length +
                  ' journal ' +
                  (entries.length === 1 ? 'entry' : 'entries')}
            </small>
          )}
        </section>
        <section className="deadlines">
          <div className="home-title">
            <h2>On the horizon</h2>
          </div>
          {ready &&
            upcoming.slice(0, 3).map((t) => (
              <Link
                className="deadline-item"
                key={t.id}
                to={'/app/journey/goals/' + t.goal}
              >
                <small>{deadlineLabel(t.deadline)}</small>
                <strong>{t.title}</strong>
              </Link>
            ))}
          {ready && !upcoming.length && <p>No upcoming deadlines.</p>}
          {ready && late.length > 0 && (
            <Link className="deadline-item" to="/app/journey/tasks">
              <strong>{late.length} overdue</strong>
              <small>Review the plan or choose a new deadline.</small>
            </Link>
          )}
          {!ready && <p>Deadline summary unavailable.</p>}
        </section>
      </div>
      <NotificationInvite />
    </div>
  )
}
