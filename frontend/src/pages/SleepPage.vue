<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('RLG.sleep.title')"/>

      <q-separator/>

      <!-- Reuse: dasselbe Sleep-Modul wie auf der RLG-Seite, einmal eingefügt.
           Es arbeitet hier auf lokalen Anzeige-Daten (Titel/Zeitraum) und
           schreibt nicht in das RLG-Seiten-Layout. -->
      <div class="sleep-page__module">
        <sleep-module
          id="sleep-page"
          :module-data="pageModuleData"
        />
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {reactive} from 'vue'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import SleepModule from '@/components/RLG/modules/SleepModule.vue'

// Kein Page-Store-Eintrag: Der Modul-Titel bleibt leer (der Seitenkopf trägt
// ihn), der Anzeige-Zeitraum lebt nur für den Besuch dieser Seite. Die
// Schlaf-Einträge selbst liegen weiterhin in `hgc-sleep` (useStoreSleep).
const pageModuleData = reactive({
  title: '',
  rangeDays: 3
})
</script>

<style lang="scss">
.sleep-page__module {
  padding: 12px 8px 16px;
}
</style>
