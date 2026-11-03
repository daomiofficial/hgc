<template>
  <q-btn
    class="emoji-picker-button toolbar-btn"
    flat
    round
    :dense="dense"
    :disable="disabled"
    :aria-label="label"
    @click.stop
  >
    <span
      v-if="showCurrent && modelValue"
      class="emoji-picker-button__current"
      aria-hidden="true"
    >
      {{ modelValue }}
    </span>

    <q-icon
      v-else
      :name="buttonIcon"
      size="20px"
    />

    <q-menu
      v-model="menuOpen"
      :anchor="menuAnchor"
      :self="menuSelf"
      class="emoji-picker-button__menu"
      @show="emit('open')"
      @hide="emit('close')"
    >
      <div
        class="emoji-picker-button__panel"
        :style="panelStyle"
      >
        <component
          :is="EmojiPicker"
          v-if="menuOpen"
          v-bind="pickerProps"
          set="native"
          :theme="resolvedTheme"
          :search-position="searchPosition"
          :nav-position="navPosition"
          :category-headers="categoryHeaders"
          :skin-tone-position="skinTonePosition"
          :recent="recent"
          :max-recent="maxRecent"
          :per-line="perLine"
          :emoji-size="emojiSize"
          :categories="categories ?? undefined"
          :auto-focus="autoFocus"
          :i18n="mergedI18n"
          @select="selectEmoji"
        />
      </div>
    </q-menu>

    <q-tooltip>{{ label }}</q-tooltip>
  </q-btn>
</template>

<script setup>
import {computed, defineAsyncComponent, ref} from 'vue'
import {useQuasar} from 'quasar'
import 'vue3-emoji-picker/css'

const props = defineProps({
  modelValue: {
    type: String,
    default: ''
  },
  label: {
    type: String,
    default: 'Emoji auswählen'
  },
  buttonIcon: {
    type: String,
    default: 'mdi-emoticon-outline'
  },
  // Zeigt das aktuell gewählte Emoji im Button statt des Icons.
  showCurrent: {
    type: Boolean,
    default: true
  },
  disabled: {
    type: Boolean,
    default: false
  },
  dense: {
    type: Boolean,
    default: true
  },
  // 'auto' folgt Quasars Dark-Mode, sonst 'light' oder 'dark'.
  theme: {
    type: String,
    default: 'auto'
  },
  categories: {
    type: Array,
    default: null
  },
  recent: {
    type: String,
    default: 'recent'
  },
  perLine: {
    type: Number,
    default: 8
  },
  emojiSize: {
    type: Number,
    default: 22
  },
  maxRecent: {
    type: Number,
    default: 24
  },
  autoFocus: {
    type: Boolean,
    default: true
  },
  closeOnSelect: {
    type: Boolean,
    default: true
  },
  skinTonePosition: {
    type: String,
    default: 'preview'
  },
  searchPosition: {
    type: String,
    default: 'top'
  },
  navPosition: {
    type: String,
    default: 'top'
  },
  categoryHeaders: {
    type: String,
    default: 'sticky'
  },
  pickerWidth: {
    type: Number,
    default: 320
  },
  pickerHeight: {
    type: Number,
    default: 380
  },
  // Deutsche Defaults; einzelne Keys können überschrieben werden.
  i18n: {
    type: Object,
    default: null
  },
  // Durchreiche für seltene Picker-Optionen (z. B. customCategories).
  pickerProps: {
    type: Object,
    default: null
  },
  menuAnchor: {
    type: String,
    default: 'bottom right'
  },
  menuSelf: {
    type: String,
    default: 'top right'
  }
})

const emit = defineEmits([
  'update:modelValue',
  'select',
  'open',
  'close'
])

// Der Picker bringt die komplette Emoji-Datenbank mit. Deshalb erst beim
// ersten Öffnen laden – der initiale App-Bundle bleibt unverändert.
const EmojiPicker = defineAsyncComponent(
  () => import('vue3-emoji-picker')
)

const $q = useQuasar()
const menuOpen = ref(false)

const resolvedTheme = computed(() => {
  if (props.theme === 'dark' || props.theme === 'light') {
    return props.theme
  }

  return $q.dark.isActive ? 'dark' : 'light'
})

const panelStyle = computed(() => ({
  '--v3-picker-width': `${props.pickerWidth}px`,
  '--v3-picker-height': `${props.pickerHeight}px`
}))

const GERMAN_I18N = {
  search: 'Emoji suchen',
  searchLabel: 'Emoji suchen',
  categoriesLabel: 'Emoji-Kategorien',
  noResults: 'Keine Emojis gefunden',
  skinTone: 'Hautfarbe',
  skinTones: [
    'Standard',
    'Hell',
    'Mittelhell',
    'Mittel',
    'Mitteldunkel',
    'Dunkel'
  ],
  categories: {
    recent: 'Zuletzt verwendet',
    smileys_people: 'Smileys & Personen',
    animals_nature: 'Tiere & Natur',
    food_drink: 'Essen & Trinken',
    activities: 'Aktivitäten',
    travel_places: 'Reisen & Orte',
    objects: 'Objekte',
    symbols: 'Symbole',
    flags: 'Flaggen'
  }
}

const mergedI18n = computed(() => ({
  ...GERMAN_I18N,
  ...(props.i18n ?? {}),
  categories: {
    ...GERMAN_I18N.categories,
    ...(props.i18n?.categories ?? {})
  }
}))

function selectEmoji(emoji) {
  const native = emoji?.native || ''

  if (!native) {
    return
  }

  emit('update:modelValue', native)
  emit('select', emoji)

  if (props.closeOnSelect) {
    menuOpen.value = false
  }
}

defineExpose({
  open: () => {
    menuOpen.value = true
  },
  close: () => {
    menuOpen.value = false
  }
})
</script>

<style scoped lang="scss">
.emoji-picker-button {
  &__current {
    font-size: 19px;
    line-height: 1;
  }

  &__panel {
    padding: 4px;
  }
}
</style>
