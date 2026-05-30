import { defineStore } from 'pinia'
import api from '../api'

export const useMapStore = defineStore('map', {
  state: () => ({
    stats: null,
    config: null
  }),
  actions: {
    async fetchStats () {
      const res = await api.get('/config/stats')
      this.stats = res.data
      this.config = res.data.config
    }
  }
})
