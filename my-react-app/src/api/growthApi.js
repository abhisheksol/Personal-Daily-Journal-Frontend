import api from './axiosClient'

const collection = (path) => ({
  list: async () => { const { data } = await api.get(`/growth/${path}/`); return Array.isArray(data) ? data : [] },
  create: async (payload) => (await api.post(`/growth/${path}/`, payload)).data,
  get: async (id) => (await api.get(`/growth/${path}/${id}/`)).data,
  update: async (id, payload) => (await api.put(`/growth/${path}/${id}/`, payload)).data,
  patch: async (id, payload) => (await api.patch(`/growth/${path}/${id}/`, payload)).data,
  remove: async (id) => api.delete(`/growth/${path}/${id}/`),
})
export const growthApi = {
  ambitions: collection('ambitions'), goals: collection('goals'), taskGroups: collection('task-groups'), tasks: collection('tasks'),
  images: { create: async (payload) => (await api.post('/growth/ambitions/upload-image/', payload)).data, update: async (id, payload) => (await api.put(`/growth/ambitions/images/${id}/`, payload)).data, patch: async (id, payload) => (await api.patch(`/growth/ambitions/images/${id}/`, payload)).data, remove: async (id) => api.delete(`/growth/ambitions/images/${id}/`) },
}
