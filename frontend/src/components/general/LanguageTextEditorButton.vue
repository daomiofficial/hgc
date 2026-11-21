<template>
  <q-btn
    class="toolbar-btn language-text-button"
    flat
    round
    dense
    icon="mdi-translate"
    :aria-label="triggerLabel"
  >
    <q-tooltip>{{ triggerLabel }}</q-tooltip>

    <q-menu
      v-model="menuOpen"
      anchor="bottom right"
      self="top right"
      @show="syncDrafts"
      @hide="commitAll"
    >
      <div class="language-text-menu q-pa-sm">
        <q-input
          v-for="language in orderedLanguages"
          :key="language.value"
          :model-value="drafts[language.value]"
          class="language-text-menu__field"
          :label="language.label"
          :placeholder="defaults[language.value]"
          :aria-label="`${language.label}: ${triggerLabel}`"
          outlined
          dense
          clearable
          @update:model-value="drafts[language.value] = $event"
          @change="commitDraft(language.value)"
          @blur="commitDraft(language.value)"
          @keyup.enter="commitDraft(language.value)"
        >
          <template #prepend>
            <span class="language-text-menu__flag">{{ language.flag }}</span>
          </template>
        </q-input>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {computed, reactive, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

import {APP_LANGUAGES, normalizeAppLocale} from '@/i18n/locale'
import {useLanguageText} from '@/composables/useLanguageText'

const props = defineProps({
  context: {
    type: String,
    required: true
  },
  entityId: {
    type: String,
    required: true
  },
  field: {
    type: String,
    default: 'label'
  },
  // Basis-/Default-Text, wenn weder User-Override noch i18n vorhanden sind.
  fallback: {
    type: String,
    default: ''
  },
  i18nKey: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: ''
  }
})

const {t} = useI18n({useScope: 'global'})
const {currentLocale, defaultText, getText, setText} = useLanguageText()

const triggerLabel = computed(
  () => props.label || t('label.language.editTexts')
)

const menuOpen = ref(false)
const drafts = reactive({})

const currentLanguage = computed(() => (
  APP_LANGUAGES.find(
    language => language.value === normalizeAppLocale(currentLocale.value)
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

const defaults = computed(() => Object.fromEntries(
  APP_LANGUAGES.map(language => [
    language.value,
    defaultText({
      i18nKey: props.i18nKey,
      fallback: props.fallback,
      locale: language.value
    })
  ])
))

function syncDrafts() {
  for (const language of APP_LANGUAGES) {
    drafts[language.value] = getText({
      context: props.context,
      entityId: props.entityId,
      field: props.field,
      locale: language.value
    }) ?? ''
  }
}

function commitDraft(locale) {
  const value = String(drafts[locale] ?? '').trim()
  const current = getText({
    context: props.context,
    entityId: props.entityId,
    field: props.field,
    locale
  }) ?? ''

  if (value === current) {
    return
  }

  setText({
    context: props.context,
    entityId: props.entityId,
    field: props.field,
    locale,
    value
  })
}

function commitAll() {
  for (const language of APP_LANGUAGES) {
    commitDraft(language.value)
  }
}

watch(
  () => [props.context, props.entityId, props.field],
  () => {
    if (menuOpen.value) {
      syncDrafts()
    }
  }
)
</script>

<style scoped>
.language-text-menu {
  display: flex;
  flex-direction: column;
  gap: 8px;

  width: 300px;
  max-width: calc(100vw - 32px);
}

.language-text-menu__flag {
  font-size: 18px;
  line-height: 1;
}
</style>
