<template>
  <div v-if="lang === getGlobalLanguage()">
    <q-item
      v-if="!subLinks || subLinks.length === 0"
      clickable
      :to="link"
    >
      <q-item-section
        v-if="icon"
        avatar
      >
        <q-icon :name="icon" />
      </q-item-section>

      <q-item-section>
        <q-item-label>{{ title }}</q-item-label>
        <q-item-label caption>{{ caption }}</q-item-label>
      </q-item-section>
    </q-item>

    <q-expansion-item
      v-else
      :label="title"
      :caption="caption"
      :icon="icon || undefined"
      group="nav-sub-links"
      expand-separator
    >
      <q-item
        v-if="link && link !== '#'"
        clickable
        :to="link"
        dense
        class="q-pl-lg"
      >
        <q-item-section>
          <q-item-label>{{ title }}</q-item-label>
          <q-item-label caption>{{ caption }}</q-item-label>
        </q-item-section>
      </q-item>

      <q-item
        v-for="subLink in subLinks"
        :key="subLink.link || subLink.title"
        v-show="!subLink.lang || subLink.lang === getGlobalLanguage()"
        clickable
        :to="subLink.link"
        dense
        class="q-pl-lg"
      >
        <q-item-section
          v-if="subLink.icon"
          avatar
        >
          <q-icon :name="subLink.icon" />
        </q-item-section>

        <q-item-section>
          <q-item-label>{{ subLink.title }}</q-item-label>
          <q-item-label v-if="subLink.caption" caption>{{ subLink.caption }}</q-item-label>
        </q-item-section>
      </q-item>
    </q-expansion-item>
  </div>
</template>

<script setup>
import { getGlobalLanguage } from '@/utils/browserUtils'

defineProps({
  title: { type: String, required: true },
  caption: { type: String, default: '' },
  link: { type: String, default: '#' },
  icon: { type: String, default: '' },
  lang: { type: String, default: '' },
  subLinks: { type: Array, default: () => [] }
})
</script>
