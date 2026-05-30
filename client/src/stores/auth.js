import { defineStore } from 'pinia'
import api from '../api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    initialized: null  // null=unknown, true/false
  }),
  getters: {
    isLoggedIn: s => !!s.token
  },
  actions: {
    async checkInitialized () {
      const res = await api.get('/config/status')
      this.initialized = res.data.initialized
      return this.initialized
    },
    async login (password) {
      const res = await api.post('/auth/login', { password })
      this.token = res.data.token
      localStorage.setItem('token', this.token)
    },
    async init (payload) {
      const res = await api.post('/auth/init', payload)
      this.token = res.data.token
      this.initialized = true
      localStorage.setItem('token', this.token)
    },
    logout () {
      this.token = null
      localStorage.removeItem('token')
    }
  }
})
