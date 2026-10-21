<template>
  <div
    class="world-peace-detail-panel"
    :class="{
      'world-peace-detail-panel--mobile': isMobile,
      'world-peace-detail-panel--dragging': isDragging
    }"
    :style="panelStyle"
    @click.stop
  >
    <!-- MOBILE DRAG HANDLE -->
    <div
      v-if="isMobile"
      class="world-peace-detail-panel__drag-handle"
      @pointerdown="startSheetDrag"
      @pointermove="moveSheetDrag"
      @pointerup="endSheetDrag"
      @pointercancel="endSheetDrag"
    >
      <div class="world-peace-detail-panel__drag-bar"/>
    </div>

    <div class="world-peace-detail-panel__scroll">
      <!-- HEADER -->
      <div class="world-peace-detail-panel__header">
        <div class="world-peace-detail-panel__label">
          {{ content.label }}
        </div>
      </div>

      <!-- BESCHREIBUNG -->
      <q-expansion-item
        v-if="content.summary || renderedExplanation"
        class="world-peace-detail-panel__section"
        header-class="world-peace-detail-panel__section-header"
        label="Beschreibung"
        default-opened
      >
        <!-- Kurzbeschreibung direkt sichtbar -->
        <div
          v-if="content.summary"
          class="world-peace-detail-panel__summary"
        >
          {{ content.summary }}
        </div>

        <!-- Ausführliche Erklärung als verschachteltes Expansion-Item,
             nur wenn sowohl Kurz- als auch Langtext vorhanden sind -->
        <q-expansion-item
          v-if="renderedExplanation && content.summary"
          class="world-peace-detail-panel__nested-expansion"
          header-class="world-peace-detail-panel__nested-header"
          label="Ausführliche Beschreibung"
          dense
        >
          <div
            class="world-peace-detail-panel__markdown"
            v-html="renderedExplanation"
          />
        </q-expansion-item>

        <!-- Fallback für alte JS-Nodes: nur description, kein summary -->
        <div
          v-if="renderedExplanation && !content.summary"
          class="world-peace-detail-panel__markdown world-peace-detail-panel__markdown--standalone"
          v-html="renderedExplanation"
        />
      </q-expansion-item>

      <!-- STATUS -->
      <q-expansion-item
        v-if="content.status"
        class="world-peace-detail-panel__section"
        header-class="world-peace-detail-panel__section-header"
        label="Aktueller Stand"
      >
        <div class="world-peace-detail-panel__status-text">
          {{ content.status.text }}
        </div>

        <div
          v-if="content.status.lastChecked"
          class="world-peace-detail-panel__status-date"
        >
          Stand: {{ content.status.lastChecked }}
        </div>
      </q-expansion-item>

      <!-- PARTIES -->
      <q-expansion-item
        v-if="partyRows.length"
        class="world-peace-detail-panel__section"
        header-class="world-peace-detail-panel__section-header"
        label="Position der Parteien"
      >
        <div
          v-for="row in partyRows"
          :key="row.party"
          class="world-peace-detail-panel__party"
          :style="{
            backgroundColor: row.color,
            color: row.textColor
          }"
        >
          <div class="world-peace-detail-panel__party-top">
            <span class="world-peace-detail-panel__party-name">
              {{ row.name }}
            </span>

            <span class="world-peace-detail-panel__stance">
              {{ row.stance }}
            </span>
          </div>

          <div
            v-if="row.argument"
            class="world-peace-detail-panel__party-argument"
          >
            {{ row.argument }}
          </div>

          <a
            v-if="row.source"
            class="world-peace-detail-panel__source-link"
            :href="row.source"
            target="_blank"
            rel="noopener noreferrer"
          >
            Quelle ↗
          </a>
        </div>
      </q-expansion-item>

      <!-- FACTS -->
      <q-expansion-item
        v-if="content.facts.length"
        class="world-peace-detail-panel__section"
        header-class="world-peace-detail-panel__section-header"
        label="Fakten"
      >
        <ul class="world-peace-detail-panel__facts">
          <li
            v-for="(fact, index) in content.facts"
            :key="index"
            class="world-peace-detail-panel__fact"
          >
            <span class="world-peace-detail-panel__fact-claim">
              {{ fact.claim }}
            </span>

            <a
              class="world-peace-detail-panel__source-link"
              :href="fact.source.url"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ fact.source.title }}<template v-if="fact.source.date"> · {{ fact.source.date }}</template> ↗
            </a>
          </li>
        </ul>
      </q-expansion-item>
    </div>
  </div>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

