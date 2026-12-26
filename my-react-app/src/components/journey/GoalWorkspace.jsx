import { Link, useLocation } from 'react-router-dom'
import { Check, ChevronDown, Flag, Sparkles } from 'lucide-react'
import { progressForGoal, isDone } from '../../utils/growthUtils'
import { deadlineLabel } from '../../utils/taskTime'
import { readableStatus } from './AmbitionWorkspace'
import { cleanText } from './journeyPresentation'
import { Landscape, Traveller } from '../motivation/Artwork'

const base = '/app/journey'
const same = (a, b) => String(a) === String(b)
export function GoalProgress({ goal, tasks, ready }) {
  const numeric = goal.progress_type === 'NUMERIC'
  const percent = Math.round(progressForGoal(goal, tasks))
  if (!ready && !numeric) return <p>Task progress is unavailable until tasks load.</p>
  if (!numeric && !tasks.length) return <p>Add your first task to give this goal a next step.</p>
  return <div className="execution-progress">
    <div><strong>{percent}%</strong><span>{numeric ? 'toward your target' : `${tasks.filter(isDone).length} of ${tasks.length} tasks complete`}</span></div>
    <div className="execution-track" role="progressbar" aria-label="Goal progress" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${percent}%` }}/></div>
    {numeric && <dl className="numeric-values">{[['Initial', goal.initial_value], ['Current', goal.current_value], ['Target', goal.target_value]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Not set'} <small>{cleanText(goal.unit)}</small></dd></div>)}</dl>}
    {percent === 100 && <p className="achievement" role="status"><Check size={18}/> {numeric ? 'Target reached. Take a moment to celebrate.' : 'Every task complete. Look how far you have come.'}</p>}
  </div>
}

export default function GoalWorkspace({ goal, ambitions, tasks, groups, ready, add, edit, taskRow, importRoadmap }) {
  const location = useLocation()
  const connected = ambitions.filter(a => goal.ambition?.some(id => same(id, a.id)))
  const origin = connected.find(a => same(a.id, location.state?.ambitionId)) || (connected.length === 1 ? connected[0] : null)
  const ungrouped = tasks.filter(t => !t.task_group || (ready('taskGroups') && !groups.some(g => same(g.id, t.task_group))))
  return <div className="execution-workspace">
    <nav className="journey-breadcrumbs" aria-label="Journey breadcrumbs"><Link to={base}>My Journey</Link><span>/</span>{origin && <><Link to={`${base}/ambitions/${origin.id}`}>{origin.title}</Link><span>/</span></>}<span aria-current="page">{goal.title}</span></nav>
    <header className="execution-hero">
      <div><span className="eyebrow"><Flag size={15}/> Your next chapter</span><h1>{goal.title}</h1>{cleanText(goal.description) && <p>{cleanText(goal.description)}</p>}
        <div className="execution-chips"><span>{readableStatus(goal.status)}</span><span>{goal.progress_type === 'NUMERIC' ? 'Numeric target' : 'Task-based progress'}</span>{cleanText(goal.deadline) && <span>Deadline · {deadlineLabel(goal.deadline)}</span>}</div>
        <div className="connected-ambitions">{connected.length ? connected.map(a => <Link key={a.id} to={`${base}/ambitions/${a.id}`}>{a.title} ↗</Link>) : ready('ambitions') && <span>{goal.ambition?.length ? 'Connected ambition unavailable' : 'Independent goal'}</span>}</div>
        <div className="journey-actions">{add('tasks', { goal: goal.id }, 'Add task')}{add('taskGroups', { goal: goal.id }, 'Create task group')}<button type="button" className="button button-primary" onClick={importRoadmap}><Sparkles size={16}/> Import with AI</button></div>
      </div>
      <aside><span className="eyebrow">The progress you are making</span><GoalProgress goal={goal} tasks={tasks} ready={ready('tasks')}/></aside>
    </header>
    <div className="execution-layout"><div>
      <section className="execution-section"><div className="section-title"><h2>Task groups</h2><span className="eyebrow">Related steps, together</span></div>
        {ready('taskGroups') && !groups.length && <div className="workspace-empty"><h3>A little structure, when you need it</h3><p>Task groups are optional. Use them to organize related work, or add a task directly to this goal.</p>{add('taskGroups', { goal: goal.id }, 'Create task group')}</div>}
        {[...groups].sort((a,b) => a.position - b.position).map(group => {
          const related = tasks.filter(t => same(t.task_group, group.id))
          return <details className="execution-group" key={group.id} open><summary><span><strong>{group.title}</strong><small>{ready('tasks') ? related.length ? `${related.filter(isDone).length} of ${related.length} tasks complete` : 'Ready for your first task' : 'Loading tasks…'}</small></span><ChevronDown size={20}/><span className="sr-only">Expand or collapse task group</span></summary><div>
            {cleanText(group.description) && <p>{cleanText(group.description)}</p>}
            {related.map(taskRow)}{ready('tasks') && !related.length && <p>Add a small, concrete step to get this group moving.</p>}
            <div className="journey-actions">{add('tasks', { goal: goal.id, group: group.id }, 'Add task')}<button onClick={() => edit({kind:'taskGroups',record:group})}>Edit group</button><button onClick={() => edit({kind:'taskGroups',record:group,remove:true})}>Delete group</button></div>
          </div></details>
        })}
      </section>
      <section className="execution-section"><div className="section-title"><h2>Tasks without a group</h2>{add('tasks', { goal: goal.id }, 'Add task')}</div>{ungrouped.map(taskRow)}{ready('tasks') && !ungrouped.length && <p className="workspace-empty">A single step needs no group. Add tasks here whenever you are ready.</p>}</section>
    </div><aside className="execution-note ambition-encouragement"><svg viewBox="0 0 480 220" aria-hidden="true"><Landscape/><Traveller x={239} y={166} size={.8}/></svg><p>Small steps.<br/><em>Meaningful change.</em></p><small>{goal.progress_type === 'NUMERIC' ? 'Tasks support your practice. Your numeric values measure the target.' : 'Choose one manageable step and give it your attention.'}</small></aside></div>
  </div>
}
