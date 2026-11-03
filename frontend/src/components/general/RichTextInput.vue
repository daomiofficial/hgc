<template>
  <div class="rich-text-input">
    <q-editor
      ref="editorRef"
      class="rich-text-input__editor"
      :model-value="editorValue"
      :placeholder="placeholder"
      :readonly="readonly"
      :disable="disable"
      :min-height="minHeight"
      :max-height="maxHeight"
      :toolbar="toolbar"
      :definitions="mergedDefinitions"
      :content-style="contentStyle"
      :dense="dense"
      :square="square"
      :flat="flat"
      @update:model-value="updateValue"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {sanitizeRichText} from '@/utils/richText'

// Textfarben: QEditor bringt dafür keinen fertigen Toolbar-Eintrag mit,
// `foreColor` ist aber ein natives contenteditable-Kommando.
const COLOR_DEFINITIONS = {
  'color-default': {
    tip: 'Standardfarbe',
    icon: 'mdi-format-color-text',
    handler: (event, editor) => {
      // Aktuelle Textfarbe des Editors (hell/dunkel) statt festem Hexwert.
      // `contentRef` ist Teil des internen eVm; getContentEl() hängt nur am
      // öffentlichen Component-Proxy.
      const contentEl = editor.contentRef?.value

      if (contentEl) {
        editor.runCmd('foreColor', getComputedStyle(contentEl).color)
      }
    }
  },
  'color-red': {
    cmd: 'foreColor',
    param: '#ef4444',
    icon: 'mdi-format-color-text',
    tip: 'Rot'
  },
  'color-orange': {
    cmd: 'foreColor',
    param: '#f97316',
    icon: 'mdi-format-color-text',
    tip: 'Orange'
  },
  'color-green': {
    cmd: 'foreColor',
    param: '#16a34a',
    icon: 'mdi-format-color-text',
    tip: 'Grün'
  },
  'color-blue': {
    cmd: 'foreColor',
    param: '#2563eb',
    icon: 'mdi-format-color-text',
    tip: 'Blau'
  },
  'color-purple': {
    cmd: 'foreColor',
    param: '#a855f7',
    icon: 'mdi-format-color-text',
    tip: 'Violett'
  }
}

const props = defineProps({
  // HTML (oder Altbestand als reiner Text) – wird beim Einlesen normalisiert.
  modelValue: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: ''
  },
  readonly: {
    type: Boolean,
    default: false
  },
  disable: {
    type: Boolean,
    default: false
  },
  // Leer = ca. 4 Zeilen bei 14px/1.5 (104px inkl. Editor-Padding).
  minHeight: {
    type: String,
    default: '6.5rem'
  },
  // Ab dieser Höhe scrollt der Editor intern (ca. 65 % Viewport-Höhe).
  maxHeight: {
    type: String,
    default: '65vh'
  },
  toolbar: {
    type: Array,
    default: () => [
      ['bold', 'italic', 'underline'],
      [{
        icon: 'mdi-format-color-text',
        fixedIcon: true,
        options: [
          'color-default',
          'color-red',
          'color-orange',
          'color-green',
          'color-blue',
          'color-purple'
        ]
      }],
      ['unordered', 'ordered'],
      ['removeFormat', 'undo', 'redo']
    ]
  },
  // Eigene Toolbar-Definitionen; überschreiben einzelne Farben.
  definitions: {
    type: Object,
    default: null
  },
  contentStyle: {
    type: Object,
    default: () => ({
      fontSize: '14px',
      lineHeight: '1.5'
    })
  },
  dense: {
    type: Boolean,
    default: true
  },
  square: {
    type: Boolean,
    default: false
  },
  flat: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'focus',
  'blur'
])

const editorRef = ref(null)

// Letzter Wert, den der Editor selbst abgegeben hat. Nur Werte von außen
// (Node-Wechsel, Import, Backup) werden bereinigt – sonst würde DOMPurify
// bei jedem Tastendruck das HTML neu serialisieren und den Cursor verschieben.
const lastEmitted = ref(null)

const editorValue = computed(() => {
  const raw = props.modelValue

  if (lastEmitted.value !== null && raw === lastEmitted.value) {
    return raw
  }

  return sanitizeRichText(raw)
})

const mergedDefinitions = computed(() => ({
  ...COLOR_DEFINITIONS,
  ...(props.definitions ?? {})
}))

function updateValue(value) {
  lastEmitted.value = value
  emit('update:modelValue', value)
}

defineExpose({
  focus: () => editorRef.value?.focus(),
  runCmd: (cmd, param) => editorRef.value?.runCmd(cmd, param),
  getContentEl: () => editorRef.value?.getContentEl()
})
</script>

<style scoped lang="scss">
.rich-text-input {
  &__editor {
    // Schmale Panels (360px): Toolbar umbrechen statt horizontal scrollen.
    :deep(.q-editor__toolbar) {
      flex-wrap: wrap;
      overflow: visible;
    }

    :deep(.q-editor__content) {
      overflow-wrap: anywhere;
    }

    // Die App setzt global `body { font-weight: 300 }`. Dadurch wird
    // `<b>`/`<strong>` (font-weight: bolder) nur zu 400 – Fett wäre im
    // Editor praktisch unsichtbar. Deshalb hier fest auf 700.
    :deep(.q-editor__content b),
    :deep(.q-editor__content strong) {
      font-weight: 700;
    }

    :deep(.q-editor__content i),
    :deep(.q-editor__content em) {
      font-style: italic;
    }

    :deep(.q-editor__content u) {
      text-decoration: underline;
    }

    :deep(.q-editor__content s),
    :deep(.q-editor__content strike),
    :deep(.q-editor__content del) {
      text-decoration: line-through;
    }

    // Native Auswahl färbt den Text weiß und überdeckt so die gewählte
    // Textfarbe. Transparenter Hintergrund + geerbte Farbe macht die
    // Formatierung schon während der Markierung sichtbar.
    :deep(.q-editor__content)::selection,
    :deep(.q-editor__content) ::selection {
      background: rgba(124, 58, 237, 0.35);
      color: inherit;
    }

    :deep(.q-editor) {
      border-radius: 8px;
    }
  }
}
</style>
