<script setup>
</script>
<template>
  <div class="text-body2">
    <p>{{ $t('workoutBuilder.info.intro') }}</p>

    <q-separator class="q-my-md"/>

    <q-expansion-item
      class="h-4"
      header-class="text-primary"
      expand-icon-class="text-primary"
      :label="$t('workoutBuilder.info.exampletitle')"
      :aria-label="$t('workoutBuilder.info.exampletitle')"
    >
      <q-separator inset/>

      <q-card-section>
        <!-- <p>Mit dem Workout Builder kannst du einzelne Workout-Videos zu einem mehrstufigen Workout verbinden.</p>-->

        <p><strong>{{ $t('workoutBuilder.info.example') }}</strong></p>

        <ol>
          <li>
            {{ $t('workoutBuilder.info.workoutVideo') }}
            <span class="text-primary">×</span> X
          </li>
          <li>{{ $t('workoutBuilder.info.breathingExercise') }}</li>
          <li>{{ $t('workoutBuilder.info.meditation') }}</li>
          <li>{{ $t('workoutBuilder.info.relaxationMusic') }}</li>
        </ol>

        <p>{{ $t('workoutBuilder.info.exampleDescription') }}</p>

        <p class="q-mb-none text-grey">
          <em>{{ $t('workoutBuilder.info.nicotiz') }}</em>
        </p>
      </q-card-section>
    </q-expansion-item>

    <q-separator class="q-my-md"/>

    <q-expansion-item
      class="h-4"
      header-class="text-primary"
      expand-icon-class="text-primary"
      :label="$t('workoutBuilder.info.usagetitle')"
      :aria-label="$t('workoutBuilder.info.usagetitle')"
    >
      <q-separator inset/>

      <q-card-section>
        <p>{{ $t('workoutBuilder.info.addVideos') }}</p>

        <div class="row items-center q-col-gutter-sm q-mb-md">
          <!-- Links: Workout -->
          <div class="col">
            <q-card flat bordered class="full-height">
              <q-card-section class="text-center">
                <q-icon name="mdi-playlist-play" size="md" class="text-primary"/>
                <div class="text-subtitle2">{{ $t('workoutBuilder.info.workoutCardTitle') }}</div>
                <div class="text-caption text-grey">{{ $t('workoutBuilder.info.workoutCardSubtitle') }}</div>
              </q-card-section>
            </q-card>
          </div>

          <!-- Pfeil dazwischen -->
          <div class="col-auto">
            <q-icon name="mdi-arrow-left" size="md" class="text-primary"/>
          </div>

          <!-- Rechts: Videobibliothek -->
          <div class="col">
            <q-card flat bordered class="full-height">
              <q-card-section class="text-center">
                <q-icon name="mdi-play-box-multiple" size="md" class="text-primary"/>
                <div class="text-subtitle2">{{ $t('workoutBuilder.info.videoLibraryTitle') }}</div>
                <div class="text-caption text-grey">{{ $t('workoutBuilder.info.videoLibrarySubtitle') }}</div>
              </q-card-section>
            </q-card>
          </div>
        </div>

        <p>
          {{ $t('workoutBuilder.info.locked') }}
          <br>
          <q-icon name="mdi-sort-variant-lock" class="text-primary" size="sm"/>
          {{ $t('workoutBuilder.info.lockclosed') }}
          <q-icon name="mdi-sort-variant-lock-open" class="text-primary" size="sm"/>
          {{ $t('workoutBuilder.info.lockopen') }}
        </p>

        <p class="q-mb-none">{{ $t('workoutBuilder.info.save') }}</p>
      </q-card-section>
    </q-expansion-item>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('workoutBuilder.info.findVideosTitle') }}
    </div>
    <p>{{ $t('workoutBuilder.info.findVideos') }}</p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold">
      {{ $t('workoutBuilder.info.libraryTitle') }}
    </div>
    <p>{{ $t('workoutBuilder.info.youtube') }}</p>
    <p>
      {{ $t('workoutBuilder.info.fileConnect') }}
      <q-icon name="o_offline_pin" class="text-primary"/>
      {{ $t('workoutBuilder.info.offline') }}
    </p>

    <q-separator class="q-my-md"/>

    <div class="text-subtitle1 text-weight-bold text-warning">
      <q-icon name="mdi-alert-outline" color="warning"/>
      {{ $t('workoutBuilder.info.storageTitle') }}
    </div>
    <p class="q-ma-none">{{ $t('workoutBuilder.info.storageWarning') }}</p>
  </div>
</template>
