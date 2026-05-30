<template>
  <div ref="chartEl" class="province-map" />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  provinceName: String,
  cities: { type: Array, default: () => [] }
})
const emit = defineEmits(['city-click'])
const chartEl = ref(null)
let chart = null

onMounted(async () => {
  try {
    const json = await import(`../assets/provinces/${props.provinceName}.json`)
    echarts.registerMap(props.provinceName, json.default)
  } catch (e) {
    console.warn(`Province map not found: ${props.provinceName}`)
    return
  }
  chart = echarts.init(chartEl.value)
  chart.on('click', params => {
    if (params.componentType === 'series') emit('city-click', params.name)
  })
  renderMap()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', resize)
})

watch(() => props.cities, renderMap, { deep: true })

function renderMap () {
  if (!chart) return

  const scatterData = props.cities
    .filter(c => c.longitude && c.latitude)
    .map(c => ({
      name: c.city_name,
      value: [c.longitude, c.latitude, c.visited ? 1 : 0],
      visited: c.visited
    }))

  chart.setOption({
    backgroundColor: 'transparent',
    geo: {
      map: props.provinceName,
      roam: true,
      label: { show: false },
      itemStyle: { areaColor: '#fce4ec', borderColor: '#fff', borderWidth: 1.5 },
      emphasis: { itemStyle: { areaColor: '#f48fb1' } }
    },
    series: scatterData.length ? [{
      type: 'scatter',
      coordinateSystem: 'geo',
      data: scatterData,
      symbolSize: (val) => val[2] ? 14 : 8,
      itemStyle: {
        color: (params) => params.data.visited ? '#e91e63' : '#ccc'
      },
      label: {
        show: true,
        formatter: '{b}',
        position: 'bottom',
        fontSize: 10,
        color: '#666'
      },
      emphasis: { scale: 1.4 }
    }] : []
  })

}

function resize () { chart?.resize() }
</script>

<style scoped>
.province-map { width: 100%; height: 100%; min-height: 400px; }
</style>
