export const AI_FIELDS = ['went_well', 'best_moment', 'learned_today', 'went_bad', 'improve_tomorrow']
const baseUrl = (import.meta.env?.VITE_AI_GRAMMAR_API_URL || 'https://ai-grammar-service.vercel.app').replace(/\/$/, '')
const configuredTimeout = Number(import.meta.env?.VITE_AI_GRAMMAR_TIMEOUT_MS)
export const AI_TIMEOUT = configuredTimeout > 0 ? configuredTimeout : 60000

export function writingPayload(form, date, field) {
  const payload = { date, mood: form.mood || '' }
  for (const key of AI_FIELDS) {
    payload[key] = !field || key === field ? form[key] || '' : ''
    if ([...payload[key]].length > 5000) throw new Error('AI can polish up to 5,000 characters per section. Shorten this section before trying again; your writing is unchanged.')
  }
  return payload
}

// Deliberately independent of the authenticated Django Axios client.
export async function improveWriting(payload, { signal, timeout = AI_TIMEOUT } = {}) {
  const controller = new AbortController()
  let timedOut = false
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  if (signal?.aborted) abort()
  const timer = setTimeout(() => { timedOut = true; controller.abort() }, timeout)
  try {
    const response = await fetch(`${baseUrl}/api/v1/journal/improve`, {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal,
    })
    if (!response.ok) {
      const messages = { 429: 'The writing assistant is busy. Please try again later.', 422: 'The AI service could not process these fields. Check their length and date.', 500: 'The AI model is temporarily unavailable. Your writing is safe.', 502: 'The AI model is temporarily unavailable. Please try later.', 503: 'The free AI model is unavailable right now. Please try later.' }
      throw new Error(messages[response.status] || 'The writing assistant could not respond. Please try again later.')
    }
    let data
    try { data = await response.json() } catch { throw new Error('The assistant returned an unreadable response. Your writing is unchanged.') }
    if (!data || AI_FIELDS.some(key => typeof data[key] !== 'string' || [...data[key]].length > 5000 || (payload[key].trim() && !data[key].trim())))
      throw new Error('The assistant returned an incomplete suggestion. Your writing is unchanged.')
    return Object.fromEntries(AI_FIELDS.map(key => [key, data[key]]))
  } catch (error) {
    if (timedOut) throw new Error('This is taking too long. Your writing is unchanged. You can try again.')
    if (error.name === 'AbortError') throw error
    if (error instanceof TypeError) throw new Error('Could not reach the writing assistant. Check your connection. Browser access may also require CORS configuration on the AI service.')
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}
