<template>
  <div class="rich-text-view">
    <div
      ref="contentRef"
      class="rich-text-view__content"
      :class="{'rich-text-view__content--clamped': isClamped}"
      :style="contentStyle"
      v-html="safeHtml"
    />

    <q-btn
      v-if="collapsible && canExpand"
      class="rich-text-view__toggle toolbar-btn"
      flat
      dense
      no-caps
      :label="expanded ? collapseLabel : expandLabel"
      :aria-expanded="expanded"
      @click.stop="expanded = !expanded"
    />
  </div>
</template>

<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch
} from 'vue'
import {sanitizeRichText} from '@/utils/richText'

const props = defineProps({
  // HTML aus RichTextInput oder Altbestand als reiner Text.
  modelValue: {
    type: String,
    default: ''
  },
  // Ansicht: nur die ersten `collapsedLines` Zeilen zeigen.
  collapsible: {
    type: Boolean,
    default: false
  },
  collapsedLines: {
    type: Number,
    default: 3
  },
  expandLabel: {
    type: String,
    default: 'Mehr anzeigen'
  },
  collapseLabel: {
    type: String,
    default: 'Weniger anzeigen'
  }
})

const contentRef = ref(null)
const expanded = ref(false)
const canExpand = ref(false)

let resizeObserver = null

const safeHtml = computed(() => sanitizeRichText(props.modelValue))

const isClamped = computed(
  () => props.collapsible && !expanded.value
)

const contentStyle = computed(() => {
  if (!isClamped.value) {
    return null
  }

  // RichTextView nutzt durchgehend line-height: 1.5.
  return {
    maxHeight: `${props.collapsedLines * 1.5}em`
  }
})

function measureOverflow() {
  const element = contentRef.value

  if (!element || !props.collapsible) {
    canExpand.value = false
    return
  }

  const style = getComputedStyle(element)
  const lineHeight = Number.parseFloat(style.lineHeight)
  const limit = (Number.isFinite(lineHeight) ? lineHeight : 21) *
    props.collapsedLines

  // scrollHeight liefert die volle Höhe – auch wenn gerade geklemmt wird.
  canExpand.value = element.scrollHeight > limit + 1
}

async function resetAndMeasure() {
  expanded.value = false
  await nextTick()
  measureOverflow()
}

watch(() => props.modelValue, resetAndMeasure)
watch(() => props.collapsible, resetAndMeasure)

onMounted(async () => {
  await nextTick()
  measureOverflow()

  if (typeof ResizeObserver !== 'undefined' && contentRef.value) {
    resizeObserver = new ResizeObserver(measureOverflow)
    resizeObserver.observe(contentRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<style scoped lang="scss">
.rich-text-view {
  line-height: 1.5;
  overflow-wrap: anywhere;

  &__content--clamped {
    overflow: hidden;
  }

  &__toggle {
    min-height: 0;
    margin-top: 2px;
    padding: 0;

    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;

    // Bewusst neutrale Textfarbe: kein Rarity-/Akzent-Rot.
    color: inherit;
  }

  :deep(p),
  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4),
  :deep(h5),
  :deep(h6),
  :deep(blockquote),
  :deep(pre) {
    margin: 0;
  }

  :deep(div) {
    min-height: 1.5em;
  }

  :deep(ul),
  :deep(ol) {
    margin: 0.25em 0;
    padding-left: 1.4em;
  }

  :deep(li) {
    margin: 0.1em 0;
  }

  // Schriftgrößen aus dem Editor (<font size="2..6">): gleiche Pixelwerte
  // wie in RichTextInput, damit Vorschau und Ansicht identisch sind.
  :deep(font[size="1"]) {
    font-size: 10px;
  }

  :deep(font[size="2"]) {
    font-size: 12px;
  }

  :deep(font[size="3"]) {
    font-size: 14px;
  }

  :deep(font[size="4"]) {
    font-size: 17px;
  }

  :deep(font[size="5"]) {
    font-size: 21px;
  }

  :deep(font[size="6"]) {
    font-size: 26px;
  }

  :deep(font[size="7"]) {
    font-size: 32px;
  }

  // `body { font-weight: 300 }` macht `<b>` sonst nur zu 400.
  :deep(b),
  :deep(strong) {
    font-weight: 700;
  }

  :deep(i),
  :deep(em) {
    font-style: italic;
  }

  :deep(u) {
    text-decoration: underline;
  }

  :deep(s),
  :deep(strike),
  :deep(del) {
    text-decoration: line-through;
  }

  :deep(a) {
    color: inherit;
    text-decoration: underline;
  }

  :deep(blockquote) {
    margin: 0.4em 0;
    padding-left: 0.75em;

    border-left: 2px solid currentColor;

    opacity: 0.85;
  }

  :deep(pre),
  :deep(code) {
    font-family: monospace;
  }

  // Tabellen (CSV-Import). Feste Spaltenbreite + Umbruch, damit auch
  // breite Tabellen im 360-px-Panel ohne X-Scrollbalken passen.
  :deep(table) {
    width: 100%;
    margin: 0.4em 0;

    border-collapse: collapse;
    table-layout: fixed;

    font-size: 12px;
  }

  :deep(th),
  :deep(td) {
    padding: 3px 6px;

    border: 1px solid color-mix(
      in srgb,
      currentColor 35%,
      transparent
    );

    text-align: left;
    vertical-align: top;

    overflow-wrap: anywhere;
  }

  :deep(th) {
    font-weight: 700;

    background: color-mix(
      in srgb,
      currentColor 10%,
      transparent
    );
  }

  :deep(hr) {
    margin: 0.5em 0;

    border: 0;
    border-top: 1px solid currentColor;

    opacity: 0.25;
  }
}
</style>
