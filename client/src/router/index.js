import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  { path: '/', component: () => import('../views/LoginView.vue'), meta: { public: true } },
  { path: '/map', component: () => import('../views/MapView.vue') },
  { path: '/map/:code', component: () => import('../views/ProvinceView.vue') },
  { path: '/memories', component: () => import('../views/MemoryListView.vue') },
  { path: '/settings', component: () => import('../views/SettingsView.vue') }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (!to.meta.public && !auth.isLoggedIn) return '/'
})

export default router
