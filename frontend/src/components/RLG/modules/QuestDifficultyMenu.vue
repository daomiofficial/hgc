<!--
  Mini-Menü „Wie schwer?“ beim Abhaken einer Quest. Wird von QuestRow und
  today-goals geteilt, damit derselbe Flow (Stufe + XP) überall gilt.
-->
<template>
  <q-menu
    :model-value="modelValue"
    :target="target ?? true"
    no-parent-event
    anchor="bottom left"
    self="top left"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-list dense style="min-width: 240px">
      <q-item-label header>
        {{ $t('RLGPage.quests.howHard') }}
      </q-item-label>

      <q-item
        v-for="level in choices"
        :key="level.value"
        clickable
        @click="emit('select', level.value)"
      >
        <q-item-section side>
          <q-checkbox
            :model-value="false"
            dense
            tabindex="-1"
            @click.stop="emit('select', level.value)"
          />
        </q-item-section>

        <q-item-section :class="difficultyClass(level.value)">
          {{ level.label }}
        </q-item-section>

        <q-item-section side>
          <span class="quest-difficulty-xp">
            +{{ level.xp }} XP
          </span>
        </q-item-section>
      </q-item>

      <q-separator/>

      <q-item clickable @click="emit('select', '')">
        <q-item-section>
          {{ $t('RLGPage.quests.classification.difficultyNone') }}
        </q-item-section>

        <q-item-section side>
          <span class="quest-difficulty-xp">0 XP</span>
        </q-item-section>
      </q-item>
    </q-list>
  </q-menu>
</template>

<script setup>
import {difficultyClass} from '@/data/RLG/questClassification'

defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  target: {
    type: [Boolean, String, Object],
    default: undefined
  },
  choices: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue', 'select'])
</script>

<style scoped>
.quest-difficulty-xp {
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0.75;
}
</style>
