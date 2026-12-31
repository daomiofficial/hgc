<!-- MAIN LAYOUT -->
<!-- Everything starts here. Holds header, footer, menu, navigation and routes to content. -->

<template>
  <q-layout
    view="hHh lpR fFf"
    class="main-layout"
    :class="{'main-layout--narrator-open': pageBottomOffset > 0}"
    :style="pageBottomOffset > 0
      ? {'--questline-narrator-offset': `${pageBottomOffset}px`}
      : undefined"
  >
    <!-- header -->
    <LayoutHeader/>

    <!-- BACKGROUND STARS -->
    <BackgroundStars
      v-if="storeConfig.settings.backgroundStars !== 'off'"
      :class="{
        'background-stars--overlay':
        storeConfig.settings.backgroundStars === 'overlay'
      }"
    />

    <!-- GLOBAL NARRATOR: führt aktive Questlines aus (App-Trigger) -->
    <QuestlineNarrator/>

    <!-- GLOBALER TRESOR-UNLOCK: fragt das Login-Passwort nach Cache-Ablauf -->
    <VaultUnlockDialog/>

    <!-- GLOBALER RLG-MODUL-DIALOG: Basis für Questline-/Storyline-Aufrufe -->
    <RLGModuleDialog
      v-model="moduleDialog.open"
      :module-id="moduleDialog.moduleId"
      :module-type="moduleDialog.moduleType"
      :title="moduleDialog.title"
      :persistent="moduleDialog.persistent"
      @hide="questlineRunner.resumeQueue()"
    />

    <!-- GLOBALE BELOHNUNGS-ANIMATION (XP/Mastery/Level), rein visuell -->
    <FloatingRewardLayer design="v1"/>

    <!-- GLOBALE BUFF-SCHICHT: Animationen aktiver Buffs + Buff-Fenster -->
    <BuffRuntimeLayer/>

    <!-- WORKOUT-SUMMARY nach einer Buchung (Phase B) -->
    <WorkoutSummaryOverlay/>

    <!-- GLOBALER VIDEO-MINI-PLAYER (schwebend, verschiebbar, seitenunabhängig) -->
    <VideoMiniPlayer/>

    <!-- ZUSÄTZLICHE VIDEO-MINI-PLAYER (Library-Toggle „Neuer Player“) -->
    <VideoMiniLayerRow/>

    <!-- ZUSÄTZLICHE AUDIO-PLAYER (Library-Toggle „Neuer Player“) -->
    <AudioPlayerLayerStack/>

    <!-- GLOBALE BILDVORSCHAU FÜR LIBRARY-THUMBNAILS/COVER -->
    <LibraryImagePreviewDialog/>

    <!-- GLOBALE TASTENKÜRZEL-ÜBERSICHT (F1) -->
    <KeybindHelpDialog v-model="keybindHelpOpen"/>

    <!-- TODO: Cookies Dialog für später aufheben -->
    <!--<ConfirmCookiesDialog/>-->

    <!-- page container -->
    <q-page-container>
      <PwaUpdateBanner/>

      <!-- RLG bleibt im Speicher: sonst würde bei jedem Seitenwechsel der
           laufende Timer (Web Worker, Benachrichtigungen) beendet. -->
      <router-view v-slot="{ Component }">
        <keep-alive :include="cachedPages">
          <component :is="Component"/>
        </keep-alive>
      </router-view>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch
} from 'vue'
import {Dark} from 'quasar'
import {useRoute} from 'vue-router'

import {useStoreConfig} from '@/stores/storeConfig'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useStoreStorylineKeeper} from '@/stores/storyline/storeStorylineKeeper'
import {useStoreNarratorUi} from '@/stores/storeNarratorUi'
import {useStoreStorylineSession} from '@/stores/storyline/storeStorylineSession'
import {STORYLINE_KEEPER_QUESTLINE_SEED_ID} from '@/data/questlines/seedQuestlines'
import {updateFavicon} from '@/utils/dynamicFavicon'
import {useProfileLevelUp} from '@/composables/useProfileLevelUp'
import {useSleepPresenceTracker} from '@/composables/useSleepPresenceTracker'
import {overlayBottomSpace} from '@/composables/useOverlayLayer'
import {NARRATOR_PADDING_EXCLUDED_ROUTES} from '@/composables/usePageBottomSpace'
import {initWebsiteFullscreenWatcher} from '@/composables/useWebsiteFullscreen'

