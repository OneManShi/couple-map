<template>
  <div class="panel" v-if="city">
    <div class="panel-header">
      <div class="city-name">
        <span class="dot" :class="{ visited: city.visited }" />
        {{ city.city_name }}
      </div>
      <button class="close-btn" @click="$emit('close')">✕</button>
    </div>

    <div class="tabs">
      <button :class="{ active: tab === 'memories' }" @click="tab = 'memories'">回忆</button>
      <button :class="{ active: tab === 'album' }" @click="tab = 'album'">相册</button>
    </div>

    <div v-if="tab === 'memories'" class="tab-content">
      <MemoryCard
        v-for="m in memories" :key="m.id"
        :memory="m"
        @edit="openForm(m)"
        @delete="deleteMemory(m)"
        @photo-click="p => previewPhoto = p.filename"
      />
      <div v-if="!memories.length" class="empty">还没有回忆，去留下第一条吧 ♥</div>
    </div>

    <div v-if="tab === 'album'" class="tab-content album-grid">
      <img
        v-for="p in allPhotos" :key="p.id"
        :src="`/uploads/${p.filename}`"
        class="album-img"
        @click="previewPhoto = p.filename"
      />
      <div v-if="allPhotos.length === 0" class="empty">还没有照片</div>
    </div>

    <button class="add-btn" @click="openForm(null)">+ 添加新回忆</button>

    <MemoryForm
      v-if="showForm"
      :city-id="city.id"
      :memory="editingMemory"
      @saved="onSaved"
      @cancel="showForm = false"
    />

    <div v-if="previewPhoto" class="photo-preview" @click="previewPhoto = null">
      <img :src="`/uploads/${previewPhoto}`" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import api from '../api'
import MemoryCard from './MemoryCard.vue'
import MemoryForm from './MemoryForm.vue'

const props = defineProps({ city: Object })
const emit = defineEmits(['close', 'city-visited'])
const tab = ref('memories')
const memories = ref([])
const showForm = ref(false)
const editingMemory = ref(null)
const previewPhoto = ref(null)

const allPhotos = computed(() => memories.value.flatMap(m => m.photos || []))

watch(() => props.city, async (city) => {
  if (!city) return
  tab.value = 'memories'
  await loadMemories()
}, { immediate: true })

async function loadMemories () {
  if (!props.city) return
  const res = await api.get(`/cities/${props.city.id}/memories`)
  memories.value = res.data
}

function openForm (memory) {
  editingMemory.value = memory
  showForm.value = true
}

async function onSaved () {
  showForm.value = false
  await loadMemories()
  emit('city-visited')
}

async function deleteMemory (memory) {
  if (!confirm('确定删除这条回忆吗？')) return
  await api.delete(`/memories/${memory.id}`)
  await loadMemories()
  emit('city-visited')
}
</script>

<style scoped>
.panel {
  position: absolute; right: 0; top: 0; bottom: 0; width: 300px;
  background: white; box-shadow: -4px 0 20px rgba(0,0,0,0.08);
  display: flex; flex-direction: column; z-index: 10; border-radius: 0 0 0 12px;
}
.panel-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 16px 0;
}
.city-name { font-size: 16px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.dot { width: 10px; height: 10px; border-radius: 50%; background: #ddd; flex-shrink: 0; }
.dot.visited { background: #e91e63; }
.close-btn { background: none; border: none; font-size: 18px; cursor: pointer; color: #aaa; padding: 4px; }
.close-btn:hover { color: #333; }
.tabs { display: flex; padding: 12px 16px 0; border-bottom: 1px solid #f5f5f5; }
.tabs button {
  flex: 1; padding: 8px; border: none; background: none; cursor: pointer;
  font-size: 13px; color: #aaa; border-bottom: 2px solid transparent; transition: all .15s;
  font-family: inherit;
}
.tabs button.active { color: #e91e63; border-bottom-color: #e91e63; }
.tab-content { flex: 1; overflow-y: auto; padding: 12px 16px; }
.empty { text-align: center; color: #ccc; font-size: 13px; padding: 24px 0; }
.album-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }
.album-img { width: 100%; aspect-ratio: 1; object-fit: cover; border-radius: 4px; cursor: pointer; }
.add-btn {
  margin: 12px 16px 16px; padding: 10px; background: #e91e63; color: white;
  border: none; border-radius: 10px; font-size: 14px; cursor: pointer; font-family: inherit;
}
.add-btn:hover { background: #c2185b; }
.photo-preview {
  position: fixed; inset: 0; background: rgba(0,0,0,0.9);
  display: flex; align-items: center; justify-content: center; z-index: 100; cursor: pointer;
}
.photo-preview img { max-width: 90vw; max-height: 90vh; border-radius: 8px; }
</style>
