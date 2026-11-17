<script setup>
</script>

<template>
  <div class="text-body2">
    <p>{{ $t('statistics.info.intro') }}</p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('statistics.info.workoutTitle') }}
    </div>
    <p>{{ $t('statistics.info.workout') }}</p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('statistics.info.todoTitle') }}
    </div>
    <p class="q-mb-sm">{{ $t('statistics.info.todo') }}</p>
    <p class="q-mb-none">
      <q-icon
        name="mdi-information-outline"
        color="primary"
        class="q-mr-xs"
      />
      {{ $t('statistics.info.todoNote') }}
    </p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('statistics.info.nutritionTitle') }}
    </div>
    <p>{{ $t('statistics.info.nutrition') }}</p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('statistics.info.characterTitle') }}
    </div>
    <p>{{ $t('statistics.info.character') }}</p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('statistics.info.navigationTitle') }}
    </div>
    <p class="q-mb-none">{{ $t('statistics.info.navigation') }}</p>
  </div>
</template>
