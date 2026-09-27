<template>
  <q-card
    flat bordered
    style="min-height: 28px"
    :class="$q.dark.isActive ? 'infoBoxDark' : 'infoBoxLight'"
  >
    <div class="float-left">
      <q-icon
        name="mdi-exclamation-thick"
        :color="$q.dark.isActive ? '#00f' : '#0ff'"
        size="xs"
      />
    </div>

    <div class="q-pl-lg q-pr-sm">
      <slot/>
    </div>
  </q-card>
</template>

<script setup>
import {useQuasar} from "quasar";

// >>> Variables <<<
const $q = useQuasar()
</script>

<style>
.infoBoxLight {
  border-color: #00f2;
  background-color: #00f1;
  color: #00f;
}

.infoBoxDark {
  border-color: #0ff2;
  background-color: #0ff1;
  color: #0ff;
}
</style>
