<!--
  `/buffs` – Buff-Inventar nach Gruppen.

  Varianten einer Gruppe (z. B. Feuer 1–3) stehen kompakt nebeneinander;
  ein Klick aktiviert den Buff (Vorschau 30 s) bzw. deaktiviert ihn, ein
  anderer Buff derselben Gruppe ersetzt den bisherigen. HUD und Animationen
  laufen global über `BuffRuntimeLayer`.
-->
<template>
  <q-page>
    <WrapperCard>
      <WrapperHeader title="Buffs">
        <template #title-icon>
          <q-icon
            name="mdi-widgets-outline"
            size="1em"
            class="buffs-page__title-icon"
          />
        </template>

        <template #actions>
          <BtnWrapper
            icon="mdi-cog-outline"
            :size="32"
            :aria-label="text({de: 'Einstellungen', en: 'Settings'})"
            @click="settingsOpen = !settingsOpen"
          >
            <q-tooltip>{{ text({de: 'Einstellungen', en: 'Settings'}) }}</q-tooltip>

            <QMenuWrapper
              v-model="settingsOpen"
              no-parent-event
              anchor="bottom right"
              self="top right"
            >
              <div class="buffs-page__menu q-pa-sm">
                <q-toggle
                  v-model="storeConfig.settings.buffAnimationsEnabled"
                  color="primary"
                  dense
                  :label="text({
                    de: 'Buffs aktivieren (Animationen)',
                    en: 'Activate buffs (animations)'
                  })"
                  @update:model-value="storeConfig.saveStore()"
                />

                <q-toggle
                  :model-value="showBuffWindowEffective"
                  :disable="storeConfig.settings.buffAnimationsEnabled !== true"
                  color="primary"
                  dense
                  :label="text({de: 'Buff-HUD anzeigen', en: 'Show buff HUD'})"
                  @update:model-value="value => {
                    storeConfig.settings.showBuffWindow = value === true
                    storeConfig.saveStore()
                  }"
                />

                <div class="buffs-page__menu-desc">
                  {{ text({
                    de: 'Buff-Inventar nach Gruppen: Klick auf eine Kachel aktiviert den Buff, ein anderer derselben Gruppe ersetzt ihn. Animationen laufen weiter, das Buff-HUD zeigt aktive Buffs unten rechts.',
                    en: 'Buff inventory by group: click a tile to activate the buff; another buff in the same group replaces it. Animations keep running and the buff HUD shows active buffs at the bottom right.'
                  }) }}
                </div>

                <q-separator class="q-my-sm"/>

                <div class="buffs-page__menu-toggles">
                  <q-toggle
                    v-model="storeConfig.settings.animationOverHeader"
                    color="primary"
                    dense
                    :label="text({
                      de: 'Animation über Header',
                      en: 'Animation over header'
                    })"
                    @update:model-value="storeConfig.saveStore()"
                  />

                  <q-toggle
                    v-model="storeConfig.settings.vignetteEnabled"
                    color="primary"
                    dense
                    :label="text({de: 'Vignette', en: 'Vignette'})"
                    @update:model-value="storeConfig.saveStore()"
                  />
                </div>
              </div>
            </QMenuWrapper>
          </BtnWrapper>

          <BtnWrapper
            icon="mdi-open-in-new"
            :size="32"
            to="/tools-test"
            class="q-ml-xs"
            :aria-label="text({
              de: 'Animationstests öffnen',
              en: 'Open animation tests'
            })"
          >
            <q-tooltip>
              {{ text({
                de: 'Animationstests öffnen',
                en: 'Open animation tests'
              }) }}
            </q-tooltip>
          </BtnWrapper>
        </template>
      </WrapperHeader>

      <div class="buffs-page__subtitle">
        {{ text({de: 'Animationstests', en: 'Animation tests'}) }}
      </div>

      <div class="buffs-page__toolbar">
        <span class="buffs-page__count">
          {{ text({de: 'Aktiv', en: 'Active'}) }}: {{ activeCount }} / {{ totalCount }}
        </span>

        <BtnWrapper
          v-if="activeCount > 0"
          icon="mdi-close"
          :label="text({de: 'Alle aus', en: 'Clear all'})"
          size="30"
          @click="clearActiveBuffs"
        />
      </div>

      <div class="buffs-groups">
        <div
          v-for="group in groups"
          :key="group.id"
          class="buffs-group"
          :style="{'--group-accent': group.buffs[0]?.accent || 'var(--q-primary)'}"
        >
          <div class="buffs-group__head">
            <div class="buffs-group__heading">
              <q-icon
                :name="group.buffs[0]?.icon || 'mdi-star-outline'"
                size="16px"
                class="buffs-group__icon"
              />

              <span class="buffs-group__title">
                {{ text(group.buffs[0]?.category || {de: 'Buffs', en: 'Buffs'}) }}
              </span>
            </div>

            <span class="buffs-group__count">
              {{ activeInGroup(group) }} / {{ group.buffs.length }}
              {{ text({de: 'aktiv', en: 'active'}) }}
            </span>
          </div>

          <div
            class="buffs-group__grid"
            :style="{'--group-columns': group.buffs.length}"
          >
            <q-item
              v-for="buff in group.buffs"
              :key="buff.id"
              clickable
              v-ripple
              class="buffs-group__card"
              :class="{'buffs-group__card--active': isBuffActive(buff.id)}"
              :style="{'--buff-accent': buff.accent}"
              :aria-pressed="isBuffActive(buff.id)"
              :aria-label="`${text(buff.title)} – ${isBuffActive(buff.id)
                ? text({de: 'aktiv', en: 'active'})
                : text({de: 'aus', en: 'off'})}`"
              @click="toggleBuff(buff.id)"
            >
              <div class="buffs-group__card-top">
                <span class="buffs-group__card-icon">
                  <q-icon
                    :name="buff.icon"
                    :size="`${cardIconSize(buff)}px`"
                  />
                </span>

                <span
                  class="buffs-group__state"
                  :class="{'buffs-group__state--on': isBuffActive(buff.id)}"
                >
                  <q-icon
                    :name="isBuffActive(buff.id)
                      ? 'mdi-check-circle'
                      : 'mdi-circle-outline'"
                    size="14px"
                  />
                </span>
              </div>

              <div class="buffs-group__card-title">
                {{ text(buff.title) }}
              </div>

              <div class="buffs-group__card-footer">
                <div class="buffs-group__card-meta">
                  <q-icon
                    name="mdi-movie-open-outline"
                    size="10px"
                  />
                  <span class="buffs-group__card-meta-text">
                    <!-- Nativer Button: Inline-Code-Label im Kartentext, kein QBtn-Padding. -->
                    <button
                      type="button"
                      class="buffs-group__card-code"
                      :aria-label="text({
                        de: `Animation ${buff.animationCode} im Test öffnen`,
                        en: `Open animation ${buff.animationCode} in test page`
                      })"
                      @click.stop="openAnimationTest(buff)"
                      @pointerdown.stop
                    >{{ buff.animationCode }}</button>
                    · {{ text(buff.animationLabel) }}
                  </span>
                </div>

                <MiniInfoIcon
                  :text="text(buff.description)"
                  size="12px"
                  class="buffs-group__card-info"
                  @click.stop
                  @pointerdown.stop
                />
              </div>
            </q-item>
          </div>
        </div>
      </div>
    </WrapperCard>
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useRouter} from 'vue-router'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import MiniInfoIcon from '@/components/general/MiniInfoIcon.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {
  BUFF_CATALOG,
  BUFF_GROUPS,
  BUFF_PREVIEW_DURATION_MS,
  getBuffById,
  getBuffGroups
} from '@/data/buffs/buffCatalog'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreBuffRuntime} from '@/stores/buffs/storeBuffRuntime'
import {getGlobalLanguage} from '@/utils/browserUtils'

const isGerman = computed(() => getGlobalLanguage() === 'de')
const router = useRouter()
const storeConfig = useStoreConfig()
const buffRuntime = useStoreBuffRuntime()
// Glück (Coins) ist vorerst von der Buffs-Page ausgeblendet; Katalog und
// Tools-Test-Einträge bleiben unverändert.
const visibleCatalog = BUFF_CATALOG.filter(buff => buff.group !== BUFF_GROUPS.COINS)
const visibleBuffIds = new Set(visibleCatalog.map(buff => buff.id))
const groups = computed(() => getBuffGroups(visibleCatalog))
const settingsOpen = ref(false)

const activeCount = computed(() => (
  buffRuntime.active.filter(entry => visibleBuffIds.has(entry.buffId)).length
))
const totalCount = visibleCatalog.length
const showBuffWindowEffective = computed(() => (
  storeConfig.settings.buffAnimationsEnabled === true &&
  storeConfig.settings.showBuffWindow === true
))

function text(entry) {
  return isGerman.value ? entry.de : entry.en
}

function isBuffActive(id) {
  return buffRuntime.isBuffActive(id)
}

function activeInGroup(group) {
  const activeIds = new Set(buffRuntime.active.map(entry => entry.buffId))

  return group.buffs.filter(buff => activeIds.has(buff.id)).length
}

function cardIconSize(buff) {
  return Math.round((Number(buff.iconSize) || 22) * 0.85)
}

function toggleBuff(id) {
  if (isBuffActive(id)) {
    buffRuntime.deactivate(id)
    return
  }

  const buff = getBuffById(id)
  const durationMs = Number(buff?.durationMs) || BUFF_PREVIEW_DURATION_MS

  buffRuntime.activate(id, {
    durationMs,
    source: 'buffs-page'
  })
}

function clearActiveBuffs() {
  buffRuntime.clear()
}

function openAnimationTest(buff) {
  const code = String(buff?.animationCode || '').trim()

  if (!code) {
    return
  }

  router.push({
    path: '/tools-test',
    query: {anim: code}
  }).catch(() => {})
}
</script>

<style scoped lang="scss">
.buffs-page__title-icon {
  flex: none;
  color: var(--q-primary);
}

.buffs-page__menu {
  width: 280px;
  max-width: min(320px, calc(100vw - 32px));
}

.buffs-page__menu-desc {
  margin-top: 6px;
  font-size: 11px;
  line-height: 1.4;
  opacity: 0.68;
  white-space: normal;
}

.buffs-page__menu-toggles {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.buffs-page__subtitle {
  padding: 0 16px 8px;

  font-size: 12px;
  line-height: 1.3;
  letter-spacing: 0.02em;
  opacity: 0.62;
}

.buffs-page__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  padding: 0 16px 8px;
}

.buffs-page__count {
  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.buffs-groups {
  display: flex;
  flex-direction: column;
  gap: 6px;

  margin: 0 16px 16px;
}

.buffs-group {
  --group-accent: var(--q-primary);

  padding: 6px 8px 7px;

  border: 1px solid color-mix(in srgb, currentColor 11%, transparent);
  border-radius: 10px;

  background: color-mix(in srgb, var(--group-accent) 3%, transparent);
}

.buffs-group__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  margin-bottom: 5px;
}

.buffs-group__heading {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.buffs-group__icon {
  flex: none;
  color: var(--group-accent);
  opacity: 0.85;
}

.buffs-group__title {
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.buffs-group__count {
  flex: none;
  font-size: 9px;
  opacity: 0.6;
  white-space: nowrap;
}

.buffs-group__grid {
  display: grid;
  grid-template-columns: repeat(var(--group-columns, 1), minmax(0, 1fr));
  gap: 5px;
}

.buffs-group__card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 3px;

  min-width: 0;
  min-height: 0;
  padding: 5px 6px;

  border: 1px solid color-mix(in srgb, currentColor 11%, transparent);
  border-radius: 8px;

  background: color-mix(in srgb, var(--buff-accent) 3%, transparent);
  color: inherit;

  white-space: normal;

  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    box-shadow 140ms ease;
}

.buffs-group__card:hover {
  border-color: color-mix(in srgb, var(--buff-accent) 45%, transparent);
  background: color-mix(in srgb, var(--buff-accent) 8%, transparent);
}

.buffs-group__card--active {
  border-color: color-mix(in srgb, var(--buff-accent) 58%, transparent);

  background: color-mix(in srgb, var(--buff-accent) 13%, transparent);

  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--buff-accent) 24%, transparent),
    0 3px 10px color-mix(in srgb, var(--buff-accent) 12%, transparent);
}

.buffs-group__card-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 3px;
}

.buffs-group__card-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 30px;
  height: 30px;
  flex: none;

  border: 1px solid color-mix(in srgb, var(--buff-accent) 38%, transparent);
  border-radius: 7px;

  background:
    radial-gradient(
      circle at 35% 25%,
      color-mix(in srgb, var(--buff-accent) 28%, transparent),
      transparent 70%
    ),
    color-mix(in srgb, var(--buff-accent) 8%, transparent);

  color: var(--buff-accent);
}

.buffs-group__state {
  display: flex;
  flex: none;

  opacity: 0.45;

  transition: opacity 140ms ease, color 140ms ease;
}

.buffs-group__state--on {
  color: var(--buff-accent);
  opacity: 1;
}

.buffs-group__card-title {
  min-width: 0;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.2;
}

.buffs-group__card-footer {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 3px;

  margin-top: auto;
}

.buffs-group__card-info {
  flex: none;
  margin-left: auto;
  padding: 0;
}

.buffs-group__card-meta {
  display: flex;
  flex: 1 1 auto;
  align-items: flex-start;
  gap: 3px;

  min-width: 0;

  font-size: 8.5px;
  line-height: 1.2;
  opacity: 0.55;
  overflow-wrap: anywhere;
}

.buffs-group__card-meta .q-icon {
  flex: none;
  margin-top: 1px;
}

.buffs-group__card-meta-text {
  min-width: 0;
}

.buffs-group__card-code {
  display: inline;
  width: auto;
  height: auto;
  min-width: 0;
  min-height: 0;
  margin: 0;
  padding: 0;
  border: 0 !important;
  border-radius: 0;
  background: transparent !important;
  box-shadow: none !important;
  appearance: none;
  -webkit-appearance: none;
  color: inherit;
  font: inherit;
  line-height: inherit;
  letter-spacing: inherit;
  text-align: inherit;
  text-transform: inherit;
  text-shadow: none;
  text-decoration: underline;
  text-underline-offset: 1px;
  vertical-align: baseline;
  cursor: pointer;
}

.buffs-group__card-code:hover,
.buffs-group__card-code:focus-visible {
  color: inherit;
  outline: none;
}

.buffs-group__card-code:focus-visible {
  text-decoration-thickness: 2px;
}

@media (max-width: 600px) {
  .buffs-page__subtitle {
    padding: 0 12px 8px;
  }

  .buffs-page__toolbar {
    padding: 0 12px 8px;
  }

  .buffs-groups {
    gap: 5px;
    margin: 0 12px 12px;
  }

  .buffs-group {
    padding: 5px 6px 6px;
  }

  .buffs-group__grid {
    gap: 4px;
  }

  .buffs-group__card {
    gap: 2px;
    padding: 4px 5px;
  }

  .buffs-group__card-icon {
    width: 27px;
    height: 27px;
  }

  .buffs-group__card-title {
    font-size: 10px;
  }

  .buffs-group__card-meta {
    font-size: 8px;
  }
}
</style>
