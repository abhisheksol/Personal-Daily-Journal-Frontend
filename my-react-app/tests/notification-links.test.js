import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'

const source = readFileSync(new URL('../public/firebase-messaging-sw.js', import.meta.url), 'utf8')
const ambitionId = '98f74cbe-0c49-48ae-852f-a4210ff3c0af'

function worker() {
  const events = {}
  const notifications = []
  const opened = []
  vm.runInNewContext(source, {
    URL,
    importScripts() {},
    firebase: {
      initializeApp() {},
      messaging: () => ({ onBackgroundMessage(callback) { events.message = callback } }),
    },
    self: {
      addEventListener(name, callback) { events[name] = callback },
      registration: { showNotification(title, options) { notifications.push({ title, options }) } },
      clients: { matchAll: async () => [], openWindow: async path => opened.push(path) },
    },
  })
  return { events, notifications, opened }
}

test('one data-only notification opens its original ambition URL', async () => {
  const { events, notifications, opened } = worker()
  const data = { title: 'Your ambition', type: 'AMBITION', ambition_id: ambitionId }
  events.message({ data, messageId: 'test-message' })
  events.message({ data, notification: { title: data.title } })
  assert.equal(notifications.length, 1)
  let navigation
  events.notificationclick({
    notification: { data: notifications[0].options.data, close() {} },
    stopImmediatePropagation() {},
    waitUntil(work) { navigation = work },
  })
  await navigation
  assert.deepEqual(opened, ['/app/ambitions/' + ambitionId])
})
