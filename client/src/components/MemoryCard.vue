<template>
  <div class="memory-card">
    <div class="card-header">
      <span class="date">{{ memory.date }}</span>
      <div class="actions">
        <button class="btn-icon" @click="$emit('edit', memory)" title="编辑">✏</button>
        <button class="btn-icon btn-del" @click="$emit('delete', memory)" title="删除">🗑</button>
      </div>
    </div>
    <p class="content">{{ memory.content }}</p>
    <div class="photos" v-if="memory.photos?.length">
      <img
        v-for="p in memory.photos" :key="p.id"
        :src="`/uploads/${p.filename}`"
        class="thumb"
        @click="$emit('photo-click', p)"
      />
    </div>
  </div>
</template>

<script setup>
defineProps({ memory: Object })
defineEmits(['edit', 'delete', 'photo-click'])
</script>

<style scoped>
.memory-card { background: #fafafa; border-radius: 10px; padding: 12px; margin-bottom: 10px; }
.card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.date { font-size: 12px; color: #aaa; }
.actions { display: flex; gap: 4px; }
.btn-icon { background: none; border: none; cursor: pointer; font-size: 14px; padding: 2px 6px; border-radius: 4px; }
.btn-icon:hover { background: #f5f5f5; }
.btn-del:hover { background: #fff0f3; }
.content { font-size: 13px; color: #555; line-height: 1.6; margin-bottom: 8px; white-space: pre-wrap; }
.photos { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.thumb { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 6px; cursor: pointer; }
</style>
