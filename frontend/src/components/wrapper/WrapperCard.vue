<template>
  <!-- wrapper -->
  <div class="row q-pa-md flex-center">
    <!-- card -->
    <q-card
      :flat="$q.dark.isActive"
      :bordered="$q.dark.isActive"
      class="full-width"
      style="max-width: 800px"
    >
      <!-- content -->
      <slot/>
    </q-card>
  </div>
</template>

<script setup>
import {useQuasar} from "quasar";

// >>> Variables <<<
const $q = useQuasar()
</script>
