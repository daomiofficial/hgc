<template>
  <q-btn
    class="toolbar-btn language-menu-button"
    flat
    round
    dense
    :size="$q.screen.lt.xs ? 'sm' : 'md'"
    icon="mdi-translate"
    :aria-label="switchLabel"
  >
    <q-tooltip>{{ switchLabel }}</q-tooltip>

    <q-menu
      v-model="menuOpen"
      anchor="bottom right"
      self="top right"
    >
      <div class="language-menu q-pa-sm">
        <q-input
          :model-value="currentLanguage.label"
          class="language-menu__field"
          :label="currentLabel"
          outlined
          dense
          readonly
        >
          <template #prepend>
            <span class="language-menu__flag">{{ currentLanguage.flag }}</span>
          </template>

          <template #append>
            <q-icon name="mdi-check" size="18px" color="primary"/>
          </template>
        </q-input>

        <q-input
          :model-value="otherLanguage.label"
          class="language-menu__field language-menu__field--switch"
          :label="switchLabel"
          outlined
          dense
          readonly
          tabindex="0"
          role="button"
          :aria-label="`${switchLabel}: ${otherLanguage.label}`"
          @click="selectLanguage(otherLanguage.value)"
          @keyup.enter.prevent="selectLanguage(otherLanguage.value)"
          @keyup.space.prevent="selectLanguage(otherLanguage.value)"
        >
          <template #prepend>
            <span class="language-menu__flag">{{ otherLanguage.flag }}</span>
          </template>

          <template #append>
            <q-icon name="mdi-swap-horizontal" size="18px"/>
          </template>
        </q-input>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  APP_LANGUAGES,
  normalizeAppLocale,
  saveAppLocale
} from '@/i18n/locale'

const {locale, t} = useI18n({useScope: 'global'})

const menuOpen = ref(false)

const switchLabel = computed(() => t('label.language.switch'))
const currentLabel = computed(() => t('label.language.current'))

const currentLanguage = computed(() => (
  APP_LANGUAGES.find(
    language => language.value === normalizeAppLocale(locale.value)
  ) ?? APP_LANGUAGES[0]
))

const otherLanguage = computed(() => (
  APP_LANGUAGES.find(
    language => language.value !== currentLanguage.value.value
  ) ?? APP_LANGUAGES[1]
))

async function selectLanguage(value) {
  if (!value || value === currentLanguage.value.value) {
    return
  }

  locale.value = value
  document.documentElement.lang = value
  menuOpen.value = false

  await saveAppLocale(value)
}
</script>

<style scoped>
.language-menu {
  display: flex;
  flex-direction: column;
  gap: 8px;

  width: 236px;
  max-width: calc(100vw - 32px);
}

.language-menu__flag {
  font-size: 18px;
  line-height: 1;
}

.language-menu__field--switch :deep(.q-field__control) {
  cursor: pointer;
}
</style>
