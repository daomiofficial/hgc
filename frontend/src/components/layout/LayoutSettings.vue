<template>
  <q-btn
    flat
    round
    dense
    icon="settings"
  >
    <q-menu>
      <q-list style="min-width: 240px">
        <q-item-label
          header
          class="layout-settings__header"
        >
          Layout-Einstellungen
        </q-item-label>

        <!-- SETTING: REVEAL LAYOUT HEADER -->
        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.revealLayoutHeader = !storeConfig.settings.revealLayoutHeader"
        >
          <q-item-section>
            Header beim Scrollen ausblenden
          </q-item-section>

          <q-item-section side>
            <q-toggle
              v-model="storeConfig.settings.revealLayoutHeader"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <!-- SETTING: DARK MODE -->
        <q-item-label
          header
          class="layout-settings__header"
        >
          Erscheinungsbild
        </q-item-label>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.darkmodeActive = true"
        >
          <q-item-section>
            Dunkel
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.darkmodeActive"
              :val="true"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.darkmodeActive = false"
        >
          <q-item-section>
            Hell
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.darkmodeActive"
              :val="false"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.darkmodeActive = null"
        >
          <q-item-section>
            System
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.darkmodeActive"
              :val="null"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <!-- SETTING: BACKGROUND STARS -->
        <q-item-label
          header
          class="layout-settings__header"
        >
          Background Stars
        </q-item-label>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.backgroundStars = 'off'"
        >
          <q-item-section>
            Aus
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.backgroundStars"
              val="off"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.backgroundStars = 'background'"
        >
          <q-item-section>
            Im Hintergrund
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.backgroundStars"
              val="background"
              @click.stop
            />
          </q-item-section>
        </q-item>

        <q-item
          clickable
          dense
          class="layout-settings__option"
          @click="storeConfig.settings.backgroundStars = 'overlay'"
        >
          <q-item-section>
            Über dem Inhalt
          </q-item-section>

          <q-item-section side>
            <q-radio
              dense
              v-model="storeConfig.settings.backgroundStars"
              val="overlay"
              @click.stop
            />
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {useStoreConfig} from '@/stores/storeConfig'

// region VARIABLES

const storeConfig = useStoreConfig()

// endregion
</script>

<style scoped>
.layout-settings__header {
  padding-top: 8px;
  padding-bottom: 4px;
}

.layout-settings__option {
  min-height: 28px;
  padding-top: 0;
  padding-bottom: 0;
}
</style>
