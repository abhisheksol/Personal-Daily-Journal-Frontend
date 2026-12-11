import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ArrowUpRight } from 'lucide-react'
import { moodMeta } from '../../utils/moodUtils'
import { entryPreview, entryPath } from '../../utils/journalUtils'
import MoodFace from './MoodFace'
export default function JournalCard({ entry }) {
  const mood = moodMeta(entry.mood)
  return <article className="journal-card"><div className="journal-card-date"><span>{format(parseISO(entry.date), 'dd')}</span><small>{format(parseISO(entry.date), 'MMM yyyy')}</small></div><div className="journal-card-body"><div className="journal-card-meta" style={{ '--mood': mood.color }}><MoodFace mood={entry.mood}/> {mood.label}</div><p>{entryPreview(entry)}</p></div><Link to={entryPath(entry)} className="round-link" aria-label={`Open entry from ${entry.date}`}><ArrowUpRight /></Link></article>
}
