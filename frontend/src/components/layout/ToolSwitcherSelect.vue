<template>
  <!--
    WERKZEUG-AUSWAHL

    Seitenwechsel über dieselbe Liste wie das Header-Dropdown
    "LIFESTYLE TOOLS" (data/lifestyleTools.js). Wird dort gebraucht, wo der
    Header ausgeblendet ist – z. B. in der Skilltree-Toolbar.
  -->
  <q-select
    :model-value="currentToolLink"
    :display-value="currentToolLink ? undefined : $t('header.switchPage')"
    :options="toolOptions"
    option-label="title"
    option-value="link"
    emit-value
    map-options
    options-dense
    dense
    borderless
    class="tool-switcher-select"
    :placeholder="$t('header.switchPage')"
    :aria-label="$t('header.switchPage')"
    @update:model-value="onSelectTool"
  >
    <template #option="scope">
      <q-item v-bind="scope.itemProps">
        <q-item-section v-if="scope.opt.icon" side>
          <q-icon :name="scope.opt.icon"/>
        </q-item-section>

        <q-item-section>
          <q-item-label>{{ scope.opt.title }}</q-item-label>
        </q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script setup>
import {computed} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import {useI18n} from 'vue-i18n'

import {lifestyleTools} from '@/data/lifestyleTools'

const $router = useRouter()
const $route = useRoute()
const {t} = useI18n({useScope: 'global'})

// Labels erst beim Rendern übersetzen (Sprachwechsel wirkt sofort).
const toolOptions = computed(() => (
  lifestyleTools.map(tool => ({
    ...tool,
    title: t(tool.titleKey)
  }))
))

// Aktuelle Seite vorbelegen (leer, wenn es keine Tool-Seite ist).
const currentToolLink = computed(() => {
  const match = lifestyleTools.find(tool => $route.path === tool.link)

  return match ? match.link : null
})

function onSelectTool(link) {
  if (!link || link === $route.path) return

  $router.push(link)
}
</script>

<style scoped lang="scss">
/*
 * Optik wie die Auswahl in der Skilltree-Toolbar: bewusst ohne Rahmen,
 * neutrale Fläche, fester 36px-Rhythmus.
 */
.tool-switcher-select {
  background: #f5f5f5;
  border: 0;
  border-radius: 8px;

  :deep(.q-field__control) {
    height: 36px;
    min-height: 36px;
    padding: 0 10px;
  }

  :deep(.q-field__native) {
    color: #222;
    font-size: 14px;
  }

  :deep(.q-field__append) {
    height: 36px;
    padding-left: 4px;
  }
}

/*
 * Im Dark Mode nur eine Spur heller als die Menü-Fläche: gerade so viel,
 * dass man das Feld als Feld erkennt, ohne dass es als Kasten wirkt.
 */
body.body--dark .tool-switcher-select {
  background: rgba(255, 255, 255, 0.07);

  :deep(.q-field__native) {
    color: #f0f0f0;
  }

  :deep(.q-field__append) {
    color: #f0f0f0;
  }
}
</style>
