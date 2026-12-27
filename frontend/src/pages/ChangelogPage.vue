<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('changelog.title')"/>

      <wrapper-text-block
        v-if="entries.length"
        class="changelog-body"
      >
        <ChangelogCommitList :entries="entries"/>

        <q-expansion-item
          v-if="archiveEntries.length"
          v-model="archiveOpen"
          dense
          class="changelog-archive"
          icon="mdi-history"
          :label="$t('changelog.archiveTitle')"
          :caption="$t('changelog.archiveCaption')"
        >
          <ChangelogCommitList
            v-if="archiveOpen"
            :entries="archiveEntries"
            archive
            class="changelog-archive__list"
          />
        </q-expansion-item>
      </wrapper-text-block>

      <wrapper-info-text v-else>
        {{ $t('changelog.empty') }}
      </wrapper-info-text>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'

import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import WrapperInfoText from '@/components/wrapper/WrapperInfoText.vue'
import ChangelogCommitList from '@/components/general/ChangelogCommitList.vue'

/*
 * `changelog.md` und `changelog-archive.md` werden vor dev/build aus dem
 * Repo-Root kopiert (scripts/sync-changelog.mjs, erzeugt von
 * scripts/update-changelog.mjs) und sind gitignored.
 *
 * Bewusst per `import.meta.glob`: Fehlen die Dateien (frischer Clone, direkter
 * quasar-Aufruf ohne npm-Pre-Skript), bricht der Build nicht.
 */
const changelogFiles = import.meta.glob('/src/data/changelog.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

const archiveFiles = import.meta.glob('/src/data/changelog-archive.md', {
  query: '?raw',
  import: 'default',
  eager: true
})

const changelogMd = Object.values(changelogFiles)[0] ?? ''
const archiveMd = Object.values(archiveFiles)[0] ?? ''

const archiveOpen = ref(false)

const COMMIT_MARKER = /^<!--\s*hgc-commit:([0-9a-f]{7,40})\s*-->$/
const EXPLAIN_START = '<!-- hgc-explain:start -->'
const EXPLAIN_END = '<!-- hgc-explain:end -->'
const HEADING_PATTERN = /^###\s+([0-9a-f]{7,40})\s+·\s+(.+)$/

function parseCommitChangelog(markdown) {
  const entries = []
  const lines = String(markdown ?? '').split(/\r?\n/)
  let current = null
  let mode = ''

  const finish = () => {
    if (!current) {
      return
    }

    const message = current.messageLines.join('\n').trim()
    const explanation = current.explanationLines.join('\n').trim()

    if (current.hash && message) {
      entries.push({
        hash: current.hash,
        short: current.short || current.hash.slice(0, 7),
        date: current.date,
        message,
        explanation
      })
    }

    current = null
    mode = ''
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim()
    const marker = COMMIT_MARKER.exec(trimmed)

    if (marker) {
      finish()
      current = {
        hash: marker[1],
        short: '',
        date: '',
        messageLines: [],
        explanationLines: []
      }
      mode = 'heading'
      continue
    }

    if (!current) {
      continue
    }

    if (trimmed === EXPLAIN_START) {
      mode = 'explain'
      continue
    }

    if (trimmed === EXPLAIN_END) {
      mode = 'after'
      continue
    }

    if (mode === 'heading') {
      const heading = HEADING_PATTERN.exec(trimmed)

      if (heading) {
        current.short = heading[1]
        current.date = heading[2]
      }

      mode = 'message'
      continue
    }

    if (mode === 'explain') {
      current.explanationLines.push(rawLine)
      continue
    }

    if (mode === 'after') {
      continue
    }

    if (trimmed.startsWith('## ')) {
      finish()
      continue
    }

    current.messageLines.push(rawLine)
  }

  finish()

  return entries
}

const md = new MarkdownIt({
  linkify: true,
  breaks: false
})

function decorateEntries(list) {
  return list.map(entry => ({
    ...entry,
    explanationHtml: entry.explanation
      ? DOMPurify.sanitize(md.render(entry.explanation))
      : ''
  }))
}

const entries = computed(() =>
  decorateEntries(parseCommitChangelog(changelogMd))
)

const archiveEntries = computed(() =>
  decorateEntries(parseCommitChangelog(archiveMd))
)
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
}

.changelog-archive {
  margin-top: 16px;

  :deep(.q-item__label) {
    font-size: 0.85rem;
    font-weight: 600;
  }

  :deep(.q-item__label--caption) {
    font-size: 0.7rem;
    opacity: 0.6;
  }
}

.changelog-archive__list {
  margin-top: 8px;
}

body.body--dark .changelog-body {
  :deep(h2) {
    border-top-color: rgba(255, 255, 255, 0.14);
  }
}
</style>
