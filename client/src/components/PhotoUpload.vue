<template>
  <div class="photo-upload">
    <div class="preview-grid">
      <div v-for="(item, i) in items" :key="i" class="preview-item">
        <img :src="item.preview || `/uploads/${item.filename}`" />
        <button class="remove-btn" @click="remove(i)">✕</button>
      </div>
      <label v-if="items.length < 9" class="add-slot">
        <input type="file" accept="image/*" multiple @change="onSelect" hidden />
        <span>+</span>
      </label>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onUnmounted } from 'vue'

const props = defineProps({
  existingPhotos: { type: Array, default: () => [] }
})
const emit = defineEmits(['change'])

const items = ref(props.existingPhotos.map(p => ({ ...p })))

watch(() => props.existingPhotos, (photos) => {
  items.value = photos.map(p => ({ ...p }))
}, { deep: true })

function onSelect (e) {
  const files = Array.from(e.target.files)
  const remaining = 9 - items.value.length
  files.slice(0, remaining).forEach(file => {
    const preview = URL.createObjectURL(file)
    items.value.push({ file, preview })
  })
  e.target.value = ''
  emit('change', items.value)
}

function remove (i) {
  const item = items.value[i]
  if (item.preview) URL.revokeObjectURL(item.preview)
  items.value.splice(i, 1)
  emit('change', items.value)
}

defineExpose({ items })

onUnmounted(() => {
  items.value.filter(i => i.preview).forEach(i => URL.revokeObjectURL(i.preview))
})
</script>

<style scoped>
.preview-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.preview-item { position: relative; aspect-ratio: 1; }
.preview-item img { width: 100%; height: 100%; object-fit: cover; border-radius: 8px; }
.remove-btn {
  position: absolute; top: -6px; right: -6px; width: 20px; height: 20px;
  background: #e91e63; color: white; border: none; border-radius: 50%;
  font-size: 11px; cursor: pointer; display: flex; align-items: center; justify-content: center;
  line-height: 1;
}
.add-slot {
  aspect-ratio: 1; border: 1.5px dashed #f8bbd0; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; font-size: 24px; color: #f8bbd0; transition: all .15s;
}
.add-slot:hover { background: #fff0f3; border-color: #e91e63; color: #e91e63; }
</style>
