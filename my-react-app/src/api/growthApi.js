import api from './axiosClient'

const collection = (path) => ({
  list: async () => {
    const rows = []
    const route = `/growth/${path}/`
    let next = route
    const seen = new Set()
    while (next) {
      if (seen.has(next)) throw new Error('Repeated growth collection page')
      seen.add(next)
      const { data } = await api.get(next)
      if (Array.isArray(data)) return rows.concat(data)
      if (!Array.isArray(data?.results))
        throw new Error('Unexpected growth collection response')
      rows.push(...data.results)
      next = data.next
        ? route + new URL(data.next, window.location.origin).search
        : null
    }
    return rows
  },
  create: async (payload) => (await api.post(`/growth/${path}/`, payload)).data,
})
const editable = (path) => ({
  ...collection(path),
  update: async (id, payload) =>
    (await api.put(`/growth/${path}/${id}/`, payload)).data,
  patch: async (id, payload) =>
    (await api.patch(`/growth/${path}/${id}/`, payload)).data,
  remove: async (id) => api.delete(`/growth/${path}/${id}/`),
})
export const growthApi = {
  ambitions: editable('ambitions'),
  goals: collection('goals'),
  taskGroups: editable('task-groups'),
  tasks: editable('tasks'),
  images: {
    create: async (payload) =>
      (await api.post('/growth/ambitions/upload-image/', payload)).data,
    update: async (id, payload) =>
      (await api.put(`/growth/ambitions/images/${id}/`, payload)).data,
    patch: async (id, payload) =>
      (await api.patch(`/growth/ambitions/images/${id}/`, payload)).data,
    remove: async (id) => api.delete(`/growth/ambitions/images/${id}/`),
  },
}
