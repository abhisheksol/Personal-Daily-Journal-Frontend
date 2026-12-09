export const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
export const isDone = (task) => Boolean(task.completion_date)
export const progressForGoal = (goal, tasks) => {
  if (goal.progress_type === 'NUMERIC') {
    const initial = Number(goal.initial_value), current = Number(goal.current_value), target = Number(goal.target_value)
    const span = target - initial
    return Number.isFinite(initial) && Number.isFinite(current) && Number.isFinite(target) && span !== 0 ? Math.max(0, Math.min(100, ((current - initial) / span) * 100)) : 0
  }
  const related = tasks.filter((task) => String(task.goal) === String(goal.id))
  return related.length ? related.filter(isDone).length / related.length * 100 : 0
}
export const durationLabel = (value = '') => { const [h='0',m='0'] = String(value).split(':'); return `${Number(h) ? `${Number(h)}h ` : ''}${Number(m) || 0}m` }
export const coverOf = (ambition) => ambition?.images?.find((image) => image.is_cover_image) || ambition?.images?.[0]
