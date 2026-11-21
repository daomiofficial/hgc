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
      <div class="language-menu q-pa-xs">
        <q-btn
          v-for="language in orderedLanguages"
          :key="language.value"
          class="toolbar-btn language-menu__option"
          :class="{
            'language-menu__option--current':
              language.value === currentLanguage.value
          }"
          flat
          no-caps
          disable
          align="left"
          :aria-label="language.value === currentLanguage.value
            ? `${currentLabel}: ${language.label}`
            : `${switchLabel}: ${language.label}`"
        >
          <span class="language-menu__flag">{{ language.flag }}</span>
          <span class="language-menu__label">{{ language.label }}</span>

          <q-space/>

          <q-icon
            v-if="language.value === currentLanguage.value"
            name="mdi-check"
            size="18px"
            color="primary"
          />
        </q-btn>

        <div class="language-menu__hint">
          {{ browserHint }}
        </div>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  APP_LANGUAGES,
  currentAppLocale,
  normalizeAppLocale
} from '@/i18n/locale'

const {t} = useI18n({useScope: 'global'})

const menuOpen = ref(false)

const switchLabel = computed(() => t('label.language.switch'))
const currentLabel = computed(() => t('label.language.current'))
const browserHint = computed(() => t('label.language.browserHint'))

const currentLanguage = computed(() => (
  APP_LANGUAGES.find(
    language => language.value === normalizeAppLocale(currentAppLocale.value)
  ) ?? APP_LANGUAGES[0]
))

const otherLanguage = computed(() => (
  APP_LANGUAGES.find(
    language => language.value !== currentLanguage.value.value
  ) ?? APP_LANGUAGES[1]
))

const orderedLanguages = computed(() => [
  currentLanguage.value,
  otherLanguage.value
].filter(Boolean))
</script>

<style scoped>
.language-menu {
  display: flex;
  flex-direction: column;
  gap: 4px;

  width: 220px;
  max-width: calc(100vw - 32px);
}

.language-menu__option {
  width: 100%;
  min-height: 36px;

  border-radius: 8px;

  text-transform: none;
}

.language-menu__option :deep(.q-btn__content) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  width: 100%;
}

.language-menu__option--current {
  color: var(--q-primary);
}

.language-menu__flag {
  margin-right: 8px;

  font-size: 18px;
  line-height: 1;
}

.language-menu__label {
  font-size: 13px;
}

.language-menu__hint {
  margin-top: 4px;
  padding: 2px 6px 4px;

  font-size: 11px;
  line-height: 1.35;
  color: var(--q-grey-6, rgba(128, 128, 128, 0.9));
}
</style>
