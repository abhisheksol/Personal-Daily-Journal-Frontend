import { useJournal } from '../context/JournalContext'
import JournalCalendar from '../components/journal/JournalCalendar'
import { useGrowth } from '../context/GrowthContext'
export default function CalendarPage() { const { entries } = useJournal(); const { tasks } = useGrowth(); return <div className="page"><header className="page-header"><span className="eyebrow">Days remembered and planned</span><h1>Your life, <em>at a glance.</em></h1><p>Journal entries and the work that moves your intentions forward.</p></header><JournalCalendar entries={entries} tasks={tasks} /></div> }
