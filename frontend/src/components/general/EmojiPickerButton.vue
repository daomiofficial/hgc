<template>
  <q-btn
    class="emoji-picker-button toolbar-btn"
    flat
    round
    :dense="dense"
    :disable="disabled"
    :aria-label="label"
    @click.stop
    @pointerenter="preloadEmojiPicker"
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
      @show="handleMenuShow"
      @hide="emit('close')"
    >
      <div
        ref="panelRef"
        class="emoji-picker-button__panel"
        :style="panelStyle"
        @input.capture="handlePanelInput"
      >
        <div
          v-if="showCategoryNav"
          class="emoji-picker-button__nav"
        >
          <q-btn
            v-for="category in visibleCategories"
            :key="category.key"
            flat
            dense
            round
            class="toolbar-btn emoji-picker-button__cat"
            :class="{'emoji-picker-button__cat--active': category.key === activeCategory}"
            :aria-label="mergedI18n.categories[category.key]"
            :aria-pressed="category.key === activeCategory"
            @click.stop="selectCategory(category.key)"
          >
            <span
              class="emoji-picker-button__cat-glyph"
              aria-hidden="true"
            >{{ category.glyph }}</span>
          </q-btn>
        </div>

        <div
          v-if="hasOpened && !pickerReady"
          class="emoji-picker-button__loading"
          :style="{height: `${pickerHeight}px`}"
        >
          <q-spinner size="24px" />
        </div>

        <component
          :is="EmojiPicker"
          v-if="hasOpened"
          v-bind="pickerProps"
          set="native"
          :theme="resolvedTheme"
          :search-position="searchPosition"
          :nav-position="resolvedNavPosition"
          :category-headers="categoryHeaders"
          :skin-tone-position="skinTonePosition"
          :recent="recent"
          :max-recent="maxRecent"
          :per-line="perLine"
          :emoji-size="emojiSize"
          :categories="pickerCategories"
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
import {computed, defineAsyncComponent, nextTick, ref} from 'vue'
import {useQuasar} from 'quasar'
import 'vue3-emoji-picker/css'
import {
  emojiPerfRecord,
  emojiPerfStart,
  loadEmojiPicker,
  preloadEmojiPicker
} from '@/composables/useEmojiPicker'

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
// ersten Öffnen laden – der initiale App-Bundle bleibt unverändert. Der
// Loader ist geteilt, damit ein Preload (App-Start/Hover) dieselbe Promise
// nutzt und das Öffnen nicht mehr wartet.
const EmojiPicker = defineAsyncComponent(
  () => loadEmojiPicker()
)

const $q = useQuasar()
const menuOpen = ref(false)
// Nach dem ersten Öffnen bleibt der Picker gemountet (der Menü-Inhalt lebt
// im Portal weiter). Dadurch ist jedes weitere Öffnen sofort da.
const hasOpened = ref(false)
const pickerReady = ref(false)
const panelRef = ref(null)
// Messung: Öffnen → erster gerenderter Picker. Nur der jeweils erste Fall
// wird geloggt, damit die Konsole nicht zuläuft.
let firstOpenStart = 0
let firstOpenMeasured = false

function measureAfterPaint (name, start) {
  nextTick(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => emojiPerfRecord(name, start))
    })
  })
}

// Kategorie-Leiste: Die Bibliothek rendert immer alle Gruppen und scrollt nur
// zur aktiven. Für schnelles Öffnen geben wir ihr deshalb nur EINE Kategorie
// und navigieren selbst. Die Glyphen sind echte Emojis (keine Icon-Schrift).
const NAV_CATEGORIES = [
  {key: 'smileys_people', glyph: '😀'},
  {key: 'animals_nature', glyph: '🐻'},
  {key: 'food_drink', glyph: '🍔'},
  {key: 'activities', glyph: '⚽'},
  {key: 'travel_places', glyph: '🚗'},
  {key: 'objects', glyph: '💡'},
  {key: 'symbols', glyph: '❤️'},
  {key: 'flags', glyph: '🏳️'}
]

const activeCategory = ref(NAV_CATEGORIES[0].key)
// Während gesucht wird, muss die Bibliothek alle Kategorien sehen – sonst
// findet die Suche nur die gerade gerenderte.
const searchActive = ref(false)
// „Zuletzt verwendet“ gibt es in der Bibliothek erst, wenn etwas drinsteht
// (localStorage `vue3-emoji-picker.recent`). Leer wäre der Tab eine leere
// Fläche, deshalb blenden wir ihn dann aus.
const hasRecents = ref(false)

