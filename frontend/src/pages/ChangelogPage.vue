<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('changelog.title')"/>

      <wrapper-text-block
        v-if="html"
        class="changelog-body"
      >
        <!-- Inhalt ist lokal erzeugtes Markdown, durch DOMPurify bereinigt. -->
        <div v-html="html"/>
      </wrapper-text-block>

      <wrapper-info-text v-else>
        {{ $t('changelog.empty') }}
      </wrapper-info-text>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed} from 'vue'

import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'

/*
 * `changelog.md` wird vor dev/build aus dem Repo-Root kopiert
 * (scripts/sync-changelog.mjs) und ist deshalb gitignored.
 *
 * Bewusst per `import.meta.glob` statt `import ... from '?raw'`: Fehlt die
 * Datei (frischer Clone, direkter quasar-Aufruf ohne npm-Pre-Skript), bricht
 * der Build dann NICHT – die Seite zeigt einfach den Hinweis.
 */
const changelogFiles = import.meta.glob('/src/data/changelog.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

const changelogMd = Object.values(changelogFiles)[0] ?? ''

const md = new MarkdownIt({
  linkify: true,
  breaks: false
})

const html = computed(() => {
  if (!changelogMd) {
    return ''
  }

  return DOMPurify.sanitize(md.render(changelogMd))
})
</script>

<style scoped lang="scss">
.changelog-body {
  text-align: left;

  :deep(h1) {
    font-size: 1.5rem;
    margin: 0 0 12px;
  }

  :deep(h2) {
    font-size: 1.15rem;
    margin: 24px 0 8px;
    padding-top: 12px;
    border-top: 1px solid rgba(0, 0, 0, 0.12);
  }

  :deep(h3) {
    font-size: 0.95rem;
    margin: 16px 0 6px;
    opacity: 0.9;
  }

  :deep(p),
  :deep(li) {
    font-size: 0.9rem;
    line-height: 1.5;
  }

  :deep(ul) {
    margin: 4px 0 10px;
    padding-left: 20px;
  }

  :deep(li) {
    margin-bottom: 6px;
  }

  :deep(blockquote) {
    margin: 12px 0;
    padding: 8px 12px;
    border-left: 3px solid var(--q-primary);
    background: rgba(0, 0, 0, 0.04);
    font-size: 0.85rem;
  }

  :deep(table) {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0 12px;
    font-size: 0.85rem;
  }

  :deep(th),
  :deep(td) {
    text-align: left;
    padding: 4px 8px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.1);
  }

  :deep(code) {
    font-size: 0.85em;
    padding: 1px 4px;
    border-radius: 4px;
    background: rgba(0, 0, 0, 0.06);
  }

  :deep(hr) {
    margin: 20px 0;
    border: none;
    border-top: 1px solid rgba(0, 0, 0, 0.12);
  }
}

body.body--dark .changelog-body {
  :deep(h2) {
    border-top-color: rgba(255, 255, 255, 0.14);
  }

  :deep(blockquote) {
    background: rgba(255, 255, 255, 0.06);
  }

  :deep(th),
  :deep(td) {
    border-bottom-color: rgba(255, 255, 255, 0.12);
  }

  :deep(code) {
    background: rgba(255, 255, 255, 0.1);
  }

  :deep(hr) {
    border-top-color: rgba(255, 255, 255, 0.14);
  }
}
</style>
