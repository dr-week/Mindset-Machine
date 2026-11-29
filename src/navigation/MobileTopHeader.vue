<script setup lang="ts">
/**
 * MobileTopHeader — Minimal auto-hiding top brand bar
 * Visible on launch at top, hides smoothly on scroll down.
 */
import { ref, onMounted, onUnmounted } from 'vue'
import { BrainCircuit } from 'lucide-vue-next'
import { useTasksStore } from '@/store/tasks'

const tasksStore = useTasksStore()
const isHidden = ref(false)
let lastY = 0

function onScroll(): void {
  const y = window.scrollY || document.documentElement.scrollTop || 0
  if (y > 28 && y > lastY) {
    isHidden.value = true
  } else if (y < 16 || y < lastY - 8) {
    isHidden.value = false
  }
  lastY = y
}

onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }))
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <header class="mobile-top-header" :class="{ 'is-hidden': isHidden }">
    <button class="brand-center" @click="tasksStore.setTab('dashboard')" type="button">
      <BrainCircuit :size="16" class="text-ember" />
      <span class="tab-title">Mindset Machine</span>
    </button>
  </header>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.mobile-top-header {
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  z-index: 150;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(10px, env(safe-area-inset-top, 0px)) 14px 10px;
  background: rgba(6, 7, 10, 0.84);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  transition: transform 280ms cubic-bezier(0.4, 0, 0.2, 1), opacity 240ms ease;

  &.is-hidden {
    transform: translateY(-100%);
    opacity: 0;
    pointer-events: none;
  }
}

.brand-center {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: transparent;
  border: none;
  padding: 4px 10px;
  cursor: pointer;
}

.tab-title {
  font-size: 14px;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: -0.01em;
}

.text-ember {
  color: #ff5722;
}
</style>