const RECENT_KEY = 'vue3-emoji-picker.recent'

function refreshRecents() {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY)
    const list = raw ? JSON.parse(raw) : []
    hasRecents.value = Array.isArray(list) && list.length > 0
  } catch {
    hasRecents.value = false
  }
}

const visibleCategories = computed(() => hasRecents.value
  ? [{key: 'recent', glyph: '🕘'}, ...NAV_CATEGORIES]
  : NAV_CATEGORIES
)

const showCategoryNav = computed(() =>
  hasOpened.value && !props.categories && !searchActive.value
)

const pickerCategories = computed(() => {
  if (props.categories) {
    return props.categories
  }

  return searchActive.value ? undefined : [activeCategory.value]
})

// Eigene Leiste aktiv → die der Bibliothek ausblenden. Wenn der Aufrufer
// selbst Kategorien vorgibt, bleibt das bisherige Verhalten.
const resolvedNavPosition = computed(() =>
  showCategoryNav.value ? 'none' : props.navPosition
)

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

/**
 * Menü geöffnet: Picker einmalig mounten (bleibt danach bestehen) und den
 * Suchfokus setzen. Der eigene `autoFocus` greift nur beim Mount; beim
 * erneuten Öffnen übernimmt das hier. Weil das Suchfeld seinen Text behält,
 * wird der Suchzustand beim Öffnen aus dem DOM neu gelesen.
 */
function handleMenuShow() {
  hasOpened.value = true
  emit('open')

  if (!firstOpenMeasured) {
    firstOpenStart = emojiPerfStart()
  }

  refreshRecents()
  syncSearchState()

  loadEmojiPicker()
    .then(() => {
      pickerReady.value = true
      if (menuOpen.value) {
        focusSearch()
      }

      if (!firstOpenMeasured) {
        firstOpenMeasured = true
        measureAfterPaint('first-open', firstOpenStart)
      }
    })
    .catch(() => {
      // Fehler bleibt sichtbar als Ladezustand; der nächste Aufruf versucht es neu.
    })

  focusSearch()
}

function focusSearch() {
  nextTick(() => {
    panelRef.value?.querySelector('input')?.focus?.({preventScroll: true})
  })
}

function syncSearchState() {
  nextTick(() => {
    const input = panelRef.value?.querySelector('input')
    searchActive.value = Boolean(input?.value?.trim())
  })
}

function handlePanelInput(event) {
  if (event.target?.tagName !== 'INPUT') {
    return
  }

  const next = Boolean(event.target.value?.trim())

  // Der Wechsel auf „alle Kategorien“ ist der teuerste Render-Pfad und
  // entscheidet mit, ob eine Fensterung nötig ist.
  if (next && !searchActive.value) {
    const start = emojiPerfStart()
    searchActive.value = true
    measureAfterPaint('search-all', start)
    return
  }

  searchActive.value = next
}

function selectCategory(key) {
  if (key === activeCategory.value) {
    return
  }

  const start = emojiPerfStart()
  activeCategory.value = key

  // Neue Kategorie beginnt oben, nicht an der alten Scroll-Position.
  nextTick(() => {
    panelRef.value?.querySelector('.v3-body-inner')?.scrollTo?.({top: 0})
  })
  measureAfterPaint('category-switch', start)
}

function selectEmoji(emoji) {
  const native = emoji?.native || ''

  if (!native) {
    return
  }

  emit('update:modelValue', native)
  emit('select', emoji)

  // Die Bibliothek legt die Auswahl selbst unter „Zuletzt“ ab.
  hasRecents.value = true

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

  &__nav {
    display: flex;
    align-items: center;
    gap: 2px;
    padding: 0 2px 4px;
    margin-bottom: 2px;
    border-bottom: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  }

  &__cat {
    width: 28px;
    height: 28px;
    min-height: 28px;
  }

  &__cat-glyph {
    font-size: 17px;
    line-height: 1;
  }

  &__cat--active {
    background: color-mix(in srgb, currentColor 14%, transparent);
  }

  &__loading {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
  }
}
</style>
