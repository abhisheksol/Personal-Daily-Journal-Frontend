import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useInView } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { scenes } from './SceneRegistry'
import { instant } from '../../utils/taskTime'
import './motivation.css'

const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
function subscribeMotion(listener) {
  preference.addEventListener('change', listener)
  return () => preference.removeEventListener('change', listener)
}
export default function MotivationCard({ day, next, completed, now }) {
  const ref = useRef(null)
  const inView = useInView(ref)
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => preference.matches,
  )
  const [visible, setVisible] = useState(!document.hidden)
  const [paused, setPaused] = useState(false)
  const [choice, setChoice] = useState(null)
  const [clock, setClock] = useState(Date.now)
  const due = instant(next?.deadline)
  const daily =
    Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000) % scenes.length
  const selected = choice ?? (due > now && due - now <= 3600000 ? 3 : daily)
  const [Art, title, message, description] = scenes[selected]
  const active = visible && inView && !paused && !reduced
  useEffect(() => {
    const sync = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])
  useEffect(() => {
    if (selected !== 3 || !Number.isFinite(due) || !visible || !inView) return
    setClock(Date.now())
    const timer = setInterval(() => setClock(Date.now()), 30000)
    return () => clearInterval(timer)
  }, [selected, due, visible, inView])
  const minutes = Math.max(0, Math.ceil((due - clock) / 60000))
  return (
    <section
      ref={ref}
      className="motivation-card"
      aria-label="Daily perspective"
    >
      <div className="scene-meta">
        <span>Daily perspective</span>
        <div className="scene-buttons">
          <button
            aria-label="Previous scene"
            onClick={() =>
              setChoice((selected + scenes.length - 1) % scenes.length)
            }
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next scene"
            onClick={() => setChoice((selected + 1) % scenes.length)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <h2>{message}</h2>
      <svg
        key={selected}
        viewBox="0 0 480 220"
        className="story-art"
        data-playing={active}
        role="img"
        aria-label={description}
      >
        <Art />
      </svg>
      <footer>
        <div>
          <strong>{title}</strong>
          {selected === 1 && completed != null && (
            <small>{completed} commitments completed today</small>
          )}
          {selected === 3 && Number.isFinite(due) && (
            <small>
              {minutes > 0 ? minutes + ' min until ' : 'Due now · '}
              {next.title}
            </small>
          )}
        </div>
        {!reduced && (
          <button
            aria-label={paused ? 'Resume animation' : 'Pause animation'}
            aria-pressed={paused}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        )}
      </footer>
    </section>
  )
}
