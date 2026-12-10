import { overdue, taskDay } from '../../utils/taskTime'
import { isDone } from '../../utils/growthUtils'
import { useState } from 'react'

export default function TaskCatalog({
  ordered,
  goals,
  taskGroups,
  today,
  now,
  taskRow,
  ready,
}) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [goalFilter, setGoalFilter] = useState('')
  const [groupFilter, setGroupFilter] = useState('')
  function matchesSchedule(task) {
    if (filter === 'All') return true
    if (filter === 'Completed') return isDone(task)
    if (isDone(task) || !task.deadline) return false
    if (filter === 'Today') return taskDay(task.deadline) === today
    return filter === 'Overdue' ? overdue(task.deadline, now) : !overdue(task.deadline, now)
  }
  const search = query.trim().toLowerCase()
  const catalog = ordered.filter(
    (task) =>
      (!goalFilter || String(task.goal) === goalFilter) &&
      (!groupFilter || String(task.task_group) === groupFilter) &&
      task.title.toLowerCase().includes(search) &&
      matchesSchedule(task),
  )
  return (
    <>
      <div className="journey-filters">
        <label>
          Search
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a task"
          />
        </label>
        <label>
          Show
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {['All', 'Today', 'Overdue', 'Upcoming', 'Completed'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Goal
          <select
            value={goalFilter}
            onChange={(e) => {
              setGoalFilter(e.target.value)
              setGroupFilter('')
            }}
          >
            <option value="">All goals</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Group
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
          >
            <option value="">All groups</option>
            {taskGroups
              .filter((g) => !goalFilter || String(g.goal) === goalFilter)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      {catalog.map(taskRow)}
      {ready && !catalog.length && <p>No tasks match this view.</p>}
    </>
  )
}