import LayoutHeader from '@/components/layout/LayoutHeader.vue'
import PwaUpdateBanner from '@/components/layout/PwaUpdateBanner.vue'
import QuestlineNarrator from '@/components/questlines/QuestlineNarrator.vue'
import VaultUnlockDialog from '@/components/crypto/VaultUnlockDialog.vue'
import RLGModuleDialog from '@/components/RLG/RLGModuleDialog.vue'
import FloatingRewardLayer from '@/components/rewards/FloatingRewardLayer.vue'
import BuffRuntimeLayer from '@/components/buffs/BuffRuntimeLayer.vue'
import WorkoutSummaryOverlay from '@/components/workout/WorkoutSummaryOverlay.vue'
import LibraryImagePreviewDialog from '@/components/library/LibraryImagePreviewDialog.vue'
import VideoMiniLayerRow from '@/components/VideoMiniLayerRow.vue'
import AudioPlayerLayerStack from '@/components/AudioPlayerLayerStack.vue'
import KeybindHelpDialog from '@/components/general/KeybindHelpDialog.vue'
import {registerKeybind} from '@/services/keybinds/keybindService'
import BackgroundStars from "@/data/RLG/BackgroundStars.vue";
const VideoMiniPlayer = defineAsyncComponent(
  () => import('@/components/VideoMiniPlayer.vue')
)

// region VARIABLES

// Seiten, die im Speicher bleiben (laufende Timer überleben den Seitenwechsel).
// Bewusst nur die RLG-Seite, nicht alle Routen.
const cachedPages = ['RLGPage']

const storeConfig = useStoreConfig()
const moduleDialog = useRLGModuleDialogStore()
const questlineRunner = useStoreQuestlineRunner()
const keeperStore = useStoreStorylineKeeper()
const narratorUi = useStoreNarratorUi()
const storylineSession = useStoreStorylineSession()
let keeperTimer = null
const route = useRoute()

// Skilltree (Canvas) und Music (eigene Bühne) lassen Overlays über ihrem
// Inhalt liegen; alle anderen Seiten bekommen den gemessenen Freiraum.
const pageBottomOffset = computed(() => (
  NARRATOR_PADDING_EXCLUDED_ROUTES.has(route.path)
    ? 0
    : overlayBottomSpace.value
))

// Apply saved darkmode preference immediately
if (storeConfig.settings.darkmodeActive !== null) {
  Dark.set(storeConfig.settings.darkmodeActive)
} else {
  Dark.set('auto')
}

// Primärfarbe des aktiven Modus (hell/dunkel) setzen.
storeConfig.applyColors()

// Jedes Vollbild (Button, F11, Browser-Menü) blendet den Header mit aus.
initWebsiteFullscreenWatcher()

// endregion

// Profil-Level-Up global feiern – egal, auf welcher Seite die XP dazukommen.
useProfileLevelUp()

// Lokale Präsenz-Slots für die Wake-Statistik (nur bei aktivem Toggle).
useSleepPresenceTracker()

// region LIFECYCLE HOOKS

const keybindHelpOpen = ref(false)
let disposeKeybindHelp = null

onMounted(() => {
  disposeKeybindHelp = registerKeybind({
    id: 'global.keybind-help',
    keys: ['F1'],
    label: 'Tastenkürzel anzeigen',
    group: 'Allgemein',
    scope: 'global',
    priority: 100,
    handler: () => {
      keybindHelpOpen.value = true
    }
  })
})

onBeforeUnmount(() => {
  disposeKeybindHelp?.()
  disposeKeybindHelp = null
})

watch(
  () => storeConfig.settings,
  () => {
    storeConfig.saveStore()
  },
  {
    deep: true
  }
)

// endregion

// region WATCHERS

/**
 * Watch darkmode preference and update Quasar
 */
watch(
  () => storeConfig.settings.darkmodeActive,
  (value) => {
    if (value === null) {
      Dark.set('auto')
    } else {
      Dark.set(value)
    }

    storeConfig.applyColors()
  }
)

// Systemwechsel im 'auto'-Modus: Primärfarbe mitziehen.
watch(
  () => Dark.isActive,
  () => storeConfig.applyColors()
)

