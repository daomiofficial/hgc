<template>
  <!-- wrapper -->
  <div class="row flex-center wrapper-padding">
    <!-- card -->
    <q-card
      :flat="$q.dark.isActive"
      :bordered="$q.dark.isActive"
      :square="windowWidth < contentMaxWidth"
      class="full-width"
      style="max-width: 800px"
    >
      <!-- content -->
      <slot/>
    </q-card>
  </div>
</template>

<script setup>
import {debounce, useQuasar} from "quasar";
import {contentMaxWidth} from "@/utils/layoutUtils";
import {onMounted, ref} from "vue";

// >>> Variables <<<
const $q = useQuasar()

const windowWidth = ref(window.innerWidth)

// region LIFECYCLE HOOKS

onMounted(() => {
  // set windowWidth on resize
  addEventListener('resize',
    debounce(() => {
      windowWidth.value = window.innerWidth
    }, 100)
  )
})

// endregion
</script>

<style scoped>
.wrapper-padding {
  padding: 16px;
}

@media (max-width: 799px) {
  .wrapper-padding {
    padding: 0;
  }
}
</style>
