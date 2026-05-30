<template>
  <div class="page">
    <SideNav />

    <main class="main">
      <div class="top-bar">
        <button class="back-btn" @click="router.push('/map')">← 返回</button>
        <span class="province-title">{{ provinceName }}</span>
        <span class="visited-tag" v-if="cities.length">
          ♥ {{ visitedCount }}/{{ cities.length }} 城市
        </span>
      </div>

      <div class="content-area">
        <ProvinceMap
          v-if="provinceName"
          :province-name="provinceName"
          :cities="cities"
          @city-click="openCity"
        />
        <CityPanel
          v-if="selectedCity"
          :city="selectedCity"
          @close="selectedCity = null"
          @city-visited="refreshCities"
        />
      </div>
    </main>

    <aside class="city-list">
      <div class="list-title">城市 <span class="city-count">{{ cities.length }}</span></div>
      <div
        v-for="city in cities" :key="city.id"
        class="city-item"
        :class="{ visited: city.visited, active: selectedCity?.id === city.id }"
        @click="openCity(city.city_name)"
      >
        <span class="city-dot" />
        <span class="city-text">{{ city.city_name }}</span>
        <span class="city-status">{{ city.visited ? '✓' : '' }}</span>
      </div>
    </aside>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import SideNav from '../components/SideNav.vue'
import ProvinceMap from '../components/ProvinceMap.vue'
import CityPanel from '../components/CityPanel.vue'
import api from '../api'

const route = useRoute()
const router = useRouter()
const provinceCode = route.params.code
const cities = ref([])
const selectedCity = ref(null)

const provinceName = computed(() => cities.value[0]?.province_name || '')
const visitedCount = computed(() => cities.value.filter(c => c.visited).length)

onMounted(loadCities)

async function loadCities () {
  const res = await api.get(`/cities/provinces/${provinceCode}`)
  cities.value = res.data
}

function openCity (cityName) {
  selectedCity.value = cities.value.find(c => c.city_name === cityName) || null
}

async function refreshCities () {
  await loadCities()
  if (selectedCity.value) {
    selectedCity.value = cities.value.find(c => c.id === selectedCity.value.id) || null
  }
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; display: flex; flex-direction: column; padding: 16px; gap: 12px; min-width: 0; }
.top-bar { display: flex; align-items: center; gap: 12px; }
.back-btn { background: none; border: none; font-size: 13px; color: #aaa; cursor: pointer; padding: 4px 8px; border-radius: 6px; }
.back-btn:hover { background: #f5f5f5; color: #e91e63; }
.province-title { font-size: 18px; font-weight: 700; color: #333; }
.visited-tag { font-size: 12px; background: #fff0f3; color: #e91e63; padding: 4px 12px; border-radius: 20px; }
.content-area { flex: 1; position: relative; min-height: 400px; }
.city-list { width: 160px; padding: 16px 12px; overflow-y: auto; flex-shrink: 0; }
.list-title { font-size: 11px; font-weight: 700; color: #aaa; margin-bottom: 10px; }
.city-count { font-weight: 400; }
.city-item {
  display: flex; align-items: center; gap: 6px; padding: 7px 8px;
  border-radius: 8px; cursor: pointer; font-size: 12px; color: #777;
}
.city-item:hover { background: #fff0f3; }
.city-item.active { background: #fff0f3; color: #e91e63; }
.city-item.visited .city-dot { background: #e91e63; }
.city-item.visited .city-text { color: #e91e63; }
.city-dot { width: 7px; height: 7px; border-radius: 50%; background: #ddd; flex-shrink: 0; }
.city-status { margin-left: auto; font-size: 10px; color: #e91e63; }
</style>
