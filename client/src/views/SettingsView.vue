<template>
  <div class="page">
    <SideNav />
    <main class="main">
      <div class="page-header">
        <h2>⚙ 设置</h2>
      </div>

      <div class="card">
        <h3>基本信息</h3>
        <div class="form-row">
          <label>纪念日</label>
          <input type="date" v-model="form.anniversary_date" class="input" />
        </div>
        <div class="form-row">
          <label>你的名字</label>
          <input v-model="form.person1_name" class="input" placeholder="小明" maxlength="20" />
        </div>
        <div class="form-row">
          <label>TA 的名字</label>
          <input v-model="form.person2_name" class="input" placeholder="小红" maxlength="20" />
        </div>
      </div>

      <div class="card">
        <h3>修改密码</h3>
        <div class="form-row">
          <label>新密码（4位数字）</label>
          <input
            v-model="newPassword"
            type="password"
            maxlength="4"
            pattern="[0-9]{4}"
            class="input"
            placeholder="留空则不修改"
          />
        </div>
      </div>

      <div class="footer">
        <span v-if="saved" class="success">✓ 保存成功</span>
        <span v-if="saveError" class="error">{{ saveError }}</span>
        <button class="btn-save" :disabled="saving" @click="save">
          {{ saving ? '保存中...' : '保存修改' }}
        </button>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import SideNav from '../components/SideNav.vue'
import api from '../api'

const form = ref({ anniversary_date: '', person1_name: '', person2_name: '' })
const newPassword = ref('')
const saving = ref(false)
const saved = ref(false)
const saveError = ref('')

onMounted(async () => {
  const res = await api.get('/config')
  form.value = { ...res.data }
})

async function save () {
  if (newPassword.value && !/^\d{4}$/.test(newPassword.value)) {
    saveError.value = '密码必须是4位数字'
    return
  }
  saving.value = true
  saved.value = false
  saveError.value = ''
  try {
    const payload = { ...form.value }
    if (newPassword.value) payload.password = newPassword.value
    await api.put('/config', payload)
    newPassword.value = ''
    saved.value = true
    setTimeout(() => { saved.value = false }, 3000)
  } catch {
    saveError.value = '保存失败，请重试'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.page { display: flex; min-height: 100vh; }
.main { flex: 1; padding: 24px; max-width: 500px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 22px; font-weight: 700; color: #333; }
.card { background: white; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
.card h3 { font-size: 14px; font-weight: 700; color: #333; margin-bottom: 16px; }
.form-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.form-row label { width: 120px; font-size: 13px; color: #666; flex-shrink: 0; }
.input { flex: 1; border: 1.5px solid #f0f0f0; border-radius: 8px; padding: 8px 12px; font-size: 14px; outline: none; font-family: inherit; }
.input:focus { border-color: #e91e63; }
.footer { display: flex; align-items: center; gap: 12px; }
.success { font-size: 13px; color: #4caf50; }
.error { font-size: 13px; color: #e91e63; }
.btn-save { padding: 10px 28px; background: #e91e63; color: white; border: none; border-radius: 10px; font-size: 14px; cursor: pointer; font-family: inherit; margin-left: auto; }
.btn-save:disabled { background: #f8bbd0; cursor: not-allowed; }
</style>
