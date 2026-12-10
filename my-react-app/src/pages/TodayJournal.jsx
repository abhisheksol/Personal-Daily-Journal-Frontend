import { useCallback, useEffect, useMemo, useState } from 'react'
import { format, isValid, parseISO } from 'date-fns'
import { Save } from 'lucide-react'
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { motion } from 'motion/react'
import ReflectionField from '../components/journal/ReflectionField'
import MoodSelector from '../components/journal/MoodSelector'
import { Button } from '../components/ui/Button'
import { useJournal } from '../context/JournalContext'
import { localDateKey } from '../utils/journalUtils'
import { getApiError } from '../api/axiosClient'
import { useToast } from '../components/ui/Toast'
import { useGrowth } from '../context/GrowthContext'

import { Modal } from '../components/ui/Modal'

import { taskDay, overdue } from '../utils/taskTime'

import JournalArt from '../components/journal/JournalArt'

const FIELDS = [
  [
    'went_well',
    'What went well today?',
    'Celebrate your wins, no matter how small.',
    'What made you feel proud today?',
  ],
  [
    'best_moment',
    'Best moment of the day',
    'Remember something that made you smile.',
    'What was the most beautiful moment of your day?',
  ],
  [
    'learned_today',
    'What did I learn today?',
    'Capture knowledge, lessons, or new perspectives.',
    'What is one thing you learned today?',
  ],
  [
    'went_bad',
    'What didn’t go well?',
    'Reflect on challenges without judging yourself.',
    'What was difficult today?',
  ],
  [
    'improve_tomorrow',
    'What could I improve tomorrow?',
    'Choose one small action that can make tomorrow better.',
    'What is one thing you want to do differently?',
  ],
]
const blank = {
  went_well: '',
  best_moment: '',
  learned_today: '',
  went_bad: '',
  improve_tomorrow: '',
  mood: '',
}
const entryToForm = (entry) =>
  entry
    ? {
        ...blank,
        ...Object.fromEntries(
          Object.keys(blank).map((key) => [key, entry[key] || '']),
        ),
      }
    : { ...blank }

