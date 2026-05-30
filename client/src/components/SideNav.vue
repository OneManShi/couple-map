<template>
  <nav class="sidenav">
    <div class="brand">
      <span class="heart">♥</span>
      <div>
        <div class="brand-title">我们的地图</div>
        <div class="brand-sub">只属于两个人的回忆</div>
      </div>
    </div>

    <div class="menu">
      <router-link to="/map" class="menu-item" active-class="active">
        <span>🗺</span> 地图
      </router-link>
      <router-link to="/memories" class="menu-item" active-class="active">
        <span>📖</span> 回忆记录
      </router-link>
      <router-link to="/settings" class="menu-item" active-class="active">
        <span>⚙</span> 设置
      </router-link>
    </div>

    <div class="days-card" v-if="map.stats">
      <div class="days-label">在一起</div>
      <div class="days-number">{{ map.stats.days_together }}</div>
      <div class="days-unit">天</div>
    </div>
  </nav>
</template>

<script setup>
import { onMounted } from 'vue'
import { useMapStore } from '../stores/map'
const map = useMapStore()
onMounted(() => map.fetchStats())
</script>

<style scoped>
.sidenav {
  width: 160px; min-height: 100vh; background: white;
  border-right: 1px solid #f5f5f5; padding: 20px 12px;
  display: flex; flex-direction: column; gap: 8px; flex-shrink: 0;
}
.brand { display: flex; align-items: flex-start; gap: 8px; margin-bottom: 16px; }
.heart { color: #e91e63; font-size: 20px; }
.brand-title { font-size: 13px; font-weight: 700; color: #333; }
.brand-sub { font-size: 10px; color: #aaa; }
.menu { display: flex; flex-direction: column; gap: 4px; }
.menu-item {
  display: flex; align-items: center; gap: 8px;
  padding: 8px 10px; border-radius: 8px; font-size: 13px;
  color: #666; text-decoration: none; transition: all .15s;
}
.menu-item:hover { background: #fff0f3; color: #e91e63; }
.menu-item.active { background: #fff0f3; color: #e91e63; font-weight: 600; }
.days-card {
  margin-top: auto; background: #fff0f3; border-radius: 12px;
  padding: 12px; text-align: center;
}
.days-label { font-size: 11px; color: #e91e63; }
.days-number { font-size: 28px; font-weight: 700; color: #e91e63; line-height: 1; }
.days-unit { font-size: 11px; color: #e91e63; }
</style>
