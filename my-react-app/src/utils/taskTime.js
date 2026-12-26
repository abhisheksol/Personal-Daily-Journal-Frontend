const dateOnly = /^\d{4}-\d{2}-\d{2}$/
const offset = 330 * 60_000
const formatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric',
  hour: 'numeric', minute: '2-digit', hour12: true,
})

export function instant(value) {
  if (!value || dateOnly.test(value)) return NaN
  // The service stores UTC. Interpret an offset-less API timestamp as UTC too.
  return Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value) ? value : value + 'Z')
}

export function istInput(ms) {
  return new Date(ms + offset).toISOString().slice(0, 16)
}

export function taskDay(value) {
  if (dateOnly.test(value)) return value
  const ms = instant(value)
  return Number.isFinite(ms) ? istInput(ms).slice(0, 10) : ''
}

export function fromIST(day, time) {
  return new Date(day + 'T' + time + ':00+05:30').toISOString()
}

export function deadlineLabel(value) {
  const ms = instant(value)
  return Number.isFinite(ms) ? formatter.format(ms) + ' IST' : value || ''
}

export function overdue(value, now) {
  if (!value) return false
  return dateOnly.test(value) ? value < istInput(now).slice(0, 10) : instant(value) <= now
}

export function deadlineState(task, now = Date.now()) {
  if (task.completion_date || task.status === 'COMPLETED') return 'completed'
  if (!task.deadline) return 'unscheduled'
  const due = deadlineOrder(task.deadline)
  if (!Number.isFinite(due)) return 'unscheduled'
  if (due <= now) return 'overdue'
  if (istInput(due).slice(0, 10) === istInput(now).slice(0, 10)) return 'today'
  if (due - now <= 3 * 86400000) return 'soon'
  return 'upcoming'
}

export function deadlineOrder(value) {
  if (dateOnly.test(value)) return Date.parse(value + 'T23:59:59.999+05:30')
  return Number.isFinite(instant(value)) ? instant(value) : Infinity
}
