<!--
  `/buffs` – Inventar-Liste (Prototyp/Testseite).

  Klick auf einen Buff aktiviert/deaktiviert ihn und startet/stoppt die
  verlinkte Animation (`BuffAnimationOverlay`). Der Aktiv-Zustand lebt nur
  in dieser Seite (Session, keine Persistenz, noch keine Trigger/Engine).
-->
<template>
  <q-page>
    <WrapperCard>
      <WrapperHeader title="Buffs" />

      <WrapperTextBlock class="buffs-page__intro text-body2">
        {{ text({
          de: 'Buff-Inventar: Klick auf einen Eintrag aktiviert oder deaktiviert den Buff und spielt seine verlinkte Animation ab. Der Status gilt nur für diese Testseite.',
          en: 'Buff inventory: click an entry to toggle the buff on/off and play its linked animation. State is local to this test page.'
        }) }}
      </WrapperTextBlock>

      <div class="buffs-page__toolbar">
        <span class="buffs-page__count">
          {{ text({de: 'Aktiv', en: 'Active'}) }}: {{ activeCount }} / {{ BUFF_CATALOG.length }}
        </span>

        <BtnWrapper
          v-if="activeCount > 0"
          icon="mdi-power-off"
          :label="text({de: 'Alle aus', en: 'Clear all'})"
          size="30"
          @click="clearActiveBuffs"
        />
      </div>

      <q-list
        class="buffs-inventory"
        separator
      >
        <q-item
          v-for="buff in BUFF_CATALOG"
          :key="buff.id"
          clickable
          v-ripple
          class="buffs-inventory__item"
          :class="{'buffs-inventory__item--active': isBuffActive(buff.id)}"
          :style="{'--buff-accent': buff.accent}"
          :aria-pressed="isBuffActive(buff.id)"
          @click="toggleBuff(buff.id)"
        >
          <q-item-section avatar>
            <span class="buffs-inventory__icon">
              <q-icon
                :name="buff.icon"
                size="22px"
              />
            </span>
          </q-item-section>

          <q-item-section>
            <div class="buffs-inventory__head">
              <span class="buffs-inventory__title">{{ text(buff.title) }}</span>
              <span class="buffs-inventory__category">{{ text(buff.category) }}</span>
            </div>

            <div class="buffs-inventory__desc">{{ text(buff.description) }}</div>

            <div class="buffs-inventory__meta">
              <q-icon
                name="mdi-movie-open-outline"
                size="12px"
              />
              <span>{{ buff.animationCode }} · {{ text(buff.animationLabel) }}</span>
            </div>
          </q-item-section>

          <q-item-section side>
            <span
              class="buffs-inventory__state"
              :class="{'buffs-inventory__state--on': isBuffActive(buff.id)}"
            >
              <q-icon
                :name="isBuffActive(buff.id)
                  ? 'mdi-toggle-switch'
                  : 'mdi-toggle-switch-off-outline'"
                size="26px"
              />
              <span>{{ isBuffActive(buff.id)
                ? text({de: 'An', en: 'On'})
                : text({de: 'Aus', en: 'Off'}) }}</span>
            </span>
          </q-item-section>
        </q-item>
      </q-list>
    </WrapperCard>

    <BuffAnimationOverlay
      v-for="buff in BUFF_CATALOG"
      :key="`buff-overlay-${buff.id}`"
      :active="isBuffActive(buff.id)"
      :animation="buff.animation"
    />
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import BuffAnimationOverlay from '@/components/buffs/BuffAnimationOverlay.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import WrapperTextBlock from '@/components/wrapper/WrapperTextBlock.vue'
import {BUFF_CATALOG} from '@/data/buffs/buffCatalog'
import {getGlobalLanguage} from '@/utils/browserUtils'

const isGerman = computed(() => getGlobalLanguage() === 'de')
const activeBuffIds = ref([])

const activeCount = computed(() => activeBuffIds.value.length)

function text(entry) {
  return isGerman.value ? entry.de : entry.en
}

function isBuffActive(id) {
  return activeBuffIds.value.includes(id)
}

function toggleBuff(id) {
  activeBuffIds.value = isBuffActive(id)
    ? activeBuffIds.value.filter(item => item !== id)
    : [...activeBuffIds.value, id]
}

function clearActiveBuffs() {
  activeBuffIds.value = []
}
</script>

<style scoped lang="scss">
.buffs-page__intro {
  padding: 0 16px 12px;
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

.buffs-inventory {
  margin: 0 16px 16px;

  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 12px;

  overflow: hidden;
}

.buffs-inventory__item {
  --buff-accent: var(--q-primary);

  min-height: 68px;

  background: color-mix(in srgb, var(--buff-accent) 3%, transparent);

  transition:
    background-color 160ms ease,
    box-shadow 160ms ease;
}

.buffs-inventory__item--active {
  background: color-mix(in srgb, var(--buff-accent) 12%, transparent);

  box-shadow: inset 3px 0 0 var(--buff-accent);
}

.buffs-inventory__icon {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 40px;
  height: 40px;

  border: 1px solid color-mix(in srgb, var(--buff-accent) 38%, transparent);
  border-radius: 10px;

  background:
    radial-gradient(
      circle at 35% 25%,
      color-mix(in srgb, var(--buff-accent) 28%, transparent),
      transparent 70%
    ),
    color-mix(in srgb, var(--buff-accent) 8%, transparent);

  color: var(--buff-accent);
}

.buffs-inventory__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.buffs-inventory__title {
  font-size: 13px;
  font-weight: 600;
}

.buffs-inventory__category {
  padding: 1px 6px;

  border: 1px solid color-mix(in srgb, var(--buff-accent) 35%, transparent);
  border-radius: 999px;

  color: color-mix(in srgb, var(--buff-accent) 75%, currentColor);

  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.buffs-inventory__desc {
  margin-top: 2px;

  font-size: 11px;
  line-height: 1.35;
  opacity: 0.72;
}

.buffs-inventory__meta {
  display: flex;
  align-items: center;
  gap: 4px;

  margin-top: 4px;

  font-size: 10px;
  opacity: 0.58;
}

.buffs-inventory__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;

  min-width: 38px;

  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  opacity: 0.55;

  transition:
    color 160ms ease,
    opacity 160ms ease;
}

.buffs-inventory__state--on {
  color: var(--buff-accent);

  opacity: 1;
}

@media (max-width: 600px) {
  .buffs-page__intro {
    padding: 0 12px 12px;
  }

  .buffs-page__toolbar {
    padding: 0 12px 8px;
  }

  .buffs-inventory {
    margin: 0 12px 12px;
  }
}
</style>
