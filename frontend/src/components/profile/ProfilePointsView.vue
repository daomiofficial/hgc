<template>
  <div class="profile-points">
    <div class="profile-points__grid">
      <template
        v-for="slot in slots"
        :key="slot.key"
      >
        <!-- Filled stat -->
        <div
          v-if="slot.stat"
          class="profile-points__slot profile-points__slot--stat"
        >
          <q-btn
            class="profile-points__remove toolbar-btn"
            flat
            round
            dense
            icon="close"
            :aria-label="$t('profilePage.removeProperty')"
            @click.stop="removeStat(slot.index)"
          >
            <q-tooltip>{{ $t('profilePage.removeProperty') }}</q-tooltip>
          </q-btn>

          <div class="profile-points__head">
            <q-icon
              :name="slot.stat.icon"
              :color="colorFor(slot.stat)"
              size="20px"
            />

            <span class="profile-points__short">
              {{ characterPointShort(slot.stat) }}
            </span>
          </div>

          <div class="profile-points__value">
            {{ statValue(slot.stat) }}
          </div>

          <div class="profile-points__name">
            {{ slot.stat.label }}
          </div>

          <q-linear-progress
            :value="barValue(statValue(slot.stat))"
            :color="colorFor(slot.stat)"
            size="6px"
            rounded
            track-color="transparent"
            class="profile-points__bar"
          />
        </div>

        <!-- Next empty slot: add -->
        <div
          v-else-if="slot.isAdd"
          class="profile-points__slot profile-points__slot--add"
        >
          <q-select
            :model-value="null"
            :options="availableStats"
            option-label="label"
            option-value="id"
            emit-value
            map-options
            dense
            borderless
            hide-dropdown-icon
            options-dense
            class="profile-points__add-select"
            :aria-label="$t('profilePage.addProperty')"
            @update:model-value="addStat"
          >
            <template #selected>
              <div class="profile-points__add-content">
                <q-icon name="add" size="26px" />
                <span>{{ $t('profilePage.property') }}</span>
              </div>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section avatar>
                  <q-icon
                    :name="scope.opt.icon"
                    :color="colorFor(scope.opt)"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                  <q-item-label caption>
                    {{ characterPointShort(scope.opt) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </div>

        <!-- Remaining placeholders -->
        <div
          v-else
          class="profile-points__slot profile-points__slot--ghost"
          aria-hidden="true"
        />
      </template>
    </div>

    <div
      v-if="!hasAnyPoints"
      class="profile-points__hint"
    >
      {{ $t('profilePage.noPoints') }}
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  CHARACTER_POINT_BAR_MAX,
  CHARACTER_POINT_STATS,
  MAX_CHARACTER_POINT_SLOTS,
  characterPointColor,
  characterPointShort,
  resolveCharacterPointStat
} from '@/data/profile/characterPoints'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

const {t} = useI18n()

const props = defineProps({
  points: {
    type: Array,
    default: () => []
  },
  values: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update-points'])

const configStore = useSkillTreeSettingsStore()

const characterPointPalette = computed(
  () => configStore.characterPointPalette || 'default'
)

function colorFor(stat) {
  return characterPointColor(stat, characterPointPalette.value)
}

const selectedStats = computed(
  () => props.points
    .map(id => resolveCharacterPointStat(id))
    .filter(Boolean)
)

const availableStats = computed(
  () => CHARACTER_POINT_STATS.filter(
    stat => !props.points.includes(stat.id)
  )
)

const slots = computed(() => {
  const stats = selectedStats.value

  return Array.from(
    {length: MAX_CHARACTER_POINT_SLOTS},
    (_, index) => ({
      key: `points-slot-${index}`,
      index,
      stat: stats[index] ?? null,
      isAdd: index === stats.length
    })
  )
})

const hasAnyPoints = computed(
  () => Object.values(props.values ?? {}).some(
    value => Number(value) > 0
  )
)

// Demo-Obergrenze bleibt Mindest-Skala; echte Summen können darüber
// liegen und skalieren dann relativ.
const barMax = computed(() => {
  const values = Object.values(props.values ?? {})
    .map(Number)
    .filter(Number.isFinite)

  return Math.max(CHARACTER_POINT_BAR_MAX, ...values)
})

/**
 * Punktwert einer Eigenschaft. Der Wert kommt ausschließlich aus den
 * Skilltree-Stufen; ohne Zuordnung bleibt er 0.
 *
 * @param {Object} stat Eigenschaft
 * @returns {number} Punktwert
 */
function statValue(stat) {
  const number = Number(props.values?.[stat.id])

  return Number.isFinite(number) ? number : 0
}

/**
 * Demo-Balken: 0–1, geklemmt auf die Demo-Obergrenze.
 *
 * @param {number} value Punktwert
 * @returns {number} Fortschritt 0–1
 */
function barValue(value) {
  const number = Number(value) || 0

  return Math.min(Math.max(number, 0) / barMax.value, 1)
}

/**
 * Fügt eine Eigenschaft hinzu und schiebt das +-Feld eins weiter.
 *
 * @param {string} id Eigenschafts-ID
 */
function addStat(id) {
  if (
    !id ||
    props.points.includes(id) ||
    props.points.length >= MAX_CHARACTER_POINT_SLOTS
  ) {
    return
  }

  emit('update-points', [...props.points, id])
}

/**
 * Entfernt eine Eigenschaft; die Auswahl dahinter rutscht nach.
 *
 * @param {number} index Position
 */
function removeStat(index) {
  const next = [...props.points]

  next.splice(index, 1)
  emit('update-points', next)
}
</script>

<style scoped lang="scss">
.profile-points {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.profile-points__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

@media (min-width: 600px) {
  .profile-points__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.profile-points__slot {
  position: relative;
  min-height: 108px;
  border-radius: 12px;
}

.profile-points__slot--stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  background:
    linear-gradient(
      145deg,
      color-mix(in srgb, currentColor 6%, transparent),
      transparent 65%
    );
}

.profile-points__head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-right: 22px;
}

.profile-points__short {
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.profile-points__value {
  margin-top: 2px;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.profile-points__name {
  font-size: 0.72rem;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.profile-points__bar {
  margin-top: auto;
}

.profile-points__remove {
  position: absolute;
  top: 2px;
  right: 2px;
  color: color-mix(in srgb, currentColor 45%, transparent);
  opacity: 0.55;
  transition: opacity 0.16s ease;
}

.profile-points__remove:hover {
  opacity: 1;
}

.profile-points__slot--add {
  display: flex;
  border: 1px dashed color-mix(in srgb, currentColor 26%, transparent);
  background: color-mix(in srgb, currentColor 2%, transparent);
  transition:
    border-color 0.16s ease,
    background-color 0.16s ease;
}

.profile-points__slot--add:hover {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}

.profile-points__add-select {
  width: 100%;
  min-height: 106px;
  border-radius: 12px;
  color: color-mix(in srgb, currentColor 55%, transparent);
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.profile-points__add-select :deep(.q-field__control) {
  height: 106px;
  min-height: 106px;
  padding: 0;
}

.profile-points__add-select :deep(.q-field__native) {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 0;
}

.profile-points__add-select :deep(.q-field__marginal) {
  height: 100%;
}

.profile-points__add-select :deep(.q-field__control:before),
.profile-points__add-select :deep(.q-field__control:after) {
  border: 0;
}

.profile-points__add-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.profile-points__slot--ghost {
  border: 1px solid color-mix(in srgb, currentColor 5%, transparent);
  background: color-mix(in srgb, currentColor 2%, transparent);
  opacity: 0.5;
}

.profile-points__hint {
  font-size: 0.7rem;
  color: color-mix(in srgb, currentColor 52%, transparent);
  text-align: right;
}
</style>
