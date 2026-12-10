import { Link } from 'react-router-dom'
import { ArrowUpRight, BookHeart } from 'lucide-react'
import { Landscape, Traveller } from '../components/motivation/Artwork'
import JournalArt from '../components/journal/JournalArt'
import './landing.css'

const moments = [
  ['sun', 'Make a plan', 'Choose one commitment that moves a goal forward.'],
  [
    'sprout',
    'See your progress',
    'Follow the tasks and milestones connected to each ambition.',
  ],
  [
    'book',
    'Keep a reflection',
    'Write down what went well, what was difficult, and what you learned.',
  ],
]
export default function Landing() {
  return (
    <div className="front-page">
      <header className="front-nav">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <BookHeart />
          </span>
          <strong>Daily Journal</strong>
        </Link>
        <Link className="button button-secondary" to="/login">
          Sign in
        </Link>
      </header>
      <main>
        <section className="front-cover" id="ritual">
          <div>
            <h1>
              A place for your days.
              <br />
              <em>A path for your dreams.</em>
            </h1>
            <p>
              Bring your ambitions, daily commitments, and personal reflections
              together in one private journal.
            </p>
            <Link className="button button-primary" to="/register">
              Start your journal <ArrowUpRight size={18} />
            </Link>
          </div>
          <figure>
            <svg
              viewBox="0 0 480 220"
              role="img"
              aria-label="Two travellers walking through a green valley under the afternoon sun"
            >
              <Landscape />
              <Traveller x={216} y={174} size={1.18} />
              <Traveller x={277} y={165} size={0.74} coat="#caa8c1" />
            </svg>
          </figure>
        </section>
        <section
          className="front-moments"
          id="inside"
          aria-label="Inside your journal"
        >
          {moments.map(([kind, title, description]) => (
            <article key={kind} className={'front-' + kind}>
              <JournalArt kind={kind} />
              <h2>{title}</h2>
              <p>{description}</p>
            </article>
          ))}
        </section>
      </main>
      <footer>
        <span>Daily Journal</span>
        <Link to="/register">
          Create an account <ArrowUpRight size={16} />
        </Link>
      </footer>
    </div>
  )
}