import {
  readableTextColor,
  resolveParty
} from '@/data/worldpeace/parties'

const props = defineProps({
  node: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close'])

// --------------------------------------------------
// CONTENT
//
// Normalisiert zwei Formen:
//   - Neue Markdown-Nodes: summary, explanation, status, parties, facts
//   - Alte JS-Nodes:       nur description
//
// Alte Nodes werden so ohne Migration im Panel dargestellt.
// --------------------------------------------------

const content = computed(() => {
  const data = props.node.data ?? {}

  return {
    label: data.label,
    summary: data.summary,
    explanation: data.explanation ?? data.description ?? '',
    status: data.status ?? null,
    parties: data.parties ?? [],
    facts: data.facts ?? []
  }
})

// --------------------------------------------------
// MARKDOWN
// --------------------------------------------------

const md = new MarkdownIt({
  linkify: true,
  breaks: true
})

const renderedExplanation = computed(() => {
  const text = content.value.explanation

  if (!text) {
    return ''
  }

  return DOMPurify.sanitize(md.render(text))
})

// --------------------------------------------------
// PARTIES
// --------------------------------------------------

const partyRows = computed(() =>
  content.value.parties.map(position => {
    const party = resolveParty(position.party)

    return {
      party: position.party,
      name: party.name,
      color: party.color,
      textColor: readableTextColor(party.color),
      stance: position.stance,
      argument: position.argument,
      source: position.source
    }
  })
)

// --------------------------------------------------
// MOBILE
// --------------------------------------------------

const isMobile = ref(false)

const updateIsMobile = () => {
  isMobile.value = window.innerWidth <= 600
}

// MOBILE BOTTOM SHEET

const sheetHeight = ref(55)
const isDragging = ref(false)

const snapPoints = [25, 55, 90]

let dragStartY = 0
let dragStartHeight = 55

const panelStyle = computed(() => {
  if (!isMobile.value) {
    return {}
  }

  return {'--sheet-height': `${sheetHeight.value}vh`}
})

const startSheetDrag = event => {
  if (!isMobile.value) {
    return
  }

  isDragging.value = true

  dragStartY = event.clientY
  dragStartHeight = sheetHeight.value

  event.currentTarget.setPointerCapture(event.pointerId)
}

const moveSheetDrag = event => {
  if (!isDragging.value) {
    return
  }

  // Nach oben ziehen vergrößert die Höhe.
  const deltaHeight =
    -((event.clientY - dragStartY) / window.innerHeight) * 100

  sheetHeight.value = Math.max(
    20,
    Math.min(92, dragStartHeight + deltaHeight)
  )
}

const endSheetDrag = () => {
  if (!isDragging.value) {
    return
  }

  isDragging.value = false

  sheetHeight.value = snapPoints.reduce((closest, point) =>
    Math.abs(point - sheetHeight.value) <
    Math.abs(closest - sheetHeight.value)
      ? point
      : closest
  )
}

// --------------------------------------------------
// EVENTS
// --------------------------------------------------

const handleKeydown = event => {
  if (event.key === 'Escape') {
    emit('close')
  }
}

onMounted(() => {
  updateIsMobile()
  window.addEventListener('resize', updateIsMobile)
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateIsMobile)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped lang="scss">
.world-peace-detail-panel {
  position: absolute;
  top: 24px;
  right: 24px;
  z-index: 1000;

  width: 420px;
  max-height: calc(100% - 48px);

  display: flex;
  flex-direction: column;

  overflow: hidden;

  background:
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  color: #3d2a16;

  border: 2px solid #76552d;
  border-radius: 2px;

  outline: 1px solid rgba(90, 55, 20, 0.35);
  outline-offset: 3px;

  box-shadow:
    3px 4px 12px rgba(40, 25, 10, 0.45),
    inset 0 0 16px rgba(90, 55, 20, 0.18);

  font-family: Georgia, 'Times New Roman', serif;
}

// Innere gestrichelte "Kartenkante"
.world-peace-detail-panel::before {
  content: '';

  position: absolute;
  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.3);

  pointer-events: none;
}

.world-peace-detail-panel__scroll {
  position: relative;
  z-index: 1;

  flex: 1;
  min-height: 0;

  overflow-y: auto;

  padding: 20px 24px 24px;
}

// HEADER

.world-peace-detail-panel__header {
  margin-bottom: 8px;
}

.world-peace-detail-panel__label {
  font-size: 22px;
  font-weight: bold;
  line-height: 1.2;

  letter-spacing: 0.3px;
}

// SUMMARY

.world-peace-detail-panel__summary {
  font-size: 15px;
  font-style: italic;
  line-height: 1.4;

  opacity: 0.85;
}

// SECTION (EXPANSION ITEM)
//
// `.world-peace-detail-panel__section` sitzt am Root von q-expansion-item
// und bekommt den Scoped-Attr des Parents — deshalb reicht der Selektor hier.
// Header und Content liegen tiefer in QItem/QExpansionItem => :deep().

.world-peace-detail-panel__section {
  border-top: 1px dashed rgba(90, 55, 20, 0.35);
}

.world-peace-detail-panel__section :deep(.world-peace-detail-panel__section-header) {
  min-height: 40px;

  padding: 12px 0;

  cursor: pointer;
}

.world-peace-detail-panel__section :deep(.world-peace-detail-panel__section-header):hover {
  background: rgba(90, 55, 20, 0.07);
}

// Überschrift-Optik der alten .__section-title-Regel, jetzt auf dem
// von QExpansionItem gerenderten q-item__label.
.world-peace-detail-panel__section
  :deep(.world-peace-detail-panel__section-header .q-item__label) {
  font-size: 13px;
  font-weight: bold;

  text-transform: uppercase;
  letter-spacing: 1px;

  opacity: 0.7;
}

.world-peace-detail-panel__section :deep(.q-expansion-item__toggle-icon) {
  font-size: 22px;
}

.world-peace-detail-panel__section :deep(.q-expansion-item__content) {
  padding: 0 0 16px;
}

// VERSCHACHTELTES EXPANSION-ITEM ("Ausführliche Beschreibung")
.world-peace-detail-panel__nested-expansion {
  margin-top: 10px;
}

.world-peace-detail-panel__nested-expansion :deep(.world-peace-detail-panel__nested-header) {
  min-height: 32px;

  padding: 6px 0;

  cursor: pointer;

  color: #3d2a16;
}

.world-peace-detail-panel__nested-expansion :deep(.world-peace-detail-panel__nested-header):hover {
  background: rgba(90, 55, 20, 0.05);
}

.world-peace-detail-panel__nested-expansion
  :deep(.world-peace-detail-panel__nested-header .q-item__label) {
  font-size: 13px;
  font-weight: normal;

  text-transform: none;
  letter-spacing: 0.2px;

  opacity: 0.85;

  color: #3d2a16;
}

.world-peace-detail-panel__nested-expansion :deep(.q-expansion-item__toggle-icon) {
  font-size: 18px;

  color: #3d2a16;
}

.world-peace-detail-panel__nested-expansion :deep(.q-expansion-item__content) {
  padding: 8px 0 0;
}

.world-peace-detail-panel__nested-expansion :deep(.world-peace-detail-panel__markdown p:first-child) {
  margin-top: 0;
}

.world-peace-detail-panel__markdown--standalone {
  margin-top: 6px;
}

// DARKMODE
// Quasar setzt .q-item--dark auf weiß (#fff) und blendet die Chevron-Section
// zusätzlich auf 70% currentColor. Das Panel ist aber immer Pergament und
// behält seine braune Schrift — daher hier neutralisieren.
//
// Specificity: .q-item--dark (0,1,0) wird von (0,3,0) klar überstimmt,
// deshalb kommt !important hier nicht zum Einsatz.

.world-peace-detail-panel__section :deep(.q-item--dark),
.world-peace-detail-panel__nested-expansion :deep(.q-item--dark) {
  color: #3d2a16;
}

// Das Label erbt die Item-Farbe — Titel wieder braun.
.world-peace-detail-panel__section :deep(.q-item--dark .q-item__label),
.world-peace-detail-panel__nested-expansion :deep(.q-item--dark .q-item__label) {
  color: #3d2a16;
}

// Chevron-Section: im Darkmode 70% currentColor, im Normalmodus 54%.
// Zurück auf den Normalmodus-Wert, damit beide Modi identisch aussehen.
.world-peace-detail-panel__section :deep(.q-item--dark .q-item__section--side),
.world-peace-detail-panel__nested-expansion :deep(.q-item--dark .q-item__section--side) {
  color: color-mix(in srgb, #3d2a16 54%, transparent);
}

// MARKDOWN

.world-peace-detail-panel__markdown :deep(p) {
  margin: 0 0 10px;
  line-height: 1.5;
}

.world-peace-detail-panel__markdown :deep(p:last-child) {
  margin-bottom: 0;
}

.world-peace-detail-panel__markdown :deep(ul),
.world-peace-detail-panel__markdown :deep(ol) {
  margin: 0 0 10px;
  padding-left: 20px;
}

.world-peace-detail-panel__markdown :deep(li) {
  margin-bottom: 4px;
  line-height: 1.4;
}

.world-peace-detail-panel__markdown :deep(a) {
  color: #76552d;
  text-decoration: underline;
}

.world-peace-detail-panel__markdown :deep(code) {
  padding: 1px 4px;

  background: rgba(90, 55, 20, 0.15);
  border-radius: 3px;

  font-size: 0.9em;
}

.world-peace-detail-panel__markdown :deep(h1),
.world-peace-detail-panel__markdown :deep(h2),
.world-peace-detail-panel__markdown :deep(h3),
.world-peace-detail-panel__markdown :deep(h4) {
  margin: 14px 0 8px;

  font-size: 16px;
}

// STATUS

.world-peace-detail-panel__status-text {
  line-height: 1.5;
}

.world-peace-detail-panel__status-date {
  margin-top: 6px;

  font-size: 12px;
  font-style: italic;

  opacity: 0.65;
}

// PARTIES

.world-peace-detail-panel__party {
  margin-bottom: 8px;

  padding: 10px 12px;

  border: 1px solid rgba(90, 55, 20, 0.5);
  border-radius: 6px;

  box-shadow: 1px 2px 4px rgba(40, 25, 10, 0.25);
}

.world-peace-detail-panel__party:last-child {
  margin-bottom: 0;
}

.world-peace-detail-panel__party-top {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 8px;

  margin-bottom: 4px;
}

.world-peace-detail-panel__party-name {
  font-size: 15px;
  font-weight: bold;
}

// Frosted Pill: kontrastreich auf hellem wie dunklem Parteihintergrund.
.world-peace-detail-panel__stance {
  padding: 2px 8px;

  background: rgba(255, 255, 255, 0.8);
  border-radius: 10px;

  color: #3d2a16;

  font-size: 11px;
  font-weight: bold;

  text-transform: uppercase;
  letter-spacing: 0.5px;

  white-space: nowrap;
}

.world-peace-detail-panel__party-argument {
  font-size: 14px;
  line-height: 1.4;
}

// SOURCE LINK

.world-peace-detail-panel__source-link {
  display: inline-block;

  margin-top: 6px;

  color: inherit;
  font-size: 13px;

  text-decoration: underline;
  opacity: 0.85;

  cursor: pointer;
}

.world-peace-detail-panel__source-link:hover {
  opacity: 1;
}

// FACTS

.world-peace-detail-panel__facts {
  margin: 0;
  padding: 0;

  list-style: none;
}

.world-peace-detail-panel__fact {
  position: relative;

  margin-bottom: 10px;

  padding-left: 16px;
}

.world-peace-detail-panel__fact:last-child {
  margin-bottom: 0;
}

.world-peace-detail-panel__fact::before {
  content: '•';

  position: absolute;
  top: 0;
  left: 0;
}

.world-peace-detail-panel__fact-claim {
  display: block;

  margin-bottom: 2px;

  line-height: 1.4;
}

// MOBILE DRAG HANDLE (standardmäßig versteckt)

.world-peace-detail-panel__drag-handle {
  display: none;
}

// MOBILE LAYOUT
@media (max-width: 600px) {

  .world-peace-detail-panel {
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;

    width: 100%;
    height: var(--sheet-height, 55vh);

    max-height: none;

    border: none;
    border-top: 2px solid #76552d;
    border-radius: 18px 18px 0 0;

    outline: none;

    box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.3);

    transition: height 0.25s ease;
  }

  .world-peace-detail-panel::before {
    display: none;
  }

  // Disable the snap animation while the user is dragging.
  .world-peace-detail-panel--dragging {
    transition: none;
  }

  .world-peace-detail-panel__drag-handle {
    display: flex;
    align-items: center;
    justify-content: center;

    flex-shrink: 0;

    height: 32px;

    cursor: grab;
    touch-action: none;
    user-select: none;
  }

  .world-peace-detail-panel__drag-bar {
    width: 48px;
    height: 4px;

    background: rgba(61, 42, 22, 0.4);
    border-radius: 2px;
  }

  .world-peace-detail-panel__scroll {
    padding: 0 18px 24px;
  }
}
</style>
