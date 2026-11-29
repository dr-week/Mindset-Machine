<script setup lang="ts">
import { ref } from 'vue'
import { Sparkles, Send } from 'lucide-vue-next'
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
      <Sparkles :size="15" class="cmd-icon" />
      <input
        v-model="prompt"
        type="text"
        class="cmd-input"
        placeholder="Ask Gemini to add, complete, or update tasks..."
        :disabled="running"
      />
      <button type="submit" class="cmd-btn" :disabled="running">
        <Send :size="13" />
        <span>{{ running ? 'Running' : 'Run' }}</span>
      </button>
    </form>
    <p v-if="feedback" class="cmd-feedback">{{ feedback }}</p>
  </section>
</template>

<style lang="scss" scoped>
.gemini-cmd-bar { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.09); border-radius: 12px; padding: 10px 12px; margin: 12px auto 0; width: 100%; max-width: 1280px; box-sizing: border-box;
  @media (max-width: 599px) { width: calc(100% - 24px); margin-top: 10px; }
  @media (min-width: 600px) and (max-width: 959px) and (orientation: landscape) { max-width: 820px; }
}
.cmd-form { display: flex; align-items: center; gap: 8px; min-width: 0; }
.cmd-icon { color: #ff7a45; flex-shrink: 0; }
.cmd-input { flex: 1; min-width: 0; width: 100%; background: rgba(0, 0, 0, 0.35); border: 1px solid rgba(255, 255, 255, 0.12); border-radius: 8px; padding: 8px 10px; color: #fff; font-size: 12px; min-height: 36px; box-sizing: border-box; }
.cmd-btn { display: inline-flex; align-items: center; gap: 5px; background: #ff5722; border: 1px solid #ff7a45; color: #fff; border-radius: 8px; padding: 8px 12px; font-size: 11px; font-weight: 700; cursor: pointer; min-height: 36px; }
.cmd-feedback { margin: 6px 0 0; font-size: 11px; color: rgba(255, 255, 255, 0.75); }
</style>
