import { useJournal } from '../context/JournalContext'
import JournalCalendar from '../components/journal/JournalCalendar'
import { useGrowth } from '../context/GrowthContext'
export default function CalendarPage() {
  const { entries, loading, error } = useJournal()
  const { tasks, status, refresh, now } = useGrowth()
  return (
    <div className="page">
      <header className="page-header">
        <span className="eyebrow">Days remembered and planned</span>
        <h1>Your calendar</h1>
        <p>Journal entries and the work that moves your intentions forward.</p>
      </header>
      {status.tasks === 'error' && (
        <div className="collection-error" role="alert">
          Task dates could not be refreshed.
          <button onClick={() => refresh('tasks')}>Retry tasks</button>
        </div>
      )}
      <JournalCalendar
        journalReady={!loading && !error}
        entries={entries}
        tasks={tasks}
        now={now}
        tasksReady={status.tasks === 'ready'}
      />
    </div>
  )
}
