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
      <template v-if="collapsed">
        <q-btn
          v-if="branchCollapsed"
          v-close-popup
          dense
          flat
          no-caps
          align="left"
          class="skill-expand-menu__option full-width"
          icon="mdi-chevron-down"
          label="Nur diesen Knoten ausklappen (Folds behalten)"
          @click="emit('expand-keep-folded')"
        />

        <q-btn
          v-close-popup
          dense
          flat
          no-caps
          align="left"
          class="skill-expand-menu__option full-width"
          icon="mdi-chevron-double-down"
          label="Eine Ebene ausklappen"
          @click="emit('expand-one-level')"
        />

        <q-btn
          v-close-popup
          dense
          flat
          no-caps
          align="left"
          class="skill-expand-menu__option full-width"
          icon="mdi-arrow-expand-vertical"
          label="Alles unter diesem Node ausklappen"
          @click="emit('expand-all')"
        />

        <q-btn
          v-close-popup
          dense
          flat
          no-caps
          align="left"
          class="skill-expand-menu__option full-width"
          icon="mdi-file-tree-outline"
          label="Gesamten Tree ausklappen"
          @click="emit('expand-tree')"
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
      </template>

      <q-btn
        v-else
        v-close-popup
        dense
        flat
        no-caps
        align="left"
        class="skill-expand-menu__option full-width"
        label="Zweig einklappen"
        @click="emit('collapse')"
      />
    </div>
  </q-menu>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  // Auslöser-Element (der Einklapp-Button) für das Menü.
  target: {
    type: [String, Object],
    default: null
  },

  // true, wenn dieser Node aktuell eingeklappt dargestellt wird (Branch
  // oder direkte Fold-Kinder). Steuert, ob das Menü Ein- oder Ausklappen
  // anbietet.
  collapsed: {
    type: Boolean,
    default: false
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
  'collapse',
  'expand-all',
  'expand-one-level',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded'
])

const open = ref(false)

function openMenu() {
  open.value = true
}

function closeMenu() {
  open.value = false
}

// Ohne Chevron (kein Zweig mehr) darf kein Menü stehen bleiben; sonst
// schwebt ein alter Stand über dem nächsten angeklickten Node.
watch(
  () => props.target,
  target => {
    if (!target) {
      open.value = false
    }
  }
)

defineExpose({ openMenu, closeMenu })
</script>

<style scoped lang="scss">
.skill-expand-menu__body {
  display: flex;
  flex-direction: column;
  gap: 2px;

  min-width: 240px;
  max-width: 360px;
  padding: 4px;
}

.skill-expand-menu__option {
  justify-content: flex-start;

  padding: 6px 10px;

  text-align: left;

  :deep(.q-icon) {
    font-size: 16px;
  }

  :deep(.q-btn__content) {
    flex-wrap: nowrap;
    justify-content: flex-start;

    min-width: 0;

    white-space: nowrap;
    overflow: hidden;
    text-align: left;
  }

  :deep(.q-btn__content > span) {
    min-width: 0;
    overflow: hidden;

    text-overflow: ellipsis;
    white-space: nowrap;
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
