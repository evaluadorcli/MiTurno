import { onBeforeUnmount, onMounted } from 'vue'

export function useRefreshOnFocus(refresh: () => void | Promise<void>): void {
  let running = false

  const run = (): void => {
    if (running || document.visibilityState === 'hidden') {
      return
    }
    running = true
    void Promise.resolve(refresh()).finally(() => {
      running = false
    })
  }

  const onVisibilityChange = (): void => {
    if (document.visibilityState === 'visible') {
      run()
    }
  }

  onMounted(() => {
    window.addEventListener('focus', run)
    document.addEventListener('visibilitychange', onVisibilityChange)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('focus', run)
    document.removeEventListener('visibilitychange', onVisibilityChange)
  })
}
