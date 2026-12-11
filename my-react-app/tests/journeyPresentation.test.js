import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cleanText, durationText } from '../src/components/journey/journeyPresentation.js'
import { progressForGoal } from '../src/utils/growthUtils.js'

test('journey labels omit missing values and express API durations naturally', () => {
  for (const value of [null, undefined, 'None', ' null ', 'undefined']) assert.equal(cleanText(value), '')
  assert.equal(cleanText(0), '0')
  assert.equal(durationText('01:00:00'), '1 hour')
  assert.equal(durationText('00:25:00'), '25 minutes')
  assert.equal(durationText('1 01:02:03'), '25 hours 2 minutes 3 seconds')
  assert.equal(durationText(null), '')
})
test('numeric progress uses initial and target values independently of tasks', () => {
  const goal = {id:1,progress_type:'NUMERIC',initial_value:80,current_value:75,target_value:70}
  assert.equal(progressForGoal(goal, [{goal:1,completion_date:'2026-12-11'}]), 50)
  assert.equal(progressForGoal({...goal,current_value:70}, []), 100)
  assert.equal(progressForGoal({...goal,current_value:90}, []), 0)
  assert.equal(progressForGoal({id:1,progress_type:'TASK_BASED'}, [{goal:1,completion_date:null},{goal:2,completion_date:'2026-12-11'}]), 0)
})
