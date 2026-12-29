<template>
  <q-page>
    <wrapper-card>
      <wrapper-header :title="$t('changelog.title')"/>

      <wrapper-text-block
        v-if="entries.length"
        class="changelog-body"
      >
        <div class="changelog-versioning">
          <div class="changelog-versioning__title">{{ versioningInfo.title }}</div>
          <div class="changelog-versioning__muted">
            <template
              v-for="(part, index) in versioningInfo.schemeParts"
              :key="index"
            >
              <span
                v-if="part.term"
                class="changelog-versioning__term"
              >{{ part.text }}</span>
              <span v-else>{{ part.text }}</span>
            </template>
          </div>
          <div class="changelog-versioning__example">
            <span class="changelog-versioning__muted">{{ versioningInfo.exampleLead }}</span>
            <span class="changelog-versioning__example-version">{{ versioningInfo.exampleVersion }}</span>
            <span class="changelog-versioning__muted">{{ versioningInfo.exampleTail }}</span>
          </div>
        </div>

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
import {getBuildInfoLine} from '@/services/buildInfo'
import {getGlobalLanguage} from '@/utils/browserUtils'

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
const HEADING_PATTERN = /^###\s+(V\d+\.\d+\.\d+\.\d+)\s+·\s+(.+)$/
const LEGACY_HEADING_PATTERN = /^###\s+([0-9a-f]{7,40})\s+·\s+(.+)$/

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
        version: current.version,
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
        version: '',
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
      const legacyHeading = heading ? null : LEGACY_HEADING_PATTERN.exec(trimmed)

      if (heading) {
        current.version = heading[1]
        current.short = current.hash.slice(0, 7)
        current.date = heading[2]
      } else if (legacyHeading) {
        current.short = legacyHeading[1]
        current.date = legacyHeading[2]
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

const versioningInfo = computed(() => {
  const buildLine = String(getBuildInfoLine() || '').replace(/^V/, '')
  const buildMatch = /^\d+\.\d+\.\d+\.\d+$/.test(buildLine)
  const latest = buildMatch
    ? buildLine
    : (entries.value[0]?.version?.replace(/^V/, '') || '0.8.0.143')
  const parts = latest.split('.')
  const build = parts.at(-1) || '0'
  const appVersion = parts.slice(0, 3).join('.') || '0.8.0'
  const isGerman = getGlobalLanguage() === 'de'

  const placeholderParts = [
    {text: 'XX', term: true},
    {text: '.'},
    {text: 'XX', term: true},
    {text: '.'},
    {text: 'XX', term: true},
    {text: '.'},
    {text: 'XX', term: true}
  ]
  const schemeParts = isGerman
    ? [
        ...placeholderParts,
        {text: ': erste drei = App-Version ('},
        {text: 'Major', term: true},
        {text: '/'},
        {text: 'Minor', term: true},
        {text: '/'},
        {text: 'Patch', term: true},
        {text: '), letzte = '},
        {text: 'Commit-Nummer', term: true}
      ]
    : [
        ...placeholderParts,
        {text: ': first three = app version ('},
        {text: 'major', term: true},
        {text: '/'},
        {text: 'minor', term: true},
        {text: '/'},
        {text: 'patch', term: true},
        {text: '), last = '},
        {text: 'commit number', term: true}
      ]

  return {
    title: isGerman ? 'Versionierung' : 'Versioning',
    schemeParts,
    exampleLead: isGerman ? 'z. B.' : 'e.g.',
    exampleVersion: latest,
    exampleTail: isGerman
      ? `= Version ${appVersion} nach ${build} Commits.`
      : `= version ${appVersion} after ${build} commits.`
  }
})
</script>

<style scoped lang="scss">
.changelog-body {
  text-align: left;

  .changelog-versioning {
    margin-bottom: 10px;

    font-size: 0.72rem;
    line-height: 1.4;
  }

  .changelog-versioning__title {
    margin-bottom: 2px;

    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    opacity: 0.65;
  }

  .changelog-versioning__muted {
    opacity: 0.65;
  }

  .changelog-versioning__term {
    text-decoration: underline;
    text-decoration-color: var(--q-secondary);
    text-decoration-thickness: 1.5px;
    text-underline-offset: 2px;
  }

  .changelog-versioning__example-version {
    margin: 0 2px;

    color: var(--q-secondary);

    font-weight: 700;
  }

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
