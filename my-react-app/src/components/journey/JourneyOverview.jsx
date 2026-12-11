import { Link } from 'react-router-dom'
import { ChevronDown, ArrowUpRight, Compass } from 'lucide-react'
import { coverOf, isDone, progressForGoal } from '../../utils/growthUtils'
import { deadlineLabel, deadlineOrder, taskDay } from '../../utils/taskTime'
import { Landscape, Traveller } from '../motivation/Artwork'
import { cleanText } from './journeyPresentation'
import { readableStatus } from './AmbitionWorkspace'

const base = '/app/journey'
const same = (a,b) => String(a) === String(b)
function GoalPreview({ goal, tasks, ready, ambitionId }) {
  const related = tasks.filter(t => same(t.goal, goal.id))
  const numeric = goal.progress_type === 'NUMERIC'
  return <Link className="overview-goal" to={`${base}/goals/${goal.id}`} state={{ ambitionId }}><div><strong>{goal.title}</strong><ArrowUpRight size={17}/></div><small>{numeric ? `${goal.current_value ?? 'Not set'} / ${goal.target_value ?? 'Not set'} ${cleanText(goal.unit)}` : ready ? related.length ? `${related.filter(isDone).length} of ${related.length} tasks complete` : 'Add your first task →' : 'Loading progress…'}</small>{(numeric || (ready && related.length > 0)) && <div className="execution-track"><span style={{width:`${progressForGoal(goal, related)}%`}}/></div>}</Link>
}
export default function JourneyOverview({ ambitions, goals, tasks, ready, today, due, add, taskRow }) {
  const independent = goals.filter(g => !g.ambition?.length)
  const upcoming = [...tasks.filter(t => !isDone(t) && taskDay(t.deadline) > today).map(t => ({...t, type:'Task', to:`${base}/goals/${t.goal}`})), ...goals.filter(g => cleanText(g.deadline) && taskDay(g.deadline) >= today && !['COMPLETED','CANCELLED'].includes(g.status)).map(g => ({...g, type:'Goal', to:`${base}/goals/${g.id}`}))].sort((a,b) => deadlineOrder(a.deadline)-deadlineOrder(b.deadline)).slice(0,5)
  return <>
    <div className="overview-stats" aria-label="Journey summary">{[[ready('ambitions') ? ambitions.length : '—','ambitions'],[ready('goals') ? goals.length : '—','goals'],[ready('tasks') ? tasks.filter(isDone).length : '—','tasks completed'],[ready('tasks') ? due.length : '—',"commitments today"]].map(([value,label]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
    <div className="overview-layout"><div>
      <section><div className="section-title"><div><span className="eyebrow">The bigger picture</span><h2>Your ambitions</h2></div><Link to={`${base}/goals`}>All goals <ArrowUpRight size={16}/></Link></div>
        <div className="vision-grid">{ambitions.map(a => {
          const related = goals.filter(g => g.ambition?.some(id => same(id,a.id)))
          return <article className="vision-card overview-ambition" key={a.id}><Link className="vision-art" to={`${base}/ambitions/${a.id}`}>
            {coverOf(a)?.image_url ? <img src={coverOf(a).image_url} alt={cleanText(coverOf(a).caption)} loading="lazy"/> : <svg className="overview-landscape" viewBox="0 0 480 220" aria-hidden="true"><Landscape/><Traveller x={239} y={166} size={.8}/></svg>}
            <div><small>{readableStatus(a.status)}</small><h3>{a.title}</h3></div></Link>
            <div className="vision-body"><p>{cleanText(a.motivation) || cleanText(a.description) || 'Give your vision a next step, one goal at a time.'}</p>
              {ready('goals') && <details className="overview-preview"><summary><span>{related.length} connected {related.length === 1 ? 'goal' : 'goals'}</span><ChevronDown size={18}/><span className="sr-only">Expand or collapse goal previews</span></summary>{related.slice(0,3).map(g => <GoalPreview key={g.id} goal={g} tasks={tasks} ready={ready('tasks')} ambitionId={a.id}/>)}{related.length > 3 && <Link className="back-link" to={`${base}/ambitions/${a.id}`}>View all {related.length} goals →</Link>}{!related.length && <p>Your first goal turns this vision into a plan.</p>}</details>}
              <div className="overview-card-actions">{add('goals',{ambition:a.id},'Add goal')}<Link to={`${base}/ambitions/${a.id}`}>Explore <ArrowUpRight size={16}/></Link></div>
            </div></article>
        })}</div>
        {ready('ambitions') && !ambitions.length && <div className="workspace-empty"><Compass/><h3>What would you love to work toward?</h3><p>Create an ambition and give your next chapter a direction.</p>{add('ambitions',{},'Add ambition')}</div>}
      </section>
      <section className="independent-section"><div className="section-title"><div><span className="eyebrow">Room for your own direction</span><h2>Independent goals</h2></div></div>{independent.map(g => <GoalPreview key={g.id} goal={g} tasks={tasks} ready={ready('tasks')}/>)}{ready('goals') && !independent.length && <p>Goals with no connected ambition will appear here.</p>}</section>
    </div><aside className="overview-agenda">
      <section id="today-focus" className="agenda-section"><span className="eyebrow">One day at a time</span><div className="section-title"><h2>Today’s commitments</h2></div><small>Deadlines in India Standard Time</small>{due.slice(0,4).map(taskRow)}{ready('tasks') && !due.length && <p>Your list is clear today. Make space for a small step that matters.</p>}<Link className="back-link" to={`${base}/tasks`}>{due.length > 4 ? `View all ${due.length} commitments` : 'View all tasks'} <ArrowUpRight size={16}/></Link></section>
      <section className="agenda-section"><span className="eyebrow">On the horizon</span><h2>Upcoming deadlines</h2>{upcoming.map(item => <Link className="upcoming-item" key={`${item.type}-${item.id}`} to={item.to}><small>{item.type} deadline · {deadlineLabel(item.deadline)}</small><strong>{item.title}</strong></Link>)}{ready('tasks') && ready('goals') && !upcoming.length && <p>No upcoming deadlines. A little breathing room.</p>}</section>
      <section className="ambition-encouragement"><svg viewBox="0 0 480 220" aria-hidden="true"><Landscape/><Traveller x={239} y={166} size={.8}/></svg><p>{due.length ? 'One thoughtful step,' : 'Make room to grow,'}<br/><em>at your own pace.</em></p></section>
    </aside></div>
  </>
}
