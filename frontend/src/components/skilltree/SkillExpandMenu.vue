<template>
  <q-menu
    v-model="open"
    :target="target || undefined"
    anchor="top right"
    self="top left"
    :offset="[8, 0]"
    class="skill-expand-menu"
  >
    <div class="skill-expand-menu__body">
      <q-btn
        v-close-popup
        dense
        flat
        no-caps
        align="left"
        class="skill-expand-menu__option full-width"
        label="Alles ausklappen"
        @click="emit('expand-all')"
      />

      <q-btn
        v-if="branchCollapsed"
        v-close-popup
        dense
        flat
        no-caps
        align="left"
        class="skill-expand-menu__option full-width"
        label="Nur Nodes ausklappen, die nicht willentlich eingeklappt wurden"
        @click="emit('expand-keep-folded')"
      />

      <template v-if="items.length > 0">
        <q-separator />

        <div
          class="skill-expand-menu__items"
          :class="{
            'skill-expand-menu__items--scroll': items.length >= 5
          }"
        >
          <q-btn
            v-for="item in items"
            :key="item.id"
            v-close-popup
            dense
            flat
            no-caps
            align="left"
            class="skill-expand-menu__option skill-expand-menu__option--single full-width"
            :label="item.title"
            @click="emit('expand-folded', item.id)"
          />
        </div>
      </template>
    </div>
  </q-menu>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  // Auslöser-Element (der Einklapp-Button) für das Menü.
  target: {
    type: [String, Object],
    default: null
  },

  // Willentlich zugeklappte Nodes unterhalb des Parents.
  items: {
    type: Array,
    default: () => []
  },

  // true, wenn der Parent selbst als Zweig eingeklappt ist. Nur dann ist
  // „nur die nicht willentlichen ausklappen“ eine echte Option.
  branchCollapsed: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'expand-all',
  'expand-keep-folded',
  'expand-folded'
])

const open = ref(false)

function openMenu() {
  open.value = true
}

defineExpose({ openMenu })
</script>

<style scoped lang="scss">
.skill-expand-menu__body {
  display: flex;
  flex-direction: column;
  gap: 2px;

  min-width: 240px;
  max-width: 320px;
  padding: 4px;
}

.skill-expand-menu__option {
  justify-content: flex-start;

  padding: 6px 10px;

  text-align: left;

  :deep(.q-btn__content) {
    justify-content: flex-start;

    white-space: normal;
    text-align: left;
  }
}

.skill-expand-menu__option--single {
  :deep(.q-btn__content) {
    overflow: hidden;

    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.skill-expand-menu__items {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

// Ab fünf Einzel-Nodes scrollt nur dieser Bereich, die beiden
// Sammel-Optionen bleiben stehen.
.skill-expand-menu__items--scroll {
  max-height: calc(5 * 34px);
  overflow-y: auto;
  overscroll-behavior: contain;
}
</style>
