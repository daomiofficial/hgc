<!--
  `today-achievements` – nächster Erfolg kompakt (read-only).

  Nutzt dieselbe Erfolgs-Wahrheit wie das Profil:
  `data/profile/profileAchievements.js` + `useCharacterStats` (keine
  eigene Persistenz, kein neuer Storage-Key). Klick/Titel/Button öffnet
  die neue Seite `/achievements`.
-->
<template>
  <q-card class="rlg-module today-card">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-trophy-outline"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayAchievements.title') }}
      </div>

      <q-space/>

      <BtnWrapper
        icon="mdi-arrow-top-right"
        :size="32"
        :aria-label="$t('Dailies.todayAchievements.openPage')"
        @click="openAchievements"
      >
        <q-tooltip :delay="500">
          {{ $t('Dailies.todayAchievements.openPage') }}
        </q-tooltip>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <TodayJumpArea
        v-if="nextAchievement"
        class="today-achievements__next-host"
        :target="achievementsTarget"
        :tooltip="$t('Dailies.todayAchievements.openPage')"
        :aria-label="$t('Dailies.todayAchievements.openPage')"
      >
        <div class="today-achievements__next">
          <div class="today-achievements__row">
            <q-avatar
              size="34px"
              color="primary"
              text-color="white"
              class="today-achievements__icon"
            >
              <q-icon :name="nextAchievement.icon" size="18px"/>
            </q-avatar>

            <div class="today-achievements__body">
              <div class="today-achievements__title">
                {{ nextAchievement.title }}
              </div>

              <div class="today-achievements__description">
                {{ nextAchievement.description }}
              </div>
            </div>
          </div>

          <q-linear-progress
            :value="nextAchievement.progress"
            color="primary"
            size="5px"
            rounded
            track-color="transparent"
            class="today-achievements__bar"
          />

          <div class="today-achievements__meta">
            <span>{{ nextAchievement.progressLabel }}</span>
            <span>
              {{ $t('Dailies.todayAchievements.unlockedCount', {
                unlocked: unlockedCount,
                total: achievements.length
              }) }}
            </span>
          </div>
        </div>
      </TodayJumpArea>

      <div v-else class="today-achievements__done">
        <q-icon
          name="mdi-trophy"
          size="18px"
          class="today-achievements__done-icon"
        />
        <span>{{ $t('Dailies.todayAchievements.allUnlocked') }}</span>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import TodayJumpArea from '@/components/dailies/TodayJumpArea.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useTodayJump} from '@/composables/useTodayJump'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {
  getNextProfileAchievement,
  resolveProfileAchievements
} from '@/data/profile/profileAchievements'
import {resolveTodayAchievementsTarget} from '@/data/dailies/todayTargets'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {jumpTo} = useTodayJump()
const instance = useModuleInstance(props.id)
const {stats} = useCharacterStats()
const achievementsTarget = resolveTodayAchievementsTarget()

const moduleData = computed(() => instance.data.value ?? {})
const achievements = computed(() => resolveProfileAchievements(stats.value))
const unlockedCount = computed(() =>
  achievements.value.filter(achievement => achievement.unlocked).length
)
const nextAchievement = computed(() =>
  getNextProfileAchievement(achievements.value)
)

function openAchievements() {
  jumpTo(achievementsTarget)
}
</script>

<style scoped lang="scss">
.today-card {
  overflow: hidden;
}

.today-card__head {
  gap: 8px;
  padding: 8px 12px;
  min-height: 44px;
}

.today-card__head-icon {
  flex: none;
  opacity: 0.75;
  color: var(--q-primary);
}

.today-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-card__body {
  padding: 0 12px 12px;
}

.today-achievements__next-host {
  display: block;
  border-radius: 8px;
}

.today-achievements__next {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 4%, transparent);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.today-achievements__next-host:hover .today-achievements__next,
.today-achievements__next-host:focus-visible .today-achievements__next {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.today-achievements__row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}

.today-achievements__icon {
  flex: none;
}

.today-achievements__body {
  min-width: 0;
}

.today-achievements__title {
  font-size: 12px;
  font-weight: 600;
}

.today-achievements__description {
  font-size: 11px;
  opacity: 0.68;
}

.today-achievements__bar {
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.today-achievements__meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.75;
}

.today-achievements__done {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  opacity: 0.75;
}

.today-achievements__done-icon {
  color: var(--q-primary);
}
</style>
