import assert from 'node:assert/strict'
import test from 'node:test'
import { deadlineOrder, deadlineState, fromIST, instant, istInput, overdue, taskDay } from '../src/utils/taskTime.js'

test('an IST midnight deadline round-trips through the previous UTC date', () => {
  const deadline = fromIST('2026-12-10', '00:15')
  assert.equal(deadline, '2026-12-09T18:45:00.000Z')
  assert.equal(istInput(instant(deadline)), '2026-12-10T00:15')
  assert.equal(taskDay(deadline), '2026-12-10')
})

test('equivalent API offsets sort together and become due at the same instant', () => {
  const deadline = '2026-12-10T00:15:00+05:30'
  const utc = '2026-12-09T18:45:00Z'
  assert.equal(deadlineOrder(deadline), deadlineOrder(utc))
  assert.equal(overdue(deadline, instant(utc) - 1), false)
  assert.equal(overdue(deadline, instant(utc)), true)
})

test('legacy whole-day tasks remain on their IST calendar day', () => {
  assert.equal(taskDay('2026-12-09'), '2026-12-09')
  assert.equal(overdue('2026-12-09', instant('2026-12-09T18:29:59Z')), false)
  assert.equal(overdue('2026-12-09', instant('2026-12-09T18:30:00Z')), true)
  assert.equal(taskDay(null), '')
  assert.equal(deadlineOrder(null), Infinity)
})

test('urgency is classified relative to IST and completion overrides overdue', () => {
  const now = instant('2026-12-26T12:00:00Z') // 17:30 IST
  assert.equal(deadlineState({ title: 'Done', completion_date: '2026-12-25T00:00:00Z', deadline: '2026-12-20T18:00:00Z' }, now), 'completed')
  assert.equal(deadlineState({ deadline: '2026-12-26T17:00:00+05:30' }, now), 'overdue')
  assert.equal(deadlineState({ deadline: '2026-12-26T19:00:00+05:30' }, now), 'today')
  assert.equal(deadlineState({ deadline: '2026-12-28T20:00:00+05:30' }, now), 'soon')
  assert.equal(deadlineState({ deadline: '2027-01-03T20:00:00+05:30' }, now), 'upcoming')
  assert.equal(deadlineState({ deadline: null }, now), 'unscheduled')
})
