<!--
  Component: StatisticsGoalsForm.vue
  Description: Reusable form for the daily statistics goals. Can be used
  inside a dialog or embedded in a settings page later.
-->

<template>
  <div class="q-gutter-y-md">
    <!-- WORKOUT GOAL -->
    <div>
      <div class="text-subtitle1 text-weight-bold">
        Workout
      </div>

      <q-input
        :model-value="store.workoutDailyMinutes"
        class="q-mt-xs"
        type="number"
        :min="0"
        step="5"
        outlined
        dense
        hide-bottom-space
        label="Tägliches Workout-Ziel"
        suffix="min / Tag"
        @update:model-value="value => store.setGoal('workoutDailyMinutes', value)"
      />

      <div class="text-caption text-grey q-mt-xs">
        0 = kein Ziel. Gilt für alle Kategorien zusammen.
      </div>
    </div>

    <q-separator/>

    <!-- TODO GOAL -->
    <div>
      <div class="text-subtitle1 text-weight-bold">
        ToDo
      </div>

      <q-input
        :model-value="store.todoDailyCount"
        class="q-mt-xs"
        type="number"
        :min="0"
        step="1"
        outlined
        dense
        hide-bottom-space
        label="Tägliches ToDo-Ziel"
        suffix="ToDos / Tag"
        @update:model-value="value => store.setGoal('todoDailyCount', value)"
      />

      <div class="text-caption text-grey q-mt-xs">
        0 = kein Ziel. Gezählt werden erledigte ToDos.
      </div>
    </div>

    <q-separator/>

    <div class="text-caption text-grey">
      Die Ziele erscheinen als gestrichelte Linie in den Wochenbalken
      und im Wochenverlauf. Unter dem Chart siehst du außerdem, an wie
      vielen Tagen das Ziel erreicht wurde.
    </div>
  </div>
</template>

<script setup>
import { useStoreStatisticsGoals } from '@/stores/storeStatisticsGoals'

const store = useStoreStatisticsGoals()
</script>
