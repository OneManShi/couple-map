<template>
  <div ref="chartEl" class="china-map" />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  provinces: { type: Array, default: () => [] }
})
const emit = defineEmits(['province-click'])
const chartEl = ref(null)
let chart = null

onMounted(async () => {
  try {
    const chinaJson = await import('../assets/china.json')
    echarts.registerMap('china', chinaJson.default)
  } catch (e) {
    console.warn('China map JSON not found. Please add src/assets/china.json')
    return
  }
  chart = echarts.init(chartEl.value)
  renderMap()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', resize)
})

watch(() => props.provinces, renderMap, { deep: true })

function renderMap () {
  if (!chart) return
  chart.setOption({
    backgroundColor: 'transparent',
    series: [{
      type: 'map',
      map: 'china',
      roam: true,
      label: { show: false },
      emphasis: {
        label: { show: true, color: '#c2185b', fontSize: 12 },
        itemStyle: { areaColor: '#f48fb1' }
      },
      data: props.provinces.map(p => ({
        name: p.province_name,
        value: p.visited ? 1 : 0,
        itemStyle: {
          areaColor: p.visited ? '#f8bbd0' : '#f0f0f0',
          borderColor: '#fff',
          borderWidth: 1
        }
      }))
    }],
    visualMap: { show: false }
  })
  chart.on('click', params => emit('province-click', params.name))
}

function resize () { chart?.resize() }
</script>

<style scoped>
.china-map { width: 100%; height: 100%; min-height: 400px; }
</style>
