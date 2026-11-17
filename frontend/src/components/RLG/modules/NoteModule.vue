<!--
  - Copyright (c) 2024.
  - Nicolas Manuel Albrecht Müller (artist name: Daomi) - All rights reserved.
  -
  - Project: The Real Life Game
  - Author: nicolas.mueller <@daomiofficial@gmail.com>
  -
  - File description:
  - A simple module offering a text input to then show in a non editable form (like a sticky note).
  -->

<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Header -->
    <q-card-section class="row text-left" :class="modelData.note ? 'q-pb-none' : ''">
      <!-- title -->
      <div class="h-2 q-pl-sm" :style="'font-size:' + rlgSettingsStore.settings.moduleTitleSize + 'px'">
        {{ modelData.title }}
      </div>

      <q-space/>

      <!-- BUTTON: Edit entry -->
      <q-btn flat class="toolbar-btn" :dense="rlgSettingsStore.settings.modulesDense" round icon="edit"
             @click="openDialog.edit = true">
        <q-tooltip :delay="500">{{ $t('label.edit') }}</q-tooltip>
      </q-btn>
    </q-card-section>

    <!-- SECTION: note -->
    <q-card-section class="q-pt-none">
      <div class="scroll">
        <RichTextView v-if="noteData.note" :model-value="noteData.note" />

        <div v-else>
          {{ $t('module.note.userhelp') }}
        </div>
      </div>
    </q-card-section>
  </q-card>

  <!-- DIALOG: Edit Quest -->
  <q-dialog v-model="openDialog.edit">
    <input-dialog-without-keydown
      :title="$t('module.note.create')"
      @onSave="saveNote"
      @onCancel="resetNoteMask"
    >
      <q-card-section>
        <!-- INPUT: Note -->
        <q-editor
          v-model="noteData.note"
          :toolbar="[
            ['left', 'center', 'right'],
            ['bold', 'italic', 'underline', 'strike'],
            ['unordered', 'ordered', 'outdent', 'indent'],
            ['link', 'print'],
            ['undo', 'redo']
          ]"
        />
<!--        [{-->
<!--        label: $q.lang.editor.formatting,-->
<!--        icon: $q.iconSet.editor.formatting,-->
<!--        list: 'no-icons',-->
<!--        options: ['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6']-->
<!--        },-->
<!--        {-->
<!--        label: $q.lang.editor.fontSize,-->
<!--        icon: $q.iconSet.editor.fontSize,-->
<!--        fixedLabel: true,-->
<!--        fixedIcon: true,-->
<!--        list: 'no-icons',-->
<!--        options: ['size-1', 'size-2', 'size-3', 'size-4', 'size-5', 'size-6', 'size-7']-->
<!--        }],-->
      </q-card-section>
    </input-dialog-without-keydown>
  </q-dialog>
</template>

<script setup>
import { onMounted, onUnmounted, reactive, ref, watch } from 'vue'

import {useRLGSettingsStore} from "@/stores/RLG/settings-store";
import {useRLGPagesStore} from "@/stores/RLG/page-store";

import {getNewNote} from "@/data/RLG/dataService";
import {copyObject} from "@/data/RLG/dataUtils";

import InputDialogWithoutKeydown from "@/components/general/InputDialogWithoutKeydown.vue";
import RichTextView from "@/components/general/RichTextView.vue";
import {contentMaxWidth} from "@/utils/layoutUtils";

// region PROPS

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// endregion

// region VARIABLES

// framework
const rlgSettingsStore = useRLGSettingsStore()
const rlgPagesStore = useRLGPagesStore()

// local
const modelData = ref({})
const noteData = ref(getNewNote())

const openDialog = reactive({
  edit: false
})
const windowWidth = ref(window.innerWidth)

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      modelData.value = entry.data[0]
      if (modelData.value) {
        noteData.value = copyObject(modelData.value)
      }
    }
  }
})

/**
 * Every time the module is changed, write it into the local storage
 */
watch(() => modelData.value, () => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      entry.data[0].note = modelData.value.note
      rlgPagesStore.saveStore()
    }
  }
}, { deep: true })

// Listener nur anhängen, solange der Dialog offen ist
watch(() => openDialog.edit, (isOpen) => {
  if (isOpen) {
    document.addEventListener('keydown', handleEnterSave)
  } else {
    document.removeEventListener('keydown', handleEnterSave)
  }
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleEnterSave)
})

// endregion

// region FUNCTIONS

/**
 * Handle Enter in the note dialog: save, even if the editor has no focus yet
 * (focus sits on the dialog container right after opening).
 * Buttons keep their normal Enter behaviour (toolbar, save, cancel).
 * @param event Keyboard event
 */
function handleEnterSave (event) {
  if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) {
    return
  }

  if (event.target?.closest?.('button')) {
    return
  }

  event.preventDefault()

  saveNote()
}

/**
 * Save the edited note
 */
function saveNote () {
  modelData.value.note = noteData.value.note

  openDialog.edit = false
}

/**
 * Reset the note edit mask, if the edit was canceled
 */
function resetNoteMask () {
  noteData.value = getNewNote()
  noteData.value = copyObject(modelData.value)
}

// endregion
</script>
