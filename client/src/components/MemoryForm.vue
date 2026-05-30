<template>
  <div class="form-overlay" @click.self="$emit('cancel')">
    <div class="form-card">
      <div class="form-header">
        <h3>{{ memory ? '编辑回忆' : '添加新回忆' }}</h3>
        <button class="close-btn" @click="$emit('cancel')">✕</button>
      </div>

      <div class="form-body">
        <label class="field-label">日期</label>
        <input type="date" v-model="form.date" class="input-field" />

        <label class="field-label">回忆</label>
        <textarea v-model="form.content" class="textarea-field" rows="4" placeholder="写下这次旅程的故事..." />

        <label class="field-label">照片（最多 9 张，单张限 10MB）</label>
        <PhotoUpload ref="photoUploadRef" :existing-photos="existingPhotos" />
      </div>

      <div class="form-footer">
        <button class="btn-cancel" @click="$emit('cancel')">取消</button>
        <button class="btn-save" :disabled="saving || !form.date" @click="save">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import api from '../api'
import PhotoUpload from './PhotoUpload.vue'

const props = defineProps({
  cityId: Number,
  memory: Object
})
const emit = defineEmits(['saved', 'cancel'])

const today = new Date().toISOString().slice(0, 10)
const form = ref({
  date: props.memory?.date || today,
  content: props.memory?.content || ''
})
const existingPhotos = computed(() => props.memory?.photos || [])
const photoUploadRef = ref(null)
const saving = ref(false)

async function save () {
  if (!form.value.date) return
  saving.value = true
  try {
    let memoryId = props.memory?.id

    if (memoryId) {
      await api.put(`/memories/${memoryId}`, form.value)
    } else {
      const res = await api.post('/memories', { city_id: props.cityId, ...form.value })
      memoryId = res.data.id
    }

    const items = photoUploadRef.value?.items || []
    const newFiles = items.filter(i => i.file)
    if (newFiles.length) {
      const fd = new FormData()
      fd.append('memory_id', memoryId)
      newFiles.forEach(i => fd.append('photos', i.file))
      await api.post('/photos', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
    }

    emit('saved')

    // Fire-and-forget: delete removed photos without blocking the success path
    if (props.memory?.photos) {
      const currentIds = new Set(items.filter(i => i.id).map(i => i.id))
      const removed = props.memory.photos.filter(p => !currentIds.has(p.id))
      removed.forEach(p => api.delete(`/photos/${p.id}`).catch(() => {}))
    }
  } catch (err) {
    console.error('Save failed:', err)
    alert('保存失败，请重试')
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.form-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.4);
  display: flex; align-items: center; justify-content: center; z-index: 50;
}
.form-card {
  background: white; border-radius: 16px; width: 420px; max-height: 85vh;
  display: flex; flex-direction: column; box-shadow: 0 20px 60px rgba(0,0,0,0.2);
}
.form-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 20px; border-bottom: 1px solid #f5f5f5;
}
.form-header h3 { font-size: 16px; color: #333; font-weight: 600; }
.close-btn { background: none; border: none; font-size: 18px; color: #aaa; cursor: pointer; }
.form-body { flex: 1; overflow-y: auto; padding: 16px 20px; display: flex; flex-direction: column; gap: 10px; }
.field-label { font-size: 12px; font-weight: 600; color: #888; }
.input-field, .textarea-field {
  border: 1.5px solid #f0f0f0; border-radius: 10px; padding: 10px 14px;
  font-size: 14px; outline: none; width: 100%; resize: none; font-family: inherit;
}
.input-field:focus, .textarea-field:focus { border-color: #e91e63; }
.form-footer { padding: 12px 20px; display: flex; gap: 10px; border-top: 1px solid #f5f5f5; }
.btn-cancel { flex: 1; padding: 10px; border: 1.5px solid #f0f0f0; border-radius: 10px; background: white; cursor: pointer; font-size: 14px; font-family: inherit; }
.btn-save { flex: 2; padding: 10px; background: #e91e63; color: white; border: none; border-radius: 10px; font-size: 14px; cursor: pointer; font-family: inherit; }
.btn-save:disabled { background: #f8bbd0; cursor: not-allowed; }
</style>