export default function TodayJournal() {
  const { entries, save, loading, error } = useJournal()
  const { tasks, status, now } = useGrowth()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const [destination, setDestination] = useState('')
  const prompt = Number(params.get('prompt'))
  useEffect(() => {
    if (prompt >= 1 && prompt <= FIELDS.length)
      document.getElementById('field-' + prompt)?.focus()
  }, [prompt, location.key, loading])
  const requestedDate = params.get('date')
  const parsedRequest =
    requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
      ? parseISO(requestedDate)
      : null
  const dateKey =
    parsedRequest && isValid(parsedRequest) ? requestedDate : localDateKey()
  const displayDate = parseISO(dateKey)
  const isToday = dateKey === localDateKey()
  const execution = tasks.filter((task) => taskDay(task.deadline) === dateKey)
  const existing = entries.find((entry) => entry.date === dateKey)
  const toast = useToast()
  const [form, setForm] = useState(blank)
  const [initial, setInitial] = useState(blank)
  const [saving, setSaving] = useState(false)
  const [moodError, setMoodError] = useState('')

  useEffect(() => {
    const data = entryToForm(existing)
    setForm(data)
    setInitial(data)
  }, [existing, dateKey])

  const dirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initial),
    [form, initial],
  )
  const completed =
    FIELDS.filter(([key]) => form[key].trim()).length + (form.mood ? 1 : 0)
  const progress = Math.round((completed / 6) * 100)
  const changeField = useCallback(
    (key, value) => setForm((current) => ({ ...current, [key]: value })),
    [],
  )
  const fieldHandlers = useMemo(
    () =>
      Object.fromEntries(
        FIELDS.map(([key]) => [key, (value) => changeField(key, value)]),
      ),
    [changeField],
  )
  const changeMood = useCallback((mood) => {
    setForm((current) => ({ ...current, mood }))
    setMoodError('')
  }, [])

  useEffect(() => {
    const warn = (event) => {
      if (dirty) {
        event.preventDefault()
        event.returnValue = ''
      }
    }
    const confirmNavigation = (event) => {
      if (!dirty || !(event.target instanceof Element)) return
      const anchor = event.target.closest('a[href]')
      if (!anchor || anchor.target === '_blank') return
      const next = new URL(anchor.href, window.location.href)
      const routeChanges =
        next.origin !== window.location.origin ||
        next.pathname !== location.pathname ||
        next.search !== location.search
      if (routeChanges) {
        event.preventDefault()
        event.stopPropagation()
        setDestination(next.href)
      }
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', confirmNavigation, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      document.removeEventListener('click', confirmNavigation, true)
    }
  }, [dirty, location.pathname, location.search])

  const submit = async (event) => {
    event.preventDefault()
    if (!form.mood) {
      setMoodError('Choose a mood for your day before saving.')
      return
    }
    setSaving(true)
    try {
      const saved = await save(existing, { ...form, date: dateKey })
      const data = entryToForm(saved)
      setForm(data)
      setInitial(data)
      toast('Another page of your story, safely kept.')
    } catch (error) {
      toast(getApiError(error, 'Your reflection could not be saved.'), 'error')
    } finally {
      setSaving(false)
    }
  }

  if (!existing && !dirty && (loading || error)) return <section className="page"><h1>Daily reflection</h1><p role="status">{loading ? 'Opening your journal…' : 'Your entry could not be checked.'}</p></section>
  return (
    <div className="page journal-page">
      <header className="writing-cover">
        <div>
          <span className="eyebrow">
            {format(displayDate, 'EEEE, d MMMM yyyy')}
          </span>
          <h1>{isToday ? 'Today’s reflection' : 'Daily reflection'}</h1>
          <Link className="back-link" to="/app/history">
            Journal history ↗
          </Link>
        </div>
        <JournalArt kind="book" />
      </header>
      {status.tasks === 'ready' &&
        (execution.length > 0 ||
          tasks.some((t) => taskDay(t.completion_date) === dateKey)) && (
          <section className="journal-execution">
            <div>
              <span className="eyebrow">Daily execution</span>
              <strong>
                {
                  tasks.filter((t) => taskDay(t.completion_date) === dateKey)
                    .length
                }{' '}
                completed
              </strong>
              <small>
                {execution.length} {execution.length === 1 ? 'task' : 'tasks'}{' '}
                due ·{' '}
                {
                  execution.filter(
                    (t) => !t.completion_date && overdue(t.deadline, now),
                  ).length
                }{' '}
                missed
              </small>
            </div>
            <div>
              <span className="eyebrow">Planned time</span>
              <strong>
                {execution.reduce(
                  (n, t) =>
                    n +
                    (Number(t.estimated_time?.split(':')[0]) || 0) * 60 +
                    (Number(t.estimated_time?.split(':')[1]) || 0),
                  0,
                )}{' '}
                min
              </strong>
              <small>Across tasks for this day</small>
            </div>
          </section>
        )}
      <div
        className="progress-wrap"
        aria-label={`Reflection ${progress}% complete`}
      >
        <div>
          <span>
            {progress === 100 ? 'Reflection complete' : 'Your reflection'}
          </span>
          <strong>{progress}%</strong>
        </div>
        <div className="progress-track">
          <motion.span animate={{ width: `${progress}%` }} />
        </div>
      </div>
      <form onSubmit={submit} className="journal-form">
        {FIELDS.map(([key, title, description, placeholder], index) => (
          <ReflectionField
            key={key}
            index={index + 1}
            title={title}
            description={description}
            placeholder={placeholder}
            value={form[key]}
            onChange={fieldHandlers[key]}
          />
        ))}
        <MoodSelector
          value={form.mood}
          onChange={changeMood}
          error={moodError}
        />
        <div className="save-panel">
          <div>
            <Save />
            <span>
              <strong>
                {existing ? 'Update this story' : 'Keep this day'}
              </strong>
              <small>Your reflection stays private to you.</small>
            </span>
          </div>
          <Button
            type="submit"
            loading={saving}
            disabled={!dirty && Boolean(existing)}
          >
            {saving
              ? 'Keeping your page…'
              : existing
                ? 'Save changes'
                : 'Save reflection'}
          </Button>
        </div>
      </form>
      <Modal
        open={Boolean(destination)}
        title="Leave this reflection?"
        confirmLabel="Discard and leave"
        onClose={() => setDestination('')}
        onConfirm={() => {
          const next = new URL(destination)
          setDestination('')
          if (next.origin === window.location.origin)
            navigate(next.pathname + next.search + next.hash)
          else window.location.assign(destination)
        }}
      >
        Your latest changes have not been saved.
      </Modal>
    </div>
  )
}
