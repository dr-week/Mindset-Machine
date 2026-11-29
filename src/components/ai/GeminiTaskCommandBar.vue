<script setup lang="ts">
import { ref } from 'vue'
import { Send } from 'lucide-vue-next'
import { runGeminiTaskCommand } from '@/services/ai/geminiTaskAgent'

const prompt = ref('')
const running = ref(false)
const feedback = ref('')

async function handleRun(): Promise<void> {
  const text = prompt.value.trim()
  if (!text || running.value) return
  running.value = true
  feedback.value = 'Thinking...'
  try {
    const res = await runGeminiTaskCommand(text)
    feedback.value = res.summary || 'Done.'
    if (res.actions.length > 0) prompt.value = ''
  } finally {
    running.value = false
  }
}
</script>

<template>
  <section class="gemini-cmd-bar zuari-glass-surface zuari-gradient-indigo">
    <form class="cmd-form" @submit.prevent="handleRun">
      <input
        v-model="prompt"
        type="text"
        enterkeyhint="send"
        class="cmd-input"
        placeholder="Ask Gemini to add, complete, or update tasks..."
        :disabled="running"
      />
      <button type="submit" class="cmd-btn" :disabled="running" aria-label="Send">
        <Send :size="15" />
      </button>
    </form>
    <p v-if="feedback" class="cmd-feedback">{{ feedback }}</p>
  </section>
</template>

<style lang="scss" scoped>
.gemini-cmd-bar { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.09); padding: var(--mm-pad-outer); margin: 12px auto 0; width: 100%; max-width: 1280px; box-sizing: border-box;
  @media (max-width: 599px) { width: calc(100% - 24px); margin-top: 10px; }
  @media (min-width: 600px) and (max-width: 959px) and (orientation: landscape) { max-width: 820px; }
}
.cmd-form { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cmd-input { flex: 1; min-width: 0; width: 100%; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: var(--mm-radius-inner); padding: 8px 10px; color: #fff; font-size: 12px; min-height: 36px; box-sizing: border-box; }
.cmd-btn { display: inline-flex; align-items: center; justify-content: center; background: #ff5722; border: 1px solid #ff7a45; color: #fff; border-radius: var(--mm-radius-inner); padding: 8px 11px; font-size: 11px; font-weight: 700; cursor: pointer; min-height: 36px; min-width: 38px; }
.cmd-feedback { margin: 6px 0 0; font-size: 11px; color: rgba(255, 255, 255, 0.75); }
</style>
