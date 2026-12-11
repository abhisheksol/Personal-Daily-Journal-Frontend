import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Compass, MoreHorizontal, Plus, Flag, Check, Bell } from 'lucide-react'
import { motion } from 'motion/react'
import { coverOf, isDone, progressForGoal } from '../../utils/growthUtils'
import { deadlineLabel } from '../../utils/taskTime'
import { Landscape, Traveller } from '../motivation/Artwork'
import Dialog from '../ui/Dialog'
import { growthApi } from '../../api/growthApi'
import { useToast } from '../ui/Toast'
import './workspace.css'
import { cleanText } from './journeyPresentation'

export const readableStatus = value => cleanText(value) ? cleanText(value).toLowerCase().replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()) : 'Not specified'
const same = (a,b) => String(a) === String(b)
export function Milestone({ goal, tasks, groups, ready, taskRow, add, ambitionId }) {
  const progress = Math.round(progressForGoal(goal,tasks))
  return <article className="milestone-card"><header><span className="milestone-icon"><Flag size={20}/></span><span className="milestone-status">{readableStatus(goal.status)}</span></header><Link className="milestone-title" to={'/app/journey/goals/'+goal.id} state={{ambitionId}}>{goal.title}</Link>{cleanText(goal.description) && <p>{cleanText(goal.description)}</p>}
    {(ready || goal.progress_type === 'NUMERIC') && <div className="milestone-progress"><svg viewBox="0 0 44 44" aria-label={`${progress}% complete`} role="img"><circle cx="22" cy="22" r="18"/><motion.circle cx="22" cy="22" r="18" pathLength="100" initial={{strokeDasharray:'0 100'}} animate={{strokeDasharray:`${progress} 100`}}/></svg><div><strong>{progress}%</strong><small>{goal.progress_type === 'NUMERIC' ? `${goal.current_value} / ${goal.target_value} ${cleanText(goal.unit)}` : tasks.length ? `${tasks.filter(isDone).length} of ${tasks.length} tasks complete` : 'Add your first task below'}</small></div></div>}
    {cleanText(goal.deadline) && <small>Deadline · {deadlineLabel(goal.deadline)}</small>}
    <details className="milestone-expand"><summary>Steps & task groups</summary>{groups.map(group=><details className="group-branch" key={group.id}><summary>{group.title}</summary>{tasks.filter(t=>same(t.task_group,group.id)).map(taskRow)}{add('tasks',{goal:goal.id,group:group.id},'Add task')}</details>)}{tasks.filter(t=>!t.task_group).map(taskRow)}<div className="journey-actions">{add('taskGroups',{goal:goal.id},'Add group')}{add('tasks',{goal:goal.id},'Add task')}</div></details>
  </article>
}
export default function AmbitionWorkspace({ ambition, goals, tasks, taskGroups, ready, edit, add, taskRow, refresh }) {
  const [preview,setPreview]=useState(null)
  const [busy,setBusy]=useState(false)
  const toast=useToast()
  const cover=coverOf(ambition)
  const relatedTasks=tasks.filter(t=>goals.some(g=>same(g.id,t.goal)))
  const date=ambition.achivement_date ? new Date(ambition.achivement_date) : null
  async function setCover(image) {
    if(busy)return
    setBusy(true)
    try { await growthApi.images.patch(image.id,{is_cover_image:true}); await refresh('ambitions');toast('Your vision has a new cover.') }
    catch { toast('Could not update the cover. Please try again.','error') }
    finally {setBusy(false)}
  }
  return <div className="ambition-workspace"><header className="ambition-hero">
    {cover?.image_url && <motion.img initial={{opacity:0}} animate={{opacity:1}} src={cover.image_url} alt=""/>}
    <div className="ambition-hero-content"><span className="eyebrow">Your north star</span><h1>{ambition.title}</h1><p>{cleanText(ambition.motivation) || cleanText(ambition.description) || 'A meaningful future begins with one small step.'}</p><div className="hero-chips"><span>{readableStatus(ambition.status)}</span><span><Bell size={13}/>{ambition.reminder_enabled?'Reminders on':'Reminders off'}</span>{date && !isNaN(date.getTime()) && <span>{date.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Kolkata'})}</span>}</div></div>
    <details className="ambition-menu"><summary aria-label="Ambition actions"><MoreHorizontal/></summary><div><button onClick={()=>edit({kind:'ambitions',record:ambition})}>Edit ambition</button><button onClick={()=>edit({kind:'ambitions',record:ambition,remove:true})}>Delete ambition</button></div></details>
  </header><div className="ambition-layout"><main><div className="milestone-heading"><div><span className="eyebrow">Make it happen</span><h2>Your milestones</h2></div>{add('goals',{ambition:ambition.id},'Add goal')}</div><div className="milestone-grid">{goals.map(g=><Milestone key={g.id} ambitionId={ambition.id} goal={g} tasks={tasks.filter(t=>same(t.goal,g.id))} groups={taskGroups.filter(group=>same(group.goal,g.id))} ready={ready('tasks')} taskRow={taskRow} add={add}/>)}</div>{ready('goals')&&!goals.length&&<p className="workspace-empty">Every ambition starts with one small milestone. Add your first goal.</p>}
    <div className="milestone-heading"><div><span className="eyebrow">Keep the feeling close</span><h2>Your vision board</h2></div></div><div className="vision-mosaic">{ambition.images?.map(im=><figure key={im.id}><button className="vision-preview" onClick={()=>setPreview(im)} aria-label={'Preview '+(im.caption||'vision image')}><img src={im.image_url} alt={im.caption||ambition.title} loading="lazy"/></button><figcaption>{im.caption || 'A glimpse of your future'}</figcaption><div className="vision-controls"><button disabled={busy||im.is_cover_image} onClick={()=>setCover(im)}>{im.is_cover_image?<><Check size={13}/> Cover</>:'Use as cover'}</button><button onClick={()=>edit({kind:'images',record:im})}>Edit</button><button onClick={()=>edit({kind:'images',record:im,remove:true})}>Remove</button></div></figure>)}<button className="vision-add" onClick={()=>edit({kind:'images',parent:{ambition:ambition.id,first:!ambition.images?.length}})}><Plus/><strong>Add a little inspiration</strong><small>A place, a feeling, a future.</small></button></div></main>
    <aside className="ambition-sidebar"><section className="journey-pulse"><Compass/><span className="eyebrow">The journey so far</span>{ready('goals')&&<div><strong>{goals.length}</strong><span>connected milestones</span></div>}{ready('tasks')&&ready('goals')&&<div><strong>{relatedTasks.filter(isDone).length}<small> / {relatedTasks.length}</small></strong><span>tasks completed</span></div>}</section>{cleanText(ambition.description)&&<section className="ambition-note"><span className="eyebrow">Your reason why</span><p>{cleanText(ambition.description)}</p></section>}<section className="ambition-encouragement"><svg viewBox="0 0 480 220" aria-hidden="true"><Landscape/><Traveller x={239} y={166} size={.8}/></svg><p>A little closer,<br/><em>one step at a time.</em></p></section></aside></div>
    {preview&&<Dialog title={preview.caption||'Your vision'} onClose={()=>setPreview(null)}><img className="vision-lightbox" src={preview.image_url} alt={preview.caption||ambition.title}/></Dialog>}
  </div>
}
