<!--
  Workout-Summary – globale Karte nach einer Workout-Buchung (Phase B).
  Zeigt gesammelte XP/Mastery, getriggerte Buffs und Achievements; mit
  10-s-Countdown, „Rückgängig“ (rollt die Buchung zurück) und X oben rechts
  (beendet nur die Animation).
-->
<template>
  <Teleport to="body">
    <Transition name="workout-summary-fade">
      <div
        v-if="state.visible"
        class="workout-summary"
        :style="layerStyle"
        role="region"
        aria-label="Workout summary"
      >
        <div
          ref="cardRef"
          class="workout-summary__card"
        >
          <div class="workout-summary__head">
            <div class="workout-summary__heading">
              <div
                class="workout-summary__title"
                :title="summaryTitle"
              >
                {{ summaryTitle }}
              </div>
              <div
                v-if="state.subtitle"
                class="workout-summary__subtitle"
              >
                {{ state.subtitle }}
              </div>
            </div>

            <BtnWrapper
              icon="close"
              :size="24"
              icon-size="15px"
              class="workout-summary__close"
              :aria-label="closeLabel"
              @click="closeWorkoutSummary"
            >
              <q-tooltip>{{ closeLabel }}</q-tooltip>
            </BtnWrapper>
          </div>

          <div
            v-if="state.lines.length"
            class="workout-summary__lines"
          >
            <div
              v-for="line in state.lines"
              :key="line.label"
              class="workout-summary__line"
              :class="lineClass(line)"
            >
              <span class="workout-summary__line-label">
                <q-icon
                  v-if="isXpLine(line)"
                  name="mdi-star-four-points"
                  size="12px"
                />
                {{ line.label }}
              </span>
              <span class="workout-summary__line-value">{{ line.value }}</span>
            </div>
          </div>

          <div
            v-if="state.buffs.length"
            class="workout-summary__section"
          >
            <span class="workout-summary__section-title">{{ buffsTitle }}</span>
            <span
              v-for="buff in state.buffs"
              :key="buff"
              class="workout-summary__chip workout-summary__chip--buff"
            >
              <q-icon
                :name="buffIcon(buff)"
                size="10px"
              />
              {{ buff }}
            </span>
          </div>

          <div
            v-if="state.achievements.length"
            class="workout-summary__section"
          >
            <span class="workout-summary__section-title">{{ achievementsTitle }}</span>
            <span
              v-for="achievement in state.achievements"
              :key="achievement"
              class="workout-summary__chip"
            >
              {{ achievement }}
            </span>
          </div>

          <div class="workout-summary__bar">
            <span :style="{width: `${countdownPercent}%`}"/>
          </div>

          <div class="workout-summary__footer">
            <BtnWrapper
              icon="mdi-undo-variant"
              :label="undoButtonLabel"
              :size="26"
              icon-size="13px"
              :radius="999"
              background="rgba(255, 255, 255, 0.07)"
              foreground="#fde68a"
              border-color="rgba(253, 230, 138, 0.22)"
              class="workout-summary__undo"
              @click="undoWorkoutSummary"
            />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, ref, watch} from 'vue'

import {overlayBottomSpace} from '@/composables/useOverlayLayer'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import {
  closeWorkoutSummary,
  undoWorkoutSummary,
  workoutSummaryState as state
} from '@/services/workout/workoutSummaryState'
import {getGlobalLanguage} from '@/utils/browserUtils'

const cardRef = ref(null)
let resizeObserver = null

const layerStyle = computed(() => ({
  '--workout-summary-bottom': `${overlayBottomSpace.value}px`
}))

function setReserve(visible, height = 0) {
  if (typeof document === 'undefined') {
    return
  }

  document.documentElement.style.setProperty(
    '--workout-summary-reserve',
    visible ? `${Math.max(0, Math.round(height)) + 8}px` : '0px'
  )
}

function measureCard() {
  const height = cardRef.value?.offsetHeight || 0

  setReserve(true, height)
}

function disconnectObserver() {
  resizeObserver?.disconnect()
  resizeObserver = null
}

watch(
  () => state.visible,
  async visible => {
    if (!visible) {
      disconnectObserver()
      setReserve(false)
      return
    }

    await nextTick()
    measureCard()
    disconnectObserver()

    if (typeof ResizeObserver !== 'undefined' && cardRef.value) {
      resizeObserver = new ResizeObserver(measureCard)
      resizeObserver.observe(cardRef.value)
    }
  }
)

onBeforeUnmount(() => {
  disconnectObserver()
  setReserve(false)
})

const isGerman = computed(() => getGlobalLanguage() === 'de')
const label = computed(() => (isGerman.value ? 'Workout geschafft' : 'Workout complete'))
const summaryTitle = computed(() => state.title || label.value)
const buffsTitle = computed(() => (isGerman.value ? 'Buffs' : 'Buffs'))
const achievementsTitle = computed(() => (isGerman.value ? 'Erfolge' : 'Achievements'))
const undoLabel = computed(() => (isGerman.value ? 'Rückgängig' : 'Undo'))
const closeLabel = computed(() => (isGerman.value ? 'Schließen' : 'Close'))

const undoButtonLabel = computed(() => {
  const seconds = Math.max(0, Number(state.secondsLeft) || 0)

  return `${undoLabel.value} (${seconds}s)`
})

function isXpLine(line) {
  const kind = String(line?.kind || '')

  return kind === 'xp' ||
    kind === 'character-xp' ||
    /\bXP\b/.test(String(line?.label || ''))
}

