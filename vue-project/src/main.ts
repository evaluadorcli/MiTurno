import { createApp } from 'vue'
import App from './App.vue'
import router from '@/app/router'
import { useAuth } from '@/features/auth/composables/useAuth'
import '@/styles/main.css'

async function bootstrap(): Promise<void> {
  const auth = useAuth()
  await auth.initialize()

  const app = createApp(App)
  app.use(router)
  app.mount('#app')
}

void bootstrap()
