import { NotificationSettings } from '../components/notifications/Notifications'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Button } from '../components/ui/Button'
const choices = [
  ['light', 'Light'],
  ['dark', 'Dark'],
  ['system', 'System'],
]
export default function Settings() {
  const { user, logout } = useAuth(),
    { choice, setChoice } = useTheme()
  const name = user?.firstName || user?.username || 'Journaler'
  return (
    <div className="page settings-page">
      <header className="settings-account">
        <div className="avatar large">{name[0].toUpperCase()}</div>
        <div>
          <h1>Workspace settings</h1>
          <p>
            {name} · @{user?.username}
          </p>
        </div>
      </header>
      <section className="settings-card">
        <h2>Appearance</h2>
        <div className="theme-samples" role="group" aria-label="Color theme">
          {choices.map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={choice === value}
              onClick={() => setChoice(value)}
            >
              <span className={'theme-paper ' + value} aria-hidden="true">
                <i />
                <b />
              </span>
              {label}
            </button>
          ))}
        </div>
      </section>
      <NotificationSettings />
      <section className="settings-card">
        <h2>Privacy &amp; session</h2>
        <p>
          Your access token stays in memory. This browser session holds your
          refresh token.
        </p>
        <Button variant="secondary" onClick={logout}>
          Sign out of this journal
        </Button>
      </section>
    </div>
  )
}
