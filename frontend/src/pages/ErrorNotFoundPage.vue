<template>
  <div class="fullscreen bg-blue text-white text-center q-pa-md flex flex-center">
    <div>
      <div style="font-size: 30vh">
        404
      </div>

      <div class="text-h2" style="opacity:.4">
        {{ $t('global.routing.error') }}
      </div>

      <div class="row items-center justify-center q-gutter-sm q-mt-xl">
        <q-btn
          color="white"
          text-color="blue"
          unelevated
          icon="mdi-refresh"
          :label="$t('global.routing.refresh')"
          no-caps
          @click="reloadPage"
        />

        <q-btn
          color="white"
          text-color="blue"
          unelevated
          to="/"
          :label="$t('global.routing.goHome')"
          no-caps
        />
      </div>
    </div>
  </div>
</template>

<script setup>
function reloadPage() {
  window.location.reload()
}
</script>
