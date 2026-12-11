import api from './axiosClient'
import { isValid, parseISO } from 'date-fns'
const requireId = (id) => { if (!/^\d+$/.test(String(id)) || !Number.isSafeInteger(Number(id)) || Number(id) < 1) throw new Error('A valid journal entry ID is required.'); return encodeURIComponent(id) }
const normalizeList = (data) => Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : []
// The requested primary key is authoritative even when the serializer omits it.
const withRequestedId = (data, id) => {
  if (!data || Array.isArray(data) || typeof data.date !== 'string' || !isValid(parseISO(data.date))) throw new Error('Invalid journal entry response')
  return { ...data, id: Number(id) }
}
export const journalApi = {
  async listAll() {
    let url = '/journal/daily-entries/'
    const entries = []
    do {
      const { data } = await api.get(url)
      entries.push(...normalizeList(data))
      url = Array.isArray(data) || !data || typeof data !== 'object' ? null : data.next || null
      if (url?.startsWith(import.meta.env.VITE_API_BASE_URL)) url = url.slice(import.meta.env.VITE_API_BASE_URL.length)
    } while (url)
    return entries
  },
  get: (id, options = {}) => api.get(`/journal/daily-entries/${requireId(id)}/`, options).then((r) => withRequestedId(r.data, id)),
  create: (payload) => api.post('/journal/daily-entries/', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/journal/daily-entries/${requireId(id)}/`, payload).then((r) => withRequestedId(r.data, id)),
  remove: (id) => api.delete(`/journal/daily-entries/${requireId(id)}/`),
}
