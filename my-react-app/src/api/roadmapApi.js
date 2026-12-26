const baseUrl = (import.meta.env.VITE_AI_GRAMMAR_API_URL || 'https://ai-grammar-service.vercel.app').replace(/\/$/, '')

/** Parse untrusted roadmap text; the AI service returns data only and never writes tasks. */
export async function parseRoadmap(text, { signal, start_date, target_date, daily_hours } = {}) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 90000)
  const abort = () => controller.abort()
  signal?.addEventListener('abort', abort, { once: true })
  if (signal?.aborted) abort()
  try {
    const response = await fetch(`${baseUrl}/api/v1/roadmap/parse`, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ text, start_date, target_date, daily_hours }),
      signal: controller.signal,
    })
    if (!response.ok) {
      const errors = {
        422: 'Please provide roadmap text between 1 and 20,000 characters.',
        429: 'The AI service is busy. Try again later.',
        502: 'The AI returned an invalid roadmap. Try simplifying the text.',
        503: 'The AI model is unavailable right now. Try again later.',
        504: 'The AI model timed out. Try again.',
      }
      throw new Error(errors[response.status] || 'Could not analyze your roadmap. Please try again.')
    }
    const result = await response.json()
    if (!Array.isArray(result?.task_groups) || !result.task_groups.length || result.task_groups.some(group =>
      typeof group.title !== 'string' || typeof group.description !== 'string' ||
      !Array.isArray(group.tasks) || !group.tasks.length ||
      group.tasks.some(task => typeof task.title !== 'string')
    )) throw new Error('The AI returned an unexpected roadmap structure.')
    return result
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('The AI request was cancelled or timed out. Try again.')
    if (error instanceof TypeError) throw new Error('Could not connect to the AI service. Check your network and CORS settings.')
    throw error
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
