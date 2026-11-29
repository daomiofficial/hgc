<!--
  - Wrapper für RLG-Module als Dialog.
  -
  - Die Module selbst bleiben unverändert: Der Dialog löst nur den
    Modul-Eintrag über den Page-Store auf und rendert ihn über
    `ModuleSelector`. Damit ist er die gemeinsame Basis für Aufrufe aus
    Questlines/Storyline (und später aus anderen Tools).
  -
  - Verwendung:
  -   <rlg-module-dialog v-model="open" module-type="quests" />
  -   <rlg-module-dialog v-model="open" :module-id="id" title="Eigener Titel" />
  -->

<template>
  <q-dialog
    v-model="open"
    :maximized="isMobile"
    :persistent="persistent"
    transition-show="jump-up"
    transition-hide="jump-down"
    @hide="emit('hide')"
  >
    <div
      class="rlg-module-dialog"
      :class="{ 'rlg-module-dialog--maximized': isMobile }"
    >
      <!-- Einheitlicher Kopf: Typ-Label + Schließen -->
      <div class="rlg-module-dialog__head row items-center no-wrap">
        <div class="rlg-module-dialog__caption">{{ caption }}</div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat round dense
          icon="mdi-close"
          :aria-label="$t('RLG.moduleDialog.close')"
          @click="close"
        >
          <q-tooltip :delay="300">{{ $t('RLG.moduleDialog.close') }}</q-tooltip>
        </q-btn>
      </div>

      <!-- Modul unverändert über den bestehenden Selector -->
      <div class="rlg-module-dialog__body">
        <div v-if="!isReady" class="rlg-module-dialog__state">
          <q-spinner-dots size="28px" color="primary"/>
        </div>

        <div v-else-if="moduleEntry" class="rlg-module-dialog__module">
          <module-selector
            :type="moduleEntry.type"
            :id="moduleEntry.id"
            :data="moduleEntry.data ?? []"
            index="0"
          />
        </div>

        <div v-else class="rlg-module-dialog__state">
          <div class="rlg-module-dialog__hint">
            {{ $t('RLG.moduleDialog.missing') }}
          </div>

          <q-btn
            class="toolbar-btn"
            flat no-caps color="primary"
            :label="$t('RLG.moduleDialog.openRlgPage')"
            @click="openRlgPage"
          />
        </div>
      </div>
    </div>
  </q-dialog>
</template>

<script setup>
import {computed, onMounted, ref} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRouter} from 'vue-router'

import ModuleSelector from '@/components/RLG/ModuleSelector.vue'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {SELF_CONTAINED_MODULE_TYPES} from '@/data/RLG/rlgModuleTypes'

// region PROPS

const props = defineProps({
  // Sichtbarkeit (v-model)
  modelValue: {
    type: Boolean,
    default: false
  },
  // Konkretes Modul (bevorzugt) oder erster Eintrag dieses Typs
  moduleId: {
    type: String,
    default: ''
  },
  moduleType: {
    type: String,
    default: ''
  },
  // Optionaler eigener Titel im Kopf (sonst Typ-Label)
  title: {
    type: String,
    default: ''
  },
  // Klick außerhalb schließt standardmäßig
  persistent: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue', 'hide'])

// endregion

// region VARIABLES

const $q = useQuasar()
const router = useRouter()
const {t, te} = useI18n()
const rlgPagesStore = useRLGPagesStore()

const isReady = ref(false)

const isMobile = computed(() => $q.screen.lt.sm)

const open = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

// Modul über alle drei RLG-Seiten auflösen (Module selbst bleiben unverändert).
// Selbstständige Typen (z. B. Sleep) bekommen notfalls eine synthetische
// Instanz: kein RLG-Modul nötig, das Component bringt seine Daten selbst mit.
const moduleEntry = computed(() => {
  const byId = props.moduleId
    ? rlgPagesStore.findModule(props.moduleId)
    : null

  if (byId) {
    return byId
  }

  if (props.moduleType) {
    const stored = rlgPagesStore.allModules
    .find(entry => entry.type === props.moduleType)

    if (stored) {
      return stored
    }

    if (SELF_CONTAINED_MODULE_TYPES.includes(props.moduleType)) {
      return {
        type: props.moduleType,
        id: `dialog-${props.moduleType}`,
        data: []
      }
    }
  }

  return null
})

const caption = computed(() => {
  if (props.title) {
    return props.title
  }

  const type = moduleEntry.value?.type
  const key = type ? `RLG.moduleDialog.types.${type}` : ''

  if (key && te(key)) {
    return t(key)
  }

  return moduleEntry.value?.data?.[0]?.title
    || t('RLG.moduleDialog.fallbackTitle')
})

// endregion

// region LIFECYCLE HOOKS

onMounted(async () => {
  try {
    await rlgPagesStore.ready
  } finally {
    isReady.value = true
  }
})

// endregion

// region FUNCTIONS

function close() {
  open.value = false
}

function openRlgPage() {
  close()
  router.push('/rlg')
}

// endregion
</script>

<style lang="scss">
.rlg-module-dialog {
  display: flex;
  flex-direction: column;
  width: min(720px, 96vw);
  max-height: 90vh;
  border-radius: 12px;
  overflow: hidden;

  background: #151515;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #fff;
}

body.body--light .rlg-module-dialog {
  background: #fff;
  border-color: rgba(0, 0, 0, 0.08);
  color: #000;
}

.rlg-module-dialog--maximized {
  width: 100%;
  height: 100%;
  max-height: none;
  border: 0;
  border-radius: 0;
}

.rlg-module-dialog__head {
  flex: none;
  gap: 8px;
  padding: 8px 8px 8px 14px;
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.rlg-module-dialog__caption {
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.75;
}

.rlg-module-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 10px;
}

.rlg-module-dialog__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 28px 18px;
  text-align: center;
}

.rlg-module-dialog__hint {
  font-size: 0.85rem;
  line-height: 1.35;
  opacity: 0.7;
}
</style>