function lineClass(line) {
  if (isXpLine(line)) {
    return 'workout-summary__line--xp'
  }

  if (line?.kind === 'mastery') {
    return 'workout-summary__line--mastery'
  }

  return ''
}

function buffIcon(buff) {
  const text = String(buff || '')

  if (/feuer|fire/i.test(text)) {
    return 'mdi-fire'
  }

  if (/heilung|heal/i.test(text)) {
    return 'mdi-heart-plus-outline'
  }

  return 'mdi-star-four-points-outline'
}

const countdownPercent = computed(() => {
  const seconds = Math.max(0, Number(state.secondsLeft) || 0)

  return Math.min(100, Math.round((seconds / 10) * 100))
})
</script>

<style scoped>
.workout-summary {
  --workout-summary-bottom: 0px;

  position: fixed;
  right: max(12px, env(safe-area-inset-right, 0px));
  bottom: calc(
    12px + env(safe-area-inset-bottom, 0px) + var(--workout-summary-bottom)
  );
  z-index: 1099;

  width: min(340px, calc(100vw - 24px));

  pointer-events: none;
}

.workout-summary__card {
  position: relative;

  width: 100%;
  padding: 11px 12px 9px;

  overflow: hidden;

  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 15px;

  background:
    radial-gradient(
      120% 90% at 100% 0%,
      rgba(139, 92, 246, 0.16),
      transparent 55%
    ),
    linear-gradient(155deg, rgba(37, 33, 48, 0.98), rgba(20, 18, 27, 0.98));
  color: #f4f4f5;

  box-shadow:
    0 16px 40px rgba(0, 0, 0, 0.55),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);

  pointer-events: auto;

  animation: workout-summary-pop 240ms cubic-bezier(0.2, 0.8, 0.3, 1);
}

.workout-summary__head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.workout-summary__heading {
  flex: 1 1 auto;
  min-width: 0;
}

.workout-summary__title {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: 0.005em;
  overflow-wrap: anywhere;
}

.workout-summary__subtitle {
  margin-top: 1px;

  font-size: 10.5px;
  line-height: 1.35;
  opacity: 0.6;
  overflow-wrap: anywhere;
}

.workout-summary__close {
  flex: 0 0 auto;
  color: rgba(255, 255, 255, 0.65) !important;
}

.workout-summary__close:hover {
  background: rgba(255, 255, 255, 0.14) !important;
  color: #fff !important;
}

.workout-summary__lines {
  display: flex;
  flex-direction: column;
  gap: 4px;

  margin-top: 9px;
}

.workout-summary__line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  padding: 4px 8px;

  border-radius: 8px;

  background: rgba(255, 255, 255, 0.05);

  font-size: 11.5px;
}

.workout-summary__line-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  min-width: 0;

  opacity: 0.72;
}

.workout-summary__line-value {
  font-weight: 700;
  color: var(--q-primary);
}

.workout-summary__line--mastery .workout-summary__line-value {
  color: #c4b5fd;
}

.workout-summary__line--xp {
  padding: 6px 9px;

  border: 1px solid rgba(167, 139, 250, 0.35);

  background:
    linear-gradient(
      100deg,
      rgba(124, 58, 237, 0.38),
      rgba(56, 189, 248, 0.16)
    );

  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.workout-summary__line--xp .workout-summary__line-label {
  color: #f3e8ff;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.02em;
  opacity: 1;
}

.workout-summary__line--xp .workout-summary__line-label .q-icon {
  color: #fbbf24;
}

.workout-summary__line--xp .workout-summary__line-value {
  color: #fff;
  font-size: 19px;
  font-weight: 900;
  line-height: 1;
  text-shadow: 0 0 14px rgba(167, 139, 250, 0.75);
}

.workout-summary__section {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;

  margin-top: 8px;
}

.workout-summary__section-title {
  margin-right: 2px;

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.45;
}

.workout-summary__chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;

  padding: 2px 7px;

  border-radius: 999px;

  background: rgba(255, 255, 255, 0.09);

  font-size: 10px;
  line-height: 1.4;
}

.workout-summary__chip--buff {
  border: 1px solid rgba(251, 146, 60, 0.24);

  background: rgba(251, 146, 60, 0.12);
  color: #fdba74;

  font-weight: 600;
}

.workout-summary__bar {
  height: 2px;
  margin-top: 9px;

  overflow: hidden;

  border-radius: 999px;

  background: rgba(255, 255, 255, 0.09);
}

.workout-summary__bar span {
  display: block;
  height: 100%;

  background: linear-gradient(90deg, var(--q-primary), #38bdf8);

  transition: width 1s linear;
}

.workout-summary__footer {
  display: flex;
  justify-content: flex-end;

  margin-top: 6px;
}

.workout-summary__undo :deep(.btn-wrapper__label) {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.workout-summary__undo:hover {
  background: rgba(253, 230, 138, 0.15) !important;
}

.workout-summary-fade-enter-active,
.workout-summary-fade-leave-active {
  transition: opacity 200ms ease;
}

.workout-summary-fade-enter-from,
.workout-summary-fade-leave-to {
  opacity: 0;
}

@keyframes workout-summary-pop {
  from {
    transform: translateY(10px) scale(0.96);
    opacity: 0;
  }

  to {
    transform: none;
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .workout-summary__card {
    animation: none;
  }

  .workout-summary__bar span {
    transition: none;
  }
}
</style>
