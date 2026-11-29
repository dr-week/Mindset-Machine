import { ref, computed, onMounted, onUnmounted } from 'vue'

export function useViewportLayout() {
  const width = ref(typeof window !== 'undefined' ? window.innerWidth : 390)
  const height = ref(typeof window !== 'undefined' ? window.innerHeight : 844)

  const update = () => {
    width.value = window.innerWidth
    height.value = window.innerHeight
  }

  onMounted(() => {
    update()
    window.addEventListener('resize', update, { passive: true })
    window.addEventListener('orientationchange', update, { passive: true })
  })

  onUnmounted(() => {
    window.removeEventListener('resize', update)
    window.removeEventListener('orientationchange', update)
  })

  const orientation = computed<'portrait' | 'landscape'>(() =>
    width.value > height.value ? 'landscape' : 'portrait'
  )

  const centerPoint = computed(() => ({
    x: Math.round(width.value / 2),
    y: Math.round(height.value / 2),
  }))

  const containerMaxWidth = computed(() => {
    if (width.value < 600) return `${Math.max(280, width.value - 24)}px`
    if (orientation.value === 'landscape' && width.value < 960) return `${Math.min(820, width.value - 32)}px`
    return '1280px'
  })

  return { width, height, orientation, centerPoint, containerMaxWidth }
}