/**
 * Favicon an die Akzentfarbe des Nutzers anpassen.
 * CSS kommt dafür nicht in Frage – das Icon wird im Canvas gezeichnet
 * und als Data-URL in den <link rel="icon"> geschrieben.
 */
watch(
  () => storeConfig.activeColorPrimary,
  color => updateFavicon(color),
  {immediate: true}
)

/*
 * Storyline Keeper (Semi-Automatik): Hat die Storyline eine interne Seite
 * geöffnet (Befehl oder klickbare Aktions-Zeile), startet nach dem Wechsel
 * der Fallback „Storyline Keeper" – aber nur, wenn bis dahin keine
 * programmierte Questline offen ist (Vorrang). Kurze Verzögerung, damit
 * Seiten-Trigger zuerst greifen können.
 */
watch(
  () => route.path,
  (path) => {
    // Ausflug: läuft, solange der Nutzer nicht auf der Storyline ist. So
    // werden auch XP auf Seiten gesammelt, die nicht direkt aus der
    // Storyline geöffnet wurden.
    if (path === '/storyline') {
      // Die Storyline selbst verbraucht die Summary beim Mount.
    } else if (!storylineSession.active) {
      storylineSession.startSession({path})
    } else {
      storylineSession.setPage(path)
    }
    /*
     * Mini-Modus ist Standard bei jedem Seitenwechsel: Läuft der Narrator,
     * klappt er automatisch zur Kompaktleiste ein (Mini = dieselbe Questline
     * in der zweiten Ansicht). Questlines mit `pageStartMode: 'full'` starten
     * stattdessen aufgeklappt.
     */
    /*
     * Der Storyline Keeper gehört genau zu der Seite, auf die aus der
     * Storyline weitergeleitet wurde. Jeder weitere Wechsel (zurück zur
     * Storyline, Reload-Navigation, andere Seite) schließt ihn sofort –
     * er darf nur dort erscheinen, nie „hängen bleiben".
     */
    if (questlineRunner.currentQuestline?.trigger === 'storyline-route') {
      questlineRunner.close()
    }

    if (questlineRunner.visible) {
      if (storeConfig.settings.questlineNarratorPeek === true) {
        narratorUi.minimize()
      } else if (questlineRunner.currentQuestline?.pageStartMode === 'full') {
        narratorUi.expand()
      } else {
        narratorUi.collapse()
      }
    }

    if (keeperTimer) {
      clearTimeout(keeperTimer)
      keeperTimer = null
    }

    const armed = keeperStore.armedPath

    if (!armed) {
      return
    }

    keeperStore.disarm()

    if (path !== armed) {
      return
    }

    keeperTimer = setTimeout(async () => {
      keeperTimer = null

      if (questlineRunner.visible) {
        return
      }

      questlineRunner.openQuestlineNow(STORYLINE_KEEPER_QUESTLINE_SEED_ID)

      /*
       * Der Keeper startet immer als flache Peek-Leiste – unabhängig von
       * pageStartMode und gemerkter Peek-Präferenz.
       */
      await nextTick()

      narratorUi.minimize()
    }, 900)
  },
  {immediate: true}
)

// endregion
</script>

<style lang="scss">
// region OVERWRITE

body.body--light {
  background: lightgray;
}

body.body--dark .q-page {
  button {
    border: gray solid 2px;
  }
}

.q-dialog__backdrop {
  backdrop-filter: blur(1px);
}

/*
 * Questlog-Overlay (Narrator, Dialog-Ansicht) global: Abstand zum unteren
 * Viewport-Rand inkl. Android-Gestenleiste, statt bündig anzuliegen.
 * Hintergrund: 50 % dunkler Filter plus 5 px Backdrop-Blur – die Seite
 * scheint weichgezeichnet durch, Text bleibt lesbar.
 */
.questline-narrator-dialog .questline-narrator {
  margin-bottom: max(16px, env(safe-area-inset-bottom));

  background: rgba(0, 0, 0, 0.5);

  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
}

/*
 * Dritte Stufe („peek", nur ein Chevron-Up): bündig am unteren Rand,
 * keine Karte mit Abstand – die Leiste ist selbst der Griff.
 */
.questline-narrator-dialog .questline-narrator.questline-narrator--peek {
  margin-bottom: 0;
}

// endregion
</style>
