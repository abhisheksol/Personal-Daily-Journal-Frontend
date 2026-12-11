import { Link, useParams } from 'react-router-dom'
import useJournalEntry from '../hooks/useJournalEntry'
import TodayJournal from './TodayJournal'

export default function EditJournal() {
  const { id } = useParams()
  const { entry, loading, error, retry } = useJournalEntry(id)
  if (loading || error || !entry) return <section className="page"><Link className="back-link" to={`/app/entries/${encodeURIComponent(id)}`}>Back to reflection</Link><h1>Edit reflection</h1><p role={error ? 'alert' : 'status'}>{error || 'Opening your reflection…'}</p>{error && <button className="button button-secondary" onClick={retry}>Try again</button>}</section>
  return <TodayJournal key={id} editingEntry={entry} />
}
