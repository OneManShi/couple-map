<template>
  <div class="login-bg">
    <div class="login-card">
      <div class="header">
        <span class="heart">♥</span>
        <div>
          <div class="title">输入<span class="pink">纪念日</span></div>
          <div class="subtitle">一扇只给我们的地图门，密码藏在开始的那天。</div>
        </div>
      </div>

      <!-- 初始化模式 -->
      <template v-if="auth.initialized === false">
        <div class="init-form">
          <input v-model="anniversaryDate" type="date" class="input-field" placeholder="纪念日" />
          <input v-model="person1" class="input-field" placeholder="你的名字" />
          <input v-model="person2" class="input-field" placeholder="TA的名字" />
          <div class="label">设置 4 位密码</div>
        </div>
      </template>

      <!-- 密码输入格 -->
      <div class="dots">
        <div v-for="i in 4" :key="i" class="dot" :class="{ filled: code.length >= i }" />
      </div>

      <!-- 数字键盘 -->
      <div class="keypad">
        <button v-for="n in [1,2,3,4,5,6,7,8,9]" :key="n" class="key" @click="press(n)">{{ n }}</button>
        <button class="key key-clear" @click="code = ''">清空</button>
        <button class="key" @click="press(0)">0</button>
        <button class="key key-del" @click="code = code.slice(0,-1)">⌫</button>
      </div>

      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const code = ref('')
const error = ref('')
const anniversaryDate = ref('')
const person1 = ref('')
const person2 = ref('')

onMounted(async () => {
  if (auth.isLoggedIn) { router.push('/map'); return }
  await auth.checkInitialized()
})

function press (n) {
  if (code.value.length >= 4) return
  code.value += n
}

watch(code, async (val) => {
  if (val.length !== 4) return
  error.value = ''
  try {
    if (auth.initialized === false) {
      await auth.init({
        password: val,
        anniversary_date: anniversaryDate.value,
        person1_name: person1.value,
        person2_name: person2.value
      })
    } else {
      await auth.login(val)
    }
    router.push('/map')
  } catch {
    error.value = '密码错误，请重试'
    setTimeout(() => { code.value = '' }, 500)
  }
})
</script>

<style scoped>
.login-bg {
  min-height: 100vh;
  background: linear-gradient(135deg, #fff0f3, #fce4ec);
  display: flex; align-items: center; justify-content: center;
}
.login-card {
  background: white; border-radius: 20px; padding: 32px 28px;
  width: 340px; box-shadow: 0 8px 32px rgba(233,30,99,0.12);
}
.header { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 24px; }
.heart { font-size: 28px; color: #e91e63; }
.title { font-size: 22px; font-weight: 700; color: #333; }
.pink { color: #e91e63; }
.subtitle { font-size: 12px; color: #aaa; margin-top: 4px; }
.init-form { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; }
.input-field {
  border: 1px solid #f8bbd0; border-radius: 10px; padding: 10px 14px;
  font-size: 14px; outline: none; font-family: inherit;
}
.input-field:focus { border-color: #e91e63; }
.label { font-size: 12px; color: #888; }
.dots { display: flex; gap: 12px; justify-content: center; margin-bottom: 20px; }
.dot {
  width: 48px; height: 48px; border-radius: 12px;
  border: 1.5px solid #f8bbd0; background: white; transition: all .2s;
}
.dot.filled { background: #e91e63; border-color: #e91e63; }
.keypad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.key {
  padding: 14px; border: none; border-radius: 12px;
  background: #fafafa; font-size: 18px; cursor: pointer;
  transition: background .15s; font-family: inherit;
}
.key:hover { background: #fff0f3; }
.key:active { background: #fce4ec; }
.key-clear, .key-del { font-size: 13px; color: #aaa; }
.error { text-align: center; color: #e91e63; font-size: 13px; margin-top: 12px; }
</style>
