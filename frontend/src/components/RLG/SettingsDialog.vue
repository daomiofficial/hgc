<template>
  <q-card style="min-width: 350px;">
    <!-- SECTION: Header -->
    <q-card-section class="row">
      <div class="h-2 text-primary">{{ $t('global.label.settings') }}</div>

      <q-space/>

      <q-btn
        flat
        round
        dense
        :icon="rlgSettingsStore.settings.fullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
        @click="onFullscreen"
      >
        <q-tooltip v-if="rlgSettingsStore.settings.fullscreen" delay="300">{{
            $t('settings.fullscreen.off')
          }}
        </q-tooltip>
        <q-tooltip v-else delay="300">{{ $t('settings.fullscreen.on') }}</q-tooltip>
      </q-btn>

      <!-- Header ist ausgeblendet: hier zurückholen + Seite wechseln. -->
      <HeaderRevealMenu class="q-ml-xs"/>
    </q-card-section>

    <q-separator/>

    <!-- SECTION: Page Builder -->
    <q-expansion-item
      class="h-4"
      default-opened
      group="settings"
      :label="$t('global.label.pagebuilder')"
      :aria-label="$t('global.label.pagebuilder')"
    >
      <q-separator inset/>

      <q-card-section>
        <page-builder-form/>
      </q-card-section>
    </q-expansion-item>

    <q-separator/>

    <!-- SECTION: Quests -->
    <q-expansion-item
      class="h-4"
      group="settings"
      :label="$t('RLG.settings.title.quests')"
      :aria-label="$t('RLG.settings.title.quests')"
    >
      <q-separator inset/>

      <q-card-section class="flex" style="flex-direction: column">
        <!-- SELECT: default difficulty for new quests -->
        <q-select
          outlined dense
          emit-value map-options
          :options="difficultyOptions"
          :label="$t('RLG.settings.quest.defaultDifficulty')"
          :hint="$t('RLG.settings.quest.defaultDifficultyHint')"
          v-model="rlgSettingsStore.settings.defaultQuestDifficulty"
        />

        <q-checkbox
          dense
          class="q-mt-sm"
          v-model="rlgSettingsStore.settings.askDifficultyOnCheck"
          :label="$t('RLG.settings.quest.askDifficultyOnCheck')"
        />

        <!-- SELECT: font of the quest title/description -->
        <q-select
          outlined dense
          class="q-mt-md"
          emit-value map-options
          :options="fontOptions"
          :label="$t('RLG.settings.quest.fontFamily')"
          v-model="rlgSettingsStore.settings.questFontFamily"
        >
          <template v-slot:option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section>
                <q-item-label :style="{ fontFamily: scope.opt.value || 'inherit' }">
                  {{ scope.opt.label }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>
      </q-card-section>
    </q-expansion-item>

    <q-separator/>

    <!-- SECTION: UI -->
    <q-expansion-item
      class="h-4"
      group="settings"
      :label="$t('RLG.settings.title.UI')"
      :aria-label="$t('RLG.settings.title.UI')"
    >
      <q-separator inset/>

      <q-card-section class="flex" style="flex-direction: column">
        <!-- checkbox: enable fullscreen always on -->
        <!--<q-checkbox-->
        <!--  dense-->
        <!--  v-model="rlgSettingsStore.settings.fullscreen"-->
        <!--  :label="$t('RLG.settings.enable.header')"-->
        <!--/>-->

        <!-- INPUT: module title size -->
        <q-input
          v-model="rlgSettingsStore.settings.moduleTitleSize"
          :label="$t('module.title.size')"
          :aria-label="$t('module.title.size')"
          type="number"
          class="col-12 q-mr-sm q-mb-sm"
          outlined dense
        />

        <!-- CHECKBOX: dense toolbars -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.modulesDense"
          :label="$t('RLG.settings.module.toolbar.dense')"
        />

        <!-- checkbox: dense content -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.dense"
          :label="$t('RLG.settings.module.content.dense')"
        />

        <!-- CHECKBOX: enable dense ticker module -->
        <q-checkbox
          dense
          v-model="rlgSettingsStore.settings.tickerModuleDense"
          :label="$t('RLG.settings.module.ticker.dense')"
        />

        <!-- checkbox: enable Daomi header -->
        <!--        <q-checkbox-->
        <!--          dense-->
        <!--          v-model="rlgSettingsStore.settings.mainHeaderActive"-->
        <!--          :label="$t('RLG.settings.enable.header')"-->
        <!--        />-->

        <!-- checkbox: enable RLG title -->
<!--        <q-checkbox-->
<!--          dense-->
<!--          v-model="rlgSettingsStore.settings.titleActive"-->
<!--          :label="$t('RLG.settings.enable.title')"-->
<!--        />-->

        <!-- checkbox: enable RLG subtitle -->
<!--        <q-checkbox-->
<!--          dense-->
<!--          v-model="rlgSettingsStore.settings.subtitleActive"-->
<!--          :label="$t('RLG.settings.enable.subtitle')"-->
<!--        />-->
      </q-card-section>
    </q-expansion-item>
  </q-card>
</template>

<script setup>
import {computed, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import PageBuilderForm from "@/components/RLG/PageBuilderForm.vue"
import {useRLGSettingsStore} from "@/stores/RLG/settings-store"
import HeaderRevealMenu from "@/components/layout/HeaderRevealMenu.vue"
import {DIFFICULTIES} from "@/data/RLG/questClassification"

// region VARIABLES

// framework
const rlgSettingsStore = useRLGSettingsStore()
const {t} = useI18n()

/**
 * Schriftarten für die ToDo-Texte. Bewusst web-safe Stacks, damit sie ohne
 * Webfont-Laden auf Desktop und Android funktionieren.
 * '' = aktuelle App-Schrift (Roboto).
 */
const fontOptions = computed(() => [
  {value: '', label: t('RLG.settings.quest.fontDefault')},
  {value: "Georgia, 'Times New Roman', serif", label: 'Georgia'},
  {value: "'Times New Roman', Times, serif", label: 'Times New Roman'},
  {value: "'Palatino Linotype', 'Book Antiqua', Palatino, serif", label: 'Palatino'},
  {value: "Garamond, 'EB Garamond', 'Times New Roman', serif", label: 'Garamond'},
  {value: "'Bookman Old Style', Bookman, Georgia, serif", label: 'Bookman'},
  {value: "'Courier New', Courier, monospace", label: 'Courier New'},
  {value: 'serif', label: t('RLG.settings.quest.fontSerif')}
])

const difficultyOptions = computed(() =>
  DIFFICULTIES.map(id => ({
    value: id,
    label: t(`RLGPage.quests.classification.difficulty.${id}`)
  }))
)

// endregion

// region LIFECYCLE HOOKS
// SAVES SETTINGS WHEN THEY CHANGE
watch(
  () => rlgSettingsStore.settings,
  () => {
    rlgSettingsStore.saveStore()
  },
  {deep: true}
)
// endregion

// region FUNCTIONS

/**
 * Activate fullscreen
 */
function onFullscreen() {
  rlgSettingsStore.settings.fullscreen = !rlgSettingsStore.settings.fullscreen
  rlgSettingsStore.setFullscreen()
}

// endregion
</script>
