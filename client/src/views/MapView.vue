<template>
  <div class="page">
    <SideNav />

    <main class="main">
      <div class="top-bar">
        <span class="visited-tag">♥ 已点亮 {{ stats?.visited_provinces || 0 }} / 34 省份</span>
        <span class="hint">点击省份查看城市</span>
      </div>
      <div class="map-area">
        <ChinaMap :provinces="provinces" @province-click="goProvince" />
        <div class="legend">
          <span><i class="dot visited" />已点亮</span>
          <span><i class="dot" />未点亮</span>
        </div>
      </div>
    </main>

    <aside class="sidebar">
      <div class="stat-block">
        <div class="stat-label">我们的进度</div>
        <div class="stat-row">
          <span>已点亮省份</span>
          <strong class="pink">{{ stats?.visited_provinces || 0 }}/34</strong>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: `${((stats?.visited_provinces||0)/34)*100}%` }" />
        </div>
        <div class="stat-row">
          <span>已去过城市</span>
          <strong class="pink">{{ stats?.visited_cities || 0 }}</strong>
        </div>
        <div class="stat-row">
          <span>共 {{ stats?.total_memories || 0 }} 条回忆</span>
        </div>
      </div>

      <div class="random-block" v-if="stats?.random_memory">
        <div class="stat-label">随机回忆</div>
        <div class="random-card" @click="goProvince(stats.random_memory.province_name)">
          <img v-if="stats.random_memory.cover_photo"
            :src="`/uploads/${stats.random_memory.cover_photo}`" class="random-img" />
          <div class="no-img-placeholder" v-else>📷</div>
          <div class="random-text">
            <strong>{{ stats.random_memory.city_name }}</strong>
            <span>{{ stats.random_memory.date }}</span>
            <p>{{ stats.random_memory.content?.slice(0, 40) }}{{ stats.random_memory.content?.length > 40 ? '...' : '' }}</p>
          </div>
        </div>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import ChinaMap from '../components/ChinaMap.vue'
import { useMapStore } from '../stores/map'
import api from '../api'

const router = useRouter()
const mapStore = useMapStore()
const provinces = ref([])

const stats = computed(() => mapStore.stats)

onMounted(async () => {
  const [provRes] = await Promise.all([
    api.get('/cities/provinces'),
    mapStore.fetchStats()
  ])
  provinces.value = provRes.data
})

function goProvince (provinceName) {
  const p = provinces.value.find(x => x.province_name === provinceName)
  if (p) router.push(`/map/${p.province_code}`)
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; display: flex; flex-direction: column; padding: 16px; gap: 12px; min-width: 0; }
.top-bar { display: flex; justify-content: space-between; align-items: center; }
.visited-tag { font-size: 13px; background: #fff0f3; color: #e91e63; padding: 4px 12px; border-radius: 20px; }
.hint { font-size: 12px; color: #aaa; }
.map-area { flex: 1; position: relative; min-height: 400px; }
.legend {
  position: absolute; bottom: 12px; left: 12px; background: white;
  padding: 6px 12px; border-radius: 8px; display: flex; gap: 12px; font-size: 11px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.08);
}
.dot { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; background: #f0f0f0; vertical-align: middle; }
.dot.visited { background: #f8bbd0; }
.sidebar { width: 200px; padding: 16px; display: flex; flex-direction: column; gap: 16px; flex-shrink: 0; }
.stat-block, .random-block { background: white; border-radius: 12px; padding: 14px; }
.stat-label { font-size: 11px; font-weight: 700; color: #aaa; text-transform: uppercase; margin-bottom: 10px; letter-spacing: 0.5px; }
.stat-row { display: flex; justify-content: space-between; font-size: 12px; color: #555; margin-bottom: 6px; }
.pink { color: #e91e63; }
.progress-bar { background: #f5f5f5; border-radius: 4px; height: 4px; margin-bottom: 8px; }
.progress-fill { background: #e91e63; border-radius: 4px; height: 100%; transition: width .5s; min-width: 2px; }
.random-card { cursor: pointer; }
.random-img { width: 100%; height: 80px; object-fit: cover; border-radius: 8px; margin-bottom: 8px; }
.no-img-placeholder { width: 100%; height: 80px; background: #fce4ec; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 24px; margin-bottom: 8px; }
.random-text { font-size: 11px; color: #555; }
.random-text strong { display: block; color: #333; margin-bottom: 2px; }
.random-text span { color: #aaa; font-size: 10px; }
.random-text p { margin-top: 4px; color: #777; line-height: 1.4; }
</style>
