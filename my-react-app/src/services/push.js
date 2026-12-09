import api from '../api/axiosClient'
const ownerKey = 'journal.push.owner'
let pending = Promise.resolve()
function serialize(work) {
  const run = () => navigator.locks ? navigator.locks.request('journal-push', work) : work()
  pending = pending.then(run, run)
  return pending
}
let sdk
async function messaging() {
  const [{ getApps, initializeApp }, { getMessaging }] = await Promise.all([import('firebase/app'), import('firebase/messaging')])
  const env = import.meta.env
  return getMessaging(getApps()[0] || initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY, projectId: env.VITE_FIREBASE_PROJECT_ID,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN, storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    appId: env.VITE_FIREBASE_APP_ID, messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  }))
}
export async function supported() {
  return window.isSecureContext && (await import('firebase/messaging')).isSupported()
}
export function deviceName() {
  const ua = navigator.userAgent
  const browser = [['Edg','Edge'],['Firefox','Firefox'],['Chrome','Chrome'],['Safari','Safari']].find(([s]) => ua.includes(s))?.[1] || 'Browser'
  const os = ['Android','iPhone','iPad','Windows','Mac','Linux'].find(s => ua.includes(s))
  return os ? browser + ' on ' + os : browser
}
async function discard() {
  const { deleteToken } = await import('firebase/messaging')
  sdk ||= await messaging()
  try { await deleteToken(sdk) }
  finally {
    const worker = await navigator.serviceWorker.getRegistration('/')
    if (worker?.active?.scriptURL.endsWith('/firebase-messaging-sw.js')) {
      const sub = await worker.pushManager.getSubscription()
      if (sub && !await sub.unsubscribe()) throw Error('unsubscribe')
      for (const notice of await worker.getNotifications()) notice.close()
    }
  }
  localStorage.removeItem(ownerKey)
}
export function disconnectPush(owner) {
  return serialize(async () => { if (owner && localStorage.getItem(ownerKey) === owner) await discard() })
}
export function registerPush(owner, signal) {
  return serialize(async () => {
    signal.throwIfAborted()
    const previous = localStorage.getItem(ownerKey)
    if (previous && previous !== owner) await discard()
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { updateViaCache: 'none' })
    await navigator.serviceWorker.ready
    sdk ||= await messaging()
    const { getToken } = await import('firebase/messaging')
    localStorage.setItem(ownerKey, owner)
    const token = await getToken(sdk, { vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY, serviceWorkerRegistration: registration })
    signal.throwIfAborted()
    if (!token) throw Error('token unavailable')
    await api.post('/notifications/devices/register/', { platform: 'WEB', device_name: deviceName(), fcm_token: token }, { signal, timeout: 15000 })
  })
}
export async function listen(owner, callback) {
  const { onMessage } = await import('firebase/messaging')
  return onMessage(await messaging(), payload => {
    if (localStorage.getItem(ownerKey) === owner) callback(payload)
  })
}
export const ambitionPath = id => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? '/app/ambitions/' + id : null

