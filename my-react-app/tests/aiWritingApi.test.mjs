import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AI_FIELDS, writingPayload, improveWriting } from '../src/api/aiWritingApi.js'
const form = Object.fromEntries(AI_FIELDS.map(key => [key, 'My private writing.']))

test('paragraph payload excludes every other section and unsupported fields', () => {
  const payload = writingPayload({...form, gratitude:'Private', mood:'Good'}, '2026-12-11', 'went_well')
  assert.equal(payload.best_moment, '')
  assert.equal(payload.gratitude, undefined)
  assert.equal(payload.date, '2026-12-11')
  assert.equal(payload.mood, 'Good')
  assert.throws(() => writingPayload({...form, went_well:'x'.repeat(5001)}, '2026-12-11'), /5,000/)
})

test('timeout, cancellation, malformed JSON and network errors leave no retries', async () => {
  const original = globalThis.fetch
  try {
    let count = 0
    globalThis.fetch = async (_url, options) => {
      count++
      assert.equal(options.credentials, 'omit')
      assert.equal(options.headers.Authorization, undefined)
      return new Promise((_resolve, reject) => {
        const abort = () => reject(new DOMException('Aborted', 'AbortError'))
        if(options.signal.aborted) abort()
        else options.signal.addEventListener('abort', abort, {once:true})
      })
    }
    await assert.rejects(improveWriting(form,{timeout:10}), /taking too long/)
    assert.equal(count, 1)
    const controller = new AbortController()
    const pending = improveWriting(form,{signal:controller.signal})
    controller.abort()
    await assert.rejects(pending, {name:'AbortError'})
    globalThis.fetch = async () => { throw new TypeError('Network failed') }
    await assert.rejects(improveWriting(form), /CORS/)
    globalThis.fetch = async () => ({ok:true,json:async()=>{throw new SyntaxError()}})
    await assert.rejects(improveWriting(form), /unreadable response/)
    globalThis.fetch = async () => ({ok:true,json:async()=>({...form,went_well:''})})
    await assert.rejects(improveWriting(form), /incomplete suggestion/)
    globalThis.fetch = async () => ({ok:true,json:async()=>({...form,date:'1999-01-01',mood:'AI mood',gratitude:'AI gratitude'})})
    assert.deepEqual(await improveWriting(form), form)
  } finally { globalThis.fetch = original }
})
