<template>
  <div class="page">
    <SideNav />
    <main class="main">
      <div class="page-header">
        <h2>📖 回忆记录</h2>
        <p class="subtitle">按时间从新到旧排列，共 {{ memories.length }} 条</p>
      </div>

      <div v-if="grouped.length === 0" class="empty">
        还没有回忆，去地图上留下第一条吧 ♥
      </div>

      <div v-for="group in grouped" :key="group.yearMonth" class="group">
        <div class="group-title">
          <span class="group-dot" />{{ group.label }}
        </div>
        <div class="memory-grid">
          <div v-for="m in group.items" :key="m.id" class="memory-item">
            <div class="cover-img">
              <img v-if="m.cover_photo" :src="`/uploads/${m.cover_photo}`" />
              <div v-else class="no-img">📷</div>
            </div>
            <div class="memory-info">
              <div class="city-row">
                <strong>{{ m.city_name }}</strong>
                <span class="date">{{ m.date }}</span>
              </div>
              <p class="content">{{ m.content }}</p>
              <button class="map-link" @click="goToCity(m)">↗ 回到地图</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import api from '../api'

const router = useRouter()
const memories = ref([])

onMounted(async () => {
  const res = await api.get('/memories')
  memories.value = res.data
})

const grouped = computed(() => {
  const map = new Map()
  for (const m of memories.value) {
    const ym = m.date.slice(0, 7)
    if (!map.has(ym)) map.set(ym, [])
    map.get(ym).push(m)
  }
  return Array.from(map.entries()).map(([ym, items]) => ({
    yearMonth: ym,
    label: `${ym.slice(0, 4)}年 ${parseInt(ym.slice(5))}月`,
    items
  }))
})

function goToCity (memory) {
  router.push(`/map/${memory.province_code}`)
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; padding: 24px; max-width: 900px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: #333; }
.subtitle { font-size: 13px; color: #aaa; margin-top: 4px; }
.empty { text-align: center; color: #ccc; padding: 60px 0; font-size: 14px; }
.group { margin-bottom: 28px; }
.group-title { display: flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 700; color: #e91e63; margin-bottom: 12px; }
.group-dot { width: 10px; height: 10px; border-radius: 50%; background: #e91e63; flex-shrink: 0; }
.memory-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr)); gap: 12px; }
.memory-item { background: white; border-radius: 12px; display: flex; gap: 12px; padding: 12px; box-shadow: 0 1px 4px rgba(0,0,0,0.04); }
.cover-img { width: 80px; height: 80px; flex-shrink: 0; border-radius: 8px; overflow: hidden; background: #fce4ec; display: flex; align-items: center; justify-content: center; }
.cover-img img { width: 100%; height: 100%; object-fit: cover; }
.no-img { font-size: 24px; }
.memory-info { flex: 1; min-width: 0; }
.city-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.city-row strong { font-size: 14px; color: #333; }
.date { font-size: 11px; color: #aaa; }
.content { font-size: 12px; color: #777; line-height: 1.6; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.map-link { background: none; border: none; color: #e91e63; font-size: 11px; cursor: pointer; padding: 4px 0; font-family: inherit; }
.map-link:hover { text-decoration: underline; }
</style>
