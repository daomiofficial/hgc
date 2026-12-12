<template>
  <!--
    Umschalt-Badge für das Skilltree-Menü: zeigt Icon + Titel des aktiven
    Tabs in der Label-Optik. Die Auswahl ist ein **inline** Panel statt eines
    eigenen q-menu – so bleibt das umgebende QMenuWrapper-Menü offen.
  -->
  <span
    ref="wrapRef"
    class="skill-view-badge-wrap"
  >
    <q-btn
      class="toolbar-btn skill-view-badge"
      flat
      dense
      no-caps
      @click.stop="menuOpen = !menuOpen"
    >
      <q-icon :name="active.icon" size="14px" />

      <span class="skill-view-badge__label">{{ active.label }}</span>

      <q-icon name="mdi-menu-down" size="13px" />
    </q-btn>

    <div
      v-if="menuOpen"
      class="skill-view-badge__panel"
      @click.stop
    >
      <q-list dense style="min-width: 180px">
        <template
          v-for="tab in tabs"
          :key="`view-${tab.id}`"
        >
          <q-item
            clickable
            @click="selectTab(tab.id)"
          >
            <q-item-section avatar>
              <q-icon :name="tab.icon" size="16px" />
            </q-item-section>

            <q-item-section>{{ tab.label }}</q-item-section>

            <q-item-section v-if="tab.id === activeId" side>
              <q-icon name="mdi-check" size="14px" />
            </q-item-section>
          </q-item>

          <!-- Sub-Option unter „Trees“: 3 x Focus (versetzt). -->
          <q-item
            v-if="tab.id === 'trees'"
            clickable
            class="skill-view-badge__sub"
            @click="selectFocus"
          >
            <q-item-section avatar>
              <q-icon name="mdi-view-column-outline" size="16px" />
            </q-item-section>

            <q-item-section>3 x Focus</q-item-section>
          </q-item>
        </template>
      </q-list>
    </div>
  </span>
</template>

<script setup>
import {computed, onBeforeUnmount, ref, watch} from 'vue'

const props = defineProps({
  tabs: {
    type: Array,
    default: () => []
  },

  activeId: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['select', 'focus'])

const menuOpen = ref(false)
const wrapRef = ref(null)

function selectTab(tabId) {
  menuOpen.value = false
  emit('select', tabId)
}

function selectFocus() {
  menuOpen.value = false
  emit('focus')
}

function onDocumentPointerDown(event) {
  if (!wrapRef.value?.contains(event.target)) {
    menuOpen.value = false
  }
}

watch(menuOpen, open => {
  if (open) {
    document.addEventListener('pointerdown', onDocumentPointerDown, true)
    return
  }

  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
})

const active = computed(
  () => props.tabs.find(tab => tab.id === props.activeId) ??
    props.tabs[0] ??
    {label: 'Trees', icon: 'mdi-file-tree'}
)
</script>

<style scoped lang="scss">
.skill-view-badge-wrap {
  position: relative;

  display: inline-flex;
}

.skill-view-badge {
  gap: 4px;

  min-height: 20px;
  padding: 0 6px;

  border-radius: 999px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;

  color: var(--q-secondary);

  background: color-mix(in srgb, currentColor 6%, transparent);

  :deep(.q-btn__content) {
    gap: 4px;
  }
}

// Inline-Panel (kein q-menu) direkt unter dem Badge.
.skill-view-badge__panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: 20;

  min-width: 180px;

  border: 1px solid #ddd;
  border-radius: 8px;

  background: #fff;

  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.18);
}

body.body--dark .skill-view-badge__panel {
  border-color: #3a3a3a;

  background: #1f1f1f;
  color: #f0f0f0;
}

// Sub-Eintrag im Menü (unter „Trees“) leicht einrücken.
.skill-view-badge__sub {
  padding-left: 26px;

  opacity: 0.85;
}
</style>
