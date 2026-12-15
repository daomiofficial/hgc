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
        {{ $t('statistics.page.tabs.workout') }}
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
        :label="$t('statistics.goals.workoutLabel')"
        :suffix="$t('statistics.goals.workoutSuffix')"
        @update:model-value="value => store.setGoal('workoutDailyMinutes', value)"
      />

      <div class="text-caption text-grey q-mt-xs">
        {{ $t('statistics.goals.workoutHint') }}
      </div>
    </div>

    <q-separator/>

    <!-- TODO GOAL -->
    <div>
      <div class="text-subtitle1 text-weight-bold">
        {{ $t('statistics.page.tabs.todo') }}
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
        :label="$t('statistics.goals.todoLabel')"
        :suffix="$t('statistics.goals.todoSuffix')"
        @update:model-value="value => store.setGoal('todoDailyCount', value)"
      />

      <div class="text-caption text-grey q-mt-xs">
        {{ $t('statistics.goals.todoHint') }}
      </div>
    </div>

    <q-separator/>

    <div class="text-caption text-grey">
      {{ $t('statistics.goals.note') }}
    </div>
  </div>
</template>

<script setup>
import { useStoreStatisticsGoals } from '@/stores/storeStatisticsGoals'

const store = useStoreStatisticsGoals()
</script>
