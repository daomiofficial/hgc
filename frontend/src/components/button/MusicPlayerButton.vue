<template>
  <q-btn
    flat
    round
    dense
    icon="mdi-music"
    :size="$q.screen.lt.xs ? 'sm' : 'md'"
  >
    <q-menu v-model="musicMenuOpen">
      <q-file
        v-model="audioFile"
        label="Audiodatei auswählen"
        accept="audio/*"
        outlined
      />
    </q-menu>
  </q-btn>

  <!--
    Der Player liegt AUSSERHALB des q-menu:
    q-menu teleported seinen Inhalt nach <body> und zerstört ihn beim Schließen.
    Damit der Player das Schließen des Menüs überlebt, rendert er hier separat.

    Der Teleport nach <body> ist nötig, weil .q-header (LayoutHeader.vue)
    overflow: hidden + max-height: 100px hat und den Player sonst abschneiden würde.
    provide/inject von q-footer an q-layout bleibt über den Teleport erhalten,
    da Vue über den Komponentenbaum und nicht den DOM-Baum auflöst.
  -->
  <Teleport to="body">
    <MusicPlayer
      v-if="audioUrl"
      :src="audioUrl"
    />
  </Teleport>
</template>

<script setup>
import {ref, watch} from "vue";
import {useQuasar} from "quasar";
import MusicPlayer from "@/components/MusicPlayer.vue";

// region VARIABLES

const $q = useQuasar()

const musicMenuOpen = ref(false)

const audioFile = ref(null)

/*
 * Object-URL der gewählten Datei.
 *
 * URL.createObjectURL allokiert eine echte Ressource, die alte URL muss
 * freigegeben werden (revokeObjectURL), sonst wächst der Speicherverbrauch.
 * Darum kein computed: die URL liegt als eigener State und wird beim
 * Dateiwechsel bewusst verwaltet.
 */
const audioUrl = ref('')

let currentObjectUrl = ''

// endregion

// region WATCHERS

watch(audioFile, (newFile) => {
  // Vorherige URL freigeben.
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl)
    currentObjectUrl = ''
  }

  if (!newFile) {
    audioUrl.value = ''
    return
  }

  currentObjectUrl = URL.createObjectURL(newFile)
  audioUrl.value = currentObjectUrl
})

// endregion
</script>
