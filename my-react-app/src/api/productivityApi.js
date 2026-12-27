import api from './axiosClient'

// This is a separate read-only dashboard endpoint, not part of the growth CRUD API.
export const productivityApi = {
  today: async ({ signal } = {}) => {
    const { data } = await api.get('/dashboard/productive_sccore/', { signal })
    if (!Array.isArray(data)) {
      throw new Error('Unexpected productivity response')
    }
    return data
  },
}
