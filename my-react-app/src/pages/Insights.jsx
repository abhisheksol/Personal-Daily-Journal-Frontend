import { useMemo } from 'react'
import { useAuth } from '../context/AuthContext'
import { useGrowth } from '../context/GrowthContext'
import { istInput } from '../utils/taskTime'
import ProductivityToday from '../components/productivity/ProductivityToday'
import { BarChart3, BookOpenText, Flame, Sparkles } from 'lucide-react'
import { format, parseISO, subMonths } from 'date-fns'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useJournal } from '../context/JournalContext'
import { calculateStats, sortEntries } from '../utils/journalUtils'
import { MOODS, moodMeta } from '../utils/moodUtils'
import MoodFace from '../components/journal/MoodFace'
export default function Insights() {
  const { entries, loading, error } = useJournal()
  const { user } = useAuth()
  const { now } = useGrowth()
  const day = istInput(now).slice(0, 10)
  const stats = calculateStats(entries)
  const moodData = MOODS.map((m) => ({
    name: m.label,
    mood: m.value,
    count: entries.filter((e) => e.mood === m.value).length,
    color: m.color,
  }))
  const trend = sortEntries(entries)
    .reverse()
    .slice(-30)
    .map((e) => ({
      date: format(parseISO(e.date), 'MMM d'),
      mood: MOODS.findIndex((m) => m.value === e.mood) + 1,
    }))
  const months = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => subMonths(new Date(), 5 - i)).map(
        (d) => ({
          name: format(d, 'MMM'),
          count: entries.filter((e) => e.date.startsWith(format(d, 'yyyy-MM')))
            .length,
        }),
      ),
    [entries],
  )
  const learnings = sortEntries(entries)
    .filter((e) => e.learned_today)
    .slice(0, 4)
  if (!entries.length && (loading || error))
    return (
      <section className="page">
        <h1>Insights</h1>
        <p role="status">
          {loading
            ? 'Loading your reflections…'
            : 'Your reflection data is unavailable.'}
        </p>
      </section>
    )
  return (
    <div className="page insights-page">
      <header className="page-header">
        <span className="eyebrow">Patterns, held gently</span>
        <h1>Your emotional landscape</h1>
        <p>A considered view of your daily progress, reflections, and patterns.</p>
      </header>
      <ProductivityToday userId={user?.id} day={day} variant="detailed" />
      <section className="insight-stats">
        {[
          [BookOpenText, 'Total reflections', stats.total],
          [Flame, 'Current rhythm', `${stats.currentStreak} days`],
          [Sparkles, 'Longest rhythm', `${stats.longestStreak} days`],
        ].map(([Icon, label, value]) => (
          <article key={label}>
            <Icon />
            <span>
              <small>{label}</small>
              <strong>{value}</strong>
            </span>
          </article>
        ))}
      </section>
      <div className="chart-grid">
        <section className="chart-card wide">
          <div className="chart-heading">
            <div>
              <span className="eyebrow">Writing rhythm</span>
              <h2>Six months of showing up</h2>
            </div>
            <BarChart3 />
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={months}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  width={24}
                />
                <Tooltip
                  cursor={{ fill: 'var(--surface-soft)' }}
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="var(--accent)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="chart-card">
          <div className="chart-heading">
            <div>
              <span className="eyebrow">Emotional weather</span>
              <h2>Mood distribution</h2>
            </div>
          </div>
          <div
            className="emotion-chart"
            aria-label="Share of reflections by mood"
          >
            {moodData.map((m) => {
              const percent = entries.length
                ? Math.round((m.count / entries.length) * 100)
                : 0
              return (
                <div key={m.name} className="emotion-column">
                  <div className="emotion-track">
                    <i style={{ height: percent + '%', background: m.color }} />
                    <strong>{percent}%</strong>
                  </div>
                  <MoodFace mood={m.mood} />
                  <small>{m.name}</small>
                </div>
              )
            })}
          </div>
        </section>
        <section className="chart-card wide">
          <div className="chart-heading">
            <div>
              <span className="eyebrow">Recent days</span>
              <h2>Your mood, without the gaps filled in</h2>
            </div>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border)"
                />
                <XAxis dataKey="date" axisLine={false} tickLine={false} />
                <YAxis
                  domain={[1, 4]}
                  ticks={[1, 2, 3, 4]}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => MOODS[v - 1]?.label}
                  width={55}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                  }}
                  formatter={(v) => [MOODS[v - 1]?.label, 'Mood']}
                />
                <Line
                  type="monotone"
                  dataKey="mood"
                  stroke="var(--accent)"
                  strokeWidth={3}
                  dot={{ fill: 'var(--accent)', r: 4 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="chart-card learning-card">
          <span className="eyebrow">Lessons you’ve kept</span>
          <h2>Learning history</h2>
          {learnings.length ? (
            learnings.map((e) => (
              <article key={e.id}>
                <span>{format(parseISO(e.date), 'MMM d')}</span>
                <p>{e.learned_today}</p>
                <i style={{ background: moodMeta(e.mood).color }} />
              </article>
            ))
          ) : (
            <p className="soft-copy">
              Your lessons will collect here as you write.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
