<!--
  - Copyright © 2023 - Nicolas Manuel Albrecht Müller (artist name: Daomi) - All rights reserved.
  -
  - Module: SleepModule.vue
  - Description: Component - Module: Sleep tracker (sleep/wake events + statistics)
  - Related docs: AI-README.md §9.4 (RLG), storeSleep.js
  -->

<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Header -->
    <q-card-section class="row items-center text-left q-pb-none">
      <BtnTabs
        v-model="activeTab"
        :options="tabOptions"
        class="sleep-tabs toolbar-btn q-mr-sm"
      />

      <div class="h-2 q-pl-sm" :style="'font-size:' + rlgSettingsStore.settings.moduleTitleSize + 'px'">
        {{ modelData.title }}
      </div>

      <q-space/>

      <!-- Ziele: Aufsteh- und Schlafenszeit (leer = kein Ziel) -->
      <q-btn
        class="toolbar-btn sleep-goal-btn q-mr-xs"
        flat
        round
        icon="mdi-cog-outline"
        :style="goalButtonStyle"
        :aria-label="$t('global.label.settings')"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>

        <q-menu
          anchor="bottom right"
          self="top right"
          class="sleep-goal-menu"
        >
          <q-list dense class="sleep-goal-list">
            <!-- Lokale Präsenz-Statistik (Default aus, nur auf diesem Gerät) -->
            <q-item class="sleep-goal-row sleep-presence-row">
              <q-item-section>
                <q-toggle
                  v-model="presenceEnabled"
                  class="sleep-presence-toggle"
                  dense
                  :label="$t('RLG.sleep.presenceToggle')"
                />

                <q-item-label caption class="sleep-presence-hint">
                  {{ $t('RLG.sleep.presenceHint') }}
                </q-item-label>
              </q-item-section>
            </q-item>

            <q-separator/>

            <q-item class="sleep-goal-row">
              <q-item-section avatar class="sleep-goal-row__icon">
                <q-icon name="mdi-target" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ $t('RLG.sleep.goalWake') }}</q-item-label>
              </q-item-section>

              <q-item-section side>
                <div class="row items-center no-wrap q-gutter-xs">
                  <q-input
                    v-model="goalWake"
                    class="sleep-goal-input"
                    type="time"
                    dense
                    outlined
                    hide-bottom-space
                  />

                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    size="sm"
                    icon="mdi-restore"
                    :disable="!goalWake"
                    :aria-label="$t('RLG.sleep.goalReset')"
                    @click.stop="goalWake = ''"
                  />
                </div>
              </q-item-section>
            </q-item>

            <q-item class="sleep-goal-row">
              <q-item-section avatar class="sleep-goal-row__icon">
                <q-icon name="mdi-target" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ $t('RLG.sleep.goalSleep') }}</q-item-label>
              </q-item-section>

              <q-item-section side>
                <div class="row items-center no-wrap q-gutter-xs">
                  <q-input
                    v-model="goalSleep"
                    class="sleep-goal-input"
                    type="time"
                    dense
                    outlined
                    hide-bottom-space
                  />

                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    size="sm"
                    icon="mdi-restore"
                    :disable="!goalSleep"
                    :aria-label="$t('RLG.sleep.goalReset')"
                    @click.stop="goalSleep = ''"
                  />
                </div>
              </q-item-section>
            </q-item>

            <q-separator/>

            <!-- Schnellmenü-Vorschläge runden (gerätespezifisch) -->
            <q-item class="sleep-goal-row sleep-round-row">
              <q-item-section>
                <q-item-label class="sleep-round-label">
                  {{ $t('RLG.sleep.quickRoundLabel') }}
                </q-item-label>

                <BtnTabs
                  v-model="quickRoundMinutes"
                  :options="quickRoundOptions"
                  spread
                  class="toolbar-btn sleep-round-tabs"
                />
              </q-item-section>
            </q-item>

            <q-separator/>

            <!-- Legacy-Statistik-Kacheln zusätzlich anzeigen (Default aus) -->
            <q-item class="sleep-goal-row sleep-chips-row">
              <q-item-section>
                <q-toggle
                  v-model="showStatChips"
                  class="sleep-presence-toggle"
                  dense
                  :label="$t('RLG.sleep.showStatChips')"
                />

                <q-item-label caption class="sleep-presence-hint">
                  {{ $t('RLG.sleep.showStatChipsHint') }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>

      <!-- Range of the statistics (3/7/14/30 days) -->
      <q-select
        v-model="rangeDays"
        class="sleep-range"
        :options="rangeOptions"
        :dense="rlgSettingsStore.settings.modulesDense"
        borderless
        options-dense
        emit-value
        map-options
      >
        <q-tooltip :delay="500">{{ $t('RLG.sleep.rangeLabel') }}</q-tooltip>
      </q-select>
    </q-card-section>

    <!-- SECTION: Tracker + Statistics -->
    <q-card-section :class="rlgSettingsStore.settings.dense ? 'q-pt-sm' : ''">
      <!-- Tab 1: Sleep (bisheriger Inhalt unverändert) -->
      <template v-if="activeTab === 'sleep'">
      <!-- Status and actions -->
      <div class="sleep-status row items-center">
        <q-icon
          :name="sleepStore.isSleeping ? 'mdi-weather-night' : 'mdi-weather-sunny'"
          size="26px"
          class="sleep-status__icon"
        />

        <div class="col sleep-status__text">
          <div class="sleep-status__state">
            {{ sleepStore.isSleeping ? $t('RLG.sleep.statusSleeping') : $t('RLG.sleep.statusAwake') }}
          </div>

          <div class="sleep-status__meta">
            <template v-if="sleepStore.lastEntry">
              {{ $t('RLG.sleep.since', {time: statusTime, duration: statusDuration}) }}
            </template>
            <template v-else>{{ $t('RLG.sleep.noEntry') }}</template>
          </div>
        </div>

        <div
          class="sleep-actions row"
          :class="{ 'sleep-actions--narrow': isNarrow }"
        >
          <!-- Eintrag nachtragen: Quadrat wie die beiden Haupt-Buttons,
               soft hervorgehoben, damit er nicht wie eine Hauptaktion wirkt. -->
          <BtnWrapper
            class="sleep-add-btn"
            icon="mdi-plus"
            square
            :radius="3"
            :size="rlgSettingsStore.settings.modulesDense ? 32 : 36"
            color="primary"
            background="var(--sleep-add-bg)"
            foreground="var(--q-primary)"
            :aria-label="$t('RLG.sleep.addEntry')"
            @click="openNewEntry()"
          >
            <q-tooltip :delay="300">{{ $t('RLG.sleep.addEntry') }}</q-tooltip>
          </BtnWrapper>

          <div class="sleep-main-actions row">
            <!-- Aufwachen steht links; hervorgehoben ist immer der nächste
                 sinnvolle Schritt und der aktuell „aktive" Button ist
                 gesperrt (man kann nicht aufwachen, wenn man wach ist). -->
            <q-btn
              class="toolbar-btn"
              :flat="!sleepStore.isSleeping"
              :unelevated="sleepStore.isSleeping"
              color="primary"
              icon="mdi-weather-sunny"
              :label="$t('RLG.sleep.wakeUp')"
              :dense="rlgSettingsStore.settings.modulesDense"
              no-caps
            >
              <q-menu
                class="sleep-quick-menu"
                @show="openQuickSession('wake')"
                @hide="closeQuickSession('wake')"
              >
                <q-list dense>
                  <q-item
                    v-for="option in quickCards('wake')"
                    :key="`wake-${option.key}`"
                    class="sleep-quick-card"
                    dense
                  >
                    <q-item-section>
                      <q-btn
                        v-close-popup
                        flat
                        dense
                        no-caps
                        align="left"
                        class="sleep-quick-card__main"
                        :disable="option.at === null"
                        @click.stop="logQuickSleep('wake', option.at)"
                      >
                        <div class="sleep-quick-card__content">
                          <div class="sleep-quick-card__line">
                            <span class="sleep-quick-card__time">
                              {{ option.at === null ? '—:—' : formatTime(option.at) }}
                            </span>
                            <span
                              v-if="option.at !== null"
                              class="sleep-quick-card__day"
                            >
                              {{ formatDayLabel(new Date(option.at)) }}
                            </span>
                          </div>

                          <div class="sleep-quick-card__label">
                            {{ option.label }}
                          </div>
                        </div>
                      </q-btn>
                    </q-item-section>

                    <q-item-section
                      side
                      class="sleep-quick-card__side"
                    >
                      <div class="row no-wrap sleep-quick-card__shift">
                        <BtnWrapper
                          class="sleep-quick-card__shift-btn"
                          icon="mdi-minus"
                          square
                          :radius="3"
                          :size="44"
                          icon-size="20px"
                          :disable="option.baseAt === null"
                          @click.stop="shiftQuickCard('wake', option.key, -1)"
                        />
                        <BtnWrapper
                          class="sleep-quick-card__shift-btn"
                          icon="mdi-plus"
                          square
                          :radius="3"
                          :size="44"
                          icon-size="20px"
                          :disable="option.baseAt === null"
                          @click.stop="shiftQuickCard('wake', option.key, 1)"
                        />
                      </div>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>

            <q-btn
              class="toolbar-btn"
              :flat="sleepStore.isSleeping"
              :unelevated="!sleepStore.isSleeping"
              color="primary"
              icon="mdi-weather-night"
              :label="$t('RLG.sleep.goToSleep')"
              :dense="rlgSettingsStore.settings.modulesDense"
              no-caps
            >
              <q-menu
                class="sleep-quick-menu"
                @show="openQuickSession('sleep')"
                @hide="closeQuickSession('sleep')"
              >
                <q-list dense>
                  <q-item
                    v-for="option in quickCards('sleep')"
                    :key="`sleep-${option.key}`"
                    class="sleep-quick-card"
                    dense
                  >
                    <q-item-section>
                      <q-btn
                        v-close-popup
                        flat
                        dense
                        no-caps
                        align="left"
                        class="sleep-quick-card__main"
                        :disable="option.at === null"
                        @click.stop="logQuickSleep('sleep', option.at)"
                      >
                        <div class="sleep-quick-card__content">
                          <div class="sleep-quick-card__line">
                            <span class="sleep-quick-card__time">
                              {{ option.at === null ? '—:—' : formatTime(option.at) }}
                            </span>
                            <span
                              v-if="option.at !== null"
                              class="sleep-quick-card__day"
                            >
                              {{ formatDayLabel(new Date(option.at)) }}
                            </span>
                          </div>

                          <div class="sleep-quick-card__label">
                            {{ option.label }}
                          </div>
                        </div>
                      </q-btn>
                    </q-item-section>

                    <q-item-section
                      side
                      class="sleep-quick-card__side"
                    >
                      <div class="row no-wrap sleep-quick-card__shift">
                        <BtnWrapper
                          class="sleep-quick-card__shift-btn"
                          icon="mdi-minus"
                          square
                          :radius="3"
                          :size="44"
                          icon-size="20px"
                          :disable="option.baseAt === null"
                          @click.stop="shiftQuickCard('sleep', option.key, -1)"
                        />
                        <BtnWrapper
                          class="sleep-quick-card__shift-btn"
                          icon="mdi-plus"
                          square
                          :radius="3"
                          :size="44"
                          icon-size="20px"
                          :disable="option.baseAt === null"
                          @click.stop="shiftQuickCard('sleep', option.key, 1)"
                        />
                      </div>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>
          </div>
        </div>
      </div>

      <!-- Last entry + undo -->
      <div v-if="sleepStore.lastEntry" class="sleep-last row items-center">
        <q-icon name="mdi-history" size="14px"/>

        <span class="q-ml-xs">
          {{ $t('RLG.sleep.lastEntry', {kind: lastEntryKindLabel, time: statusTime}) }}
        </span>

        <q-btn
          class="toolbar-btn q-ml-xs"
          flat round dense size="sm"
          icon="mdi-undo"
          @click="undoLastEntry"
        >
          <q-tooltip :delay="300">{{ $t('RLG.sleep.undo') }}</q-tooltip>
        </q-btn>
      </div>

      <q-separator class="sleep-separator"/>

      <!-- Tagesdaten: Uhrzeit + Sonne/Mond (lokal, suncalc) -->
      <q-expansion-item
        v-model="dayDataOpen"
        class="sleep-stats sleep-day-data q-mt-sm"
        dense
        icon="mdi-weather-partly-cloudy"
        :label="$t('RLG.sleep.dayData.title')"
        header-class="sleep-stats__header"
      >
        <div class="sleep-stats__body">
          <q-separator class="sleep-day-data__separator"/>

          <div
            v-if="!dayDataSky"
            class="sleep-day-data__time-only"
          >
            <q-icon
              name="mdi-clock-outline"
              size="14px"
              class="sleep-day-data__time-icon"
            />
            <span class="sleep-day-data__time-label">
              {{ $t('RLG.sleep.dayData.currentTime') }}
            </span>
            <strong class="sleep-day-data__time-value">
              {{ formatTime(now) }}
            </strong>
          </div>

          <template v-else>
            <div class="sleep-day-data__sky">
              <div class="sleep-day-data__sky-now-row">
                <span
                  class="sleep-day-data__sky-now-bubble"
                  :style="{
                    left: `clamp(22px, ${dayDataSky.nowPercent}%, calc(100% - 22px))`
                  }"
                >{{ formatTime(now) }}</span>
              </div>

              <div class="sleep-day-data__sky-body">
                <div class="sleep-day-data__sky-lane-labels">
                  <div
                    class="sleep-day-data__sky-lane-label sleep-day-data__sky-lane-label--sun"
                    role="button"
                    tabindex="0"
                    :aria-label="$t('RLG.sleep.dayData.sunLane')"
                    @click.stop="toggleSkyLaneMenu('sun')"
                    @keydown.enter.stop.prevent="toggleSkyLaneMenu('sun')"
                    @keydown.space.stop.prevent="toggleSkyLaneMenu('sun')"
                  >
                    <q-icon name="mdi-weather-sunny" size="12px"/>
                    <span>{{ $t('RLG.sleep.dayData.sunLane') }}</span>

                    <QMenuWrapper
                      :model-value="skyLaneMenuKey === 'sun'"
                      no-parent-event
                      anchor="bottom left"
                      self="top left"
                      @update:model-value="value => { if (!value) clearSkyLaneMenu('sun') }"
                    >
                      <div class="sleep-lane-detail sleep-lane-detail--sun">
                        <div class="sleep-lane-detail__title">
                          <q-icon name="mdi-weather-sunny" size="14px"/>
                          <span>{{ $t('RLG.sleep.dayData.sunLane') }}</span>
                        </div>

                        <div class="sleep-lane-detail__rows">
                          <div
                            v-for="row in skySunDetailRows"
                            :key="`sun-detail-${row.key}`"
                            class="sleep-lane-detail__row"
                          >
                            <span class="sleep-lane-detail__label">
                              <q-icon :name="row.icon" size="12px"/>
                              <span>{{ row.label }}</span>
                            </span>

                            <span class="sleep-lane-detail__value-wrap">
                              <span class="sleep-lane-detail__value">{{ row.value }}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </QMenuWrapper>
                  </div>
                  <span aria-hidden="true"/>

                  <div
                    class="sleep-day-data__sky-lane-label sleep-day-data__sky-lane-label--moon"
                    role="button"
                    tabindex="0"
                    :aria-label="$t('RLG.sleep.dayData.moonLane')"
                    @click.stop="toggleSkyLaneMenu('moon')"
                    @keydown.enter.stop.prevent="toggleSkyLaneMenu('moon')"
                    @keydown.space.stop.prevent="toggleSkyLaneMenu('moon')"
                  >
                    <q-icon name="mdi-weather-night" size="12px"/>
                    <span>{{ $t('RLG.sleep.dayData.moonLane') }}</span>

                    <QMenuWrapper
                      :model-value="skyLaneMenuKey === 'moon'"
                      no-parent-event
                      anchor="bottom left"
                      self="top left"
                      @update:model-value="value => { if (!value) clearSkyLaneMenu('moon') }"
                    >
                      <div class="sleep-lane-detail sleep-lane-detail--moon">
                        <div class="sleep-lane-detail__title">
                          <q-icon name="mdi-weather-night" size="14px"/>
                          <span>{{ $t('RLG.sleep.dayData.moonLane') }}</span>
                        </div>

                        <div class="sleep-lane-detail__rows">
                          <div
                            v-for="row in skyMoonDetailRows"
                            :key="`moon-detail-${row.key}`"
                            class="sleep-lane-detail__row"
                          >
                            <span class="sleep-lane-detail__label">
                              <q-icon :name="row.icon" size="12px"/>
                              <span>{{ row.label }}</span>
                            </span>

                            <span class="sleep-lane-detail__value-wrap">
                              <span class="sleep-lane-detail__value">{{ row.value }}</span>
                              <span
                                v-if="row.caption"
                                class="sleep-lane-detail__caption"
                              >{{ row.caption }}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    </QMenuWrapper>
                  </div>
                  <span aria-hidden="true"/>
                </div>

                <div
                  class="sleep-day-data__sky-tracks"
                  :style="{ '--sky-now-percent': `${dayDataSky.nowPercent}%` }"
                >
                  <div class="sleep-day-data__sky-lane sleep-day-data__sky-lane--sun">
                    <div
                      v-for="band in dayDataSky.sunBands"
                      :key="band.key"
                      class="sleep-day-data__sky-band sleep-day-data__sky-band--sun"
                      :style="{
                        left: `${band.leftPercent}%`,
                        width: `${band.widthPercent}%`
                      }"
                    />
                  </div>

                  <div class="sleep-day-data__sky-lane-times sleep-day-data__sky-lane-times--sun">
                    <div
                      v-for="event in dayDataSky.sunLabels"
                      :key="`sun-label-${event.key}`"
                      class="sleep-day-data__sky-lane-time sleep-day-data__sky-lane-time--sun"
                      :style="{
                        left: `clamp(16px, ${event.percent}%, calc(100% - 16px))`
                      }"
                      role="button"
                      tabindex="0"
                      :aria-label="`${event.label}: ${event.time}`"
                      @click.stop="toggleSkyEventDetail(event.key)"
                      @keydown.enter.stop.prevent="toggleSkyEventDetail(event.key)"
                      @keydown.space.stop.prevent="toggleSkyEventDetail(event.key)"
                    >
                      <q-icon :name="event.icon" size="9px"/>
                      <span>{{ event.time }}</span>
                      <q-tooltip :delay="300" max-width="220px">
                        {{ event.label }} · {{ event.time }}
                      </q-tooltip>
                      <QMenuWrapper
                        :model-value="skyEventDetailKey === event.key"
                        no-parent-event
                        anchor="bottom middle"
                        self="top middle"
                        @update:model-value="value => { if (!value) clearSkyEventDetail(event.key) }"
                      >
                        <div class="sleep-sky-detail sleep-sky-detail--sun">
                          <q-icon
                            :name="event.icon"
                            size="16px"
                            class="sleep-sky-detail__icon"
                          />
                          <div class="sleep-sky-detail__text">
                            <div class="sleep-sky-detail__label">{{ event.label }}</div>
                            <div class="sleep-sky-detail__time">{{ event.time }}</div>
                          </div>
                        </div>
                      </QMenuWrapper>
                    </div>
                  </div>

                  <div class="sleep-day-data__sky-lane sleep-day-data__sky-lane--moon">
                    <div
                      v-for="band in dayDataSky.moonBands"
                      :key="band.key"
                      class="sleep-day-data__sky-band sleep-day-data__sky-band--moon"
                      :class="{
                        'sleep-day-data__sky-band--full': band.full,
                        'sleep-day-data__sky-band--continues-left': band.continuesLeft,
                        'sleep-day-data__sky-band--continues-right': band.continuesRight
                      }"
                      :style="{
                        left: `${band.leftPercent}%`,
                        width: `${band.widthPercent}%`
                      }"
                    >
                      <q-icon
                        v-if="band.continuesLeft"
                        name="mdi-chevron-left"
                        size="10px"
                        class="sleep-day-data__sky-band-arrow"
                        aria-hidden="true"
                      />
                      <q-icon
                        v-if="band.continuesRight"
                        name="mdi-chevron-right"
                        size="10px"
                        class="sleep-day-data__sky-band-arrow"
                        aria-hidden="true"
                      />
                    </div>

                    <span
                      v-if="dayDataSky.moonAlwaysDown"
                      class="sleep-day-data__sky-lane-empty"
                    >{{ $t('RLG.sleep.dayData.moonNotVisible') }}</span>

                    <span
                      v-else-if="dayDataSky.moonAlwaysUp"
                      class="sleep-day-data__sky-lane-empty"
                    >{{ $t('RLG.sleep.dayData.moonAllDay') }}</span>
                  </div>

                  <div class="sleep-day-data__sky-lane-times sleep-day-data__sky-lane-times--moon">
                    <div
                      v-for="event in dayDataSky.moonLabels"
                      :key="`moon-label-${event.key}`"
                      class="sleep-day-data__sky-lane-time sleep-day-data__sky-lane-time--moon"
                      :style="{
                        left: `clamp(16px, ${event.percent}%, calc(100% - 16px))`
                      }"
                      role="button"
                      tabindex="0"
                      :aria-label="`${event.label}: ${event.time}`"
                      @click.stop="toggleSkyEventDetail(event.key)"
                      @keydown.enter.stop.prevent="toggleSkyEventDetail(event.key)"
                      @keydown.space.stop.prevent="toggleSkyEventDetail(event.key)"
                    >
                      <q-icon :name="event.icon" size="9px"/>
                      <span>{{ event.time }}</span>
                      <q-tooltip :delay="300" max-width="220px">
                        {{ event.label }} · {{ event.time }}
                      </q-tooltip>
                      <QMenuWrapper
                        :model-value="skyEventDetailKey === event.key"
                        no-parent-event
                        anchor="bottom middle"
                        self="top middle"
                        @update:model-value="value => { if (!value) clearSkyEventDetail(event.key) }"
                      >
                        <div class="sleep-sky-detail sleep-sky-detail--moon">
                          <q-icon
                            :name="event.icon"
                            size="16px"
                            class="sleep-sky-detail__icon"
                          />
                          <div class="sleep-sky-detail__text">
                            <div class="sleep-sky-detail__label">{{ event.label }}</div>
                            <div class="sleep-sky-detail__time">{{ event.time }}</div>
                          </div>
                        </div>
                      </QMenuWrapper>
                    </div>
                  </div>

                  <div
                    class="sleep-day-data__sky-now-line"
                    :style="{ left: `${dayDataSky.nowPercent}%` }"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div class="sleep-day-data__sky-axis">
                <span
                  v-for="hour in DAY_AXIS_HOURS"
                  :key="`hour-${hour}`"
                  :style="{ left: `${(hour / 24) * 100}%` }"
                >{{ hour }}</span>
              </div>
            </div>
          </template>

          <div class="sleep-day-data__location">
            <div class="sleep-day-data__location-bar">
              <BtnWrapper
                v-if="!dayDataLocation"
                class="sleep-day-data__add-location"
                icon="mdi-map-marker-plus-outline"
                icon-size="15px"
                :size="28"
                :label="$t('RLG.sleep.dayData.addLocation')"
                color="primary"
                @click="locationMenuOpen = true"
              />

              <div
                v-else
                class="sleep-day-data__location-current"
              >
                <q-icon name="mdi-map-marker-outline" size="14px"/>
                <span>{{ dayDataLocationLabel }}</span>
              </div>

              <BtnWrapper
                class="sleep-day-data__location-settings"
                icon="mdi-cog-outline"
                icon-size="15px"
                square
                :radius="4"
                :size="28"
                color="primary"
                :aria-label="$t('RLG.sleep.dayData.locationSettings')"
                @click="locationMenuOpen = !locationMenuOpen"
              >
                <q-tooltip :delay="350">
                  {{ $t('RLG.sleep.dayData.locationSettings') }}
                </q-tooltip>

                <QMenuWrapper
                  v-model="locationMenuOpen"
                  no-parent-event
                  anchor="bottom right"
                  self="top right"
                >
                  <template #header>
                    <div class="sleep-location-menu__title">
                      {{ $t('RLG.sleep.dayData.locationSettings') }}
                    </div>
                  </template>

                  <div class="sleep-location-menu">
                    <GeolocationButton
                      :model-value="dayDataLocation"
                      :request-label="$t('RLG.sleep.dayData.geoRequest')"
                      @update:model-value="handleGeolocationLocation"
                    />

                    <div class="sleep-location-menu__search">
                      <div class="sleep-location-menu__search-row">
                        <q-input
                          v-model="placeSearchQuery"
                          class="sleep-location-menu__search-input"
                          dense
                          outlined
                          hide-bottom-space
                          :label="$t('RLG.sleep.dayData.placeSearchLabel')"
                          @keyup.enter.stop.prevent="searchDayDataPlaces"
                        />

                        <BtnWrapper
                          icon="mdi-magnify"
                          square
                          :radius="4"
                          :size="36"
                          icon-size="18px"
                          :loading="placeSearchLoading"
                          :disable="placeSearchQuery.trim().length < 2 || placeSearchLoading"
                          :aria-label="$t('RLG.sleep.dayData.placeSearchAction')"
                          @click="searchDayDataPlaces"
                        >
                          <q-tooltip :delay="350">
                            {{ $t('RLG.sleep.dayData.placeSearchAction') }}
                          </q-tooltip>
                        </BtnWrapper>

                        <MiniInfoIcon
                          :text="$t('RLG.sleep.dayData.placeSearchHint')"
                          size="14px"
                        />
                      </div>

                      <div
                        v-if="placeSearchError"
                        class="sleep-location-menu__error"
                        role="alert"
                      >
                        {{ placeSearchError }}
                      </div>

                      <div
                        v-else-if="placeSearchPerformed && !placeSearchLoading && !placeSearchResults.length"
                        class="sleep-location-menu__hint"
                      >
                        {{ $t('RLG.sleep.dayData.placeSearchEmpty') }}
                      </div>

                      <q-list
                        v-else-if="placeSearchResults.length"
                        dense
                        class="sleep-location-menu__results"
                      >
                        <q-item
                          v-for="place in placeSearchResults"
                          :key="place.id"
                          clickable
                          dense
                          class="sleep-location-menu__result"
                          @click="selectGeocodedPlace(place)"
                        >
                          <q-item-section>
                            <q-item-label>{{ place.name }}</q-item-label>
                            <q-item-label
                              v-if="place.region"
                              caption
                            >
                              {{ place.region }}
                            </q-item-label>
                          </q-item-section>
                        </q-item>
                      </q-list>
                    </div>

                    <q-expansion-item
                      v-model="manualCoordsOpen"
                      dense
                      class="sleep-location-menu__manual-expansion"
                      icon="mdi-crosshairs-gps"
                      expand-icon="mdi-chevron-right"
                      expanded-icon="mdi-chevron-down"
                      :label="$t('RLG.sleep.dayData.manualCoords')"
                    >
                      <div class="sleep-location-menu__manual">
                        <q-input
                          v-model="manualLatitudeInput"
                          class="sleep-location-menu__coord"
                          dense
                          outlined
                          hide-bottom-space
                          type="number"
                          step="0.0001"
                          :label="$t('RLG.sleep.dayData.latitude')"
                          @keyup.enter.stop.prevent="applyManualLocation"
                        />

                        <q-input
                          v-model="manualLongitudeInput"
                          class="sleep-location-menu__coord"
                          dense
                          outlined
                          hide-bottom-space
                          type="number"
                          step="0.0001"
                          :label="$t('RLG.sleep.dayData.longitude')"
                          @keyup.enter.stop.prevent="applyManualLocation"
                        />

                        <BtnWrapper
                          icon="mdi-check"
                          square
                          :radius="4"
                          :size="30"
                          icon-size="16px"
                          :disable="!manualLocationValid"
                          :aria-label="$t('RLG.sleep.dayData.applyLocation')"
                          @click="applyManualLocation"
                        >
                          <q-tooltip :delay="350">
                            {{ $t('RLG.sleep.dayData.applyLocation') }}
                          </q-tooltip>
                        </BtnWrapper>
                      </div>
                    </q-expansion-item>
                  </div>
                </QMenuWrapper>
              </BtnWrapper>
            </div>

            <div
              v-if="!dayDataLocation"
              class="sleep-day-data__hint"
            >
              {{ $t('RLG.sleep.dayData.locationHint') }}
            </div>
          </div>
        </div>
      </q-expansion-item>

      <!-- Statistiken: feste dünne Liste; alte Chips optional als Referenz -->
      <q-expansion-item
        v-model="sleepStatsOpen"
        class="sleep-stats q-mt-sm"
        dense
        icon="mdi-chart-box-outline"
        :label="$t('RLG.sleep.statsTitle')"
        header-class="sleep-stats__header"
      >
        <div class="sleep-stats__body">
          <div v-if="showStatChips" class="sleep-stats__chips">
            <!-- Legacy-Chips: letzte Schlaflänge + aktuelle Wachzeit -->
            <div class="sleep-summary row q-gutter-sm">
              <div class="col sleep-tile">
                <div class="sleep-tile__label">{{ $t('RLG.sleep.lastSleep') }}</div>
                <div class="sleep-tile__value">{{ live.sleepDuration }}</div>
                <div class="sleep-tile__caption">{{ live.sleepRange }}</div>
              </div>

              <div class="col sleep-tile">
                <div class="sleep-tile__label">{{ $t('RLG.sleep.currentAwake') }}</div>
                <div class="sleep-tile__value">{{ live.awakeDuration }}</div>
                <div class="sleep-tile__caption">{{ live.awakeCaption }}</div>
              </div>
            </div>

            <!-- Legacy-Chips: Durchschnitte des Zeitraums -->
            <div class="sleep-summary row q-gutter-sm q-mt-sm">
              <div class="col sleep-tile">
                <div class="sleep-tile__label">{{ $t('RLG.sleep.averageSleep') }}</div>
                <div class="sleep-tile__value">{{ averages.duration }}</div>
              </div>

              <div class="col sleep-tile">
                <div class="sleep-tile__label">{{ $t('RLG.sleep.averageTimes') }}</div>
                <div class="sleep-tile__value sleep-tile__value--small">{{ averages.times }}</div>
              </div>
            </div>
          </div>

          <div class="sleep-stats__list">
            <div
              v-for="row in sleepStatRows"
              :key="`sleep-stat-${row.key}`"
              class="sleep-stats__row"
              tabindex="0"
            >
              <div class="sleep-stats__label">
                <span class="sleep-stats__name">{{ row.label }}</span>
              </div>

              <div class="sleep-stats__value-wrap">
                <span class="sleep-stats__value">{{ row.value }}</span>
                <span
                  v-if="row.caption"
                  class="sleep-stats__caption"
                >{{ row.caption }}</span>
              </div>

              <q-tooltip :delay="350" max-width="260px">
                {{ row.hint }}
              </q-tooltip>
            </div>
          </div>
        </div>
      </q-expansion-item>

      <div v-if="currentAwakeTooLong" class="sleep-implausible">
        <q-icon name="mdi-alert-circle-outline" size="14px"/>
        <span>{{ $t('RLG.sleep.longAwakeHint') }}</span>
      </div>

      <div v-if="implausibleCount" class="sleep-implausible">
        <q-icon name="mdi-alert-circle-outline" size="14px"/>
        <span>{{ $t('RLG.sleep.implausibleHint', {count: implausibleCount}) }}</span>
      </div>

      <!-- SECTION: Schlafrhythmus (Wach oben, Schlaf unten, weiche Übergänge) -->
      <div v-if="timelinePath" class="sleep-timeline q-mt-sm">
        <div class="sleep-timeline__head">
          <span class="sleep-timeline__title">{{ $t('RLG.sleep.timelineTitle') }}</span>
          <span class="sleep-timeline__range">
            {{ formatShortDate(timelineStartDate) }} – {{ formatShortDate(timelineEndDate) }}
          </span>
        </div>

        <div class="sleep-timeline__body">
          <div
            class="sleep-timeline__axis"
            :style="{
              paddingTop: `${TIMELINE_TOP_Y - 6}px`,
              paddingBottom: `${TIMELINE_HEIGHT - TIMELINE_BOTTOM_Y - 6}px`
            }"
          >
            <span>{{ $t('RLG.sleep.statusAwake') }}</span>
            <span>{{ $t('RLG.sleep.statusSleeping') }}</span>
          </div>

          <div
            class="sleep-timeline__plot"
            @pointermove="handleTimelinePointer"
            @pointerdown="handleTimelinePointer"
            @pointerleave="clearTimelineHover"
          >
            <div class="sleep-timeline__scroll">
              <div class="sleep-timeline__track">
                <svg
                  class="sleep-timeline__svg"
                  :style="{ height: `${TIMELINE_HEIGHT}px`, width: '100%' }"
                  :viewBox="`0 0 ${TIMELINE_WIDTH} ${TIMELINE_HEIGHT}`"
                  preserveAspectRatio="none"
                  role="img"
                  :aria-label="$t('RLG.sleep.timelineTitle')"
                >
              <defs>
                <linearGradient
                  :id="timelineGradientId"
                  gradientUnits="userSpaceOnUse"
                  x1="0" :y1="TIMELINE_TOP_Y" x2="0" :y2="TIMELINE_BOTTOM_Y"
                >
                  <stop offset="0%" stop-color="var(--q-primary)" stop-opacity="1"/>
                  <stop offset="100%" stop-color="var(--q-primary)" stop-opacity="0.45"/>
                </linearGradient>

                <!-- Schneidet die farbige Linie in Lücken und gestrichelten
                     Zonen aus, damit darunter die graue Linie sichtbar wird. -->
                <mask :id="timelineMaskId">
                  <rect
                    x="0" y="0"
                    :width="TIMELINE_WIDTH" :height="TIMELINE_HEIGHT"
                    fill="white"
                  />
                  <rect
                    v-for="(gap, index) in timelineGaps"
                    :key="`mask-gap-${index}`"
                    :x="gap.x1" y="0"
                    :width="gap.width" :height="TIMELINE_HEIGHT"
                    fill="black"
                  />
                  <rect
                    v-for="(zone, index) in timelineDashedZones"
                    :key="`mask-dash-${index}`"
                    :x="zone.x1" y="0"
                    :width="zone.width" :height="TIMELINE_HEIGHT"
                    fill="black"
                  />
                </mask>

                <!-- Für die farbige gestrichelte Linie: Lücken ausschneiden -->
                <mask :id="timelineGapMaskId">
                  <rect
                    x="0" y="0"
                    :width="TIMELINE_WIDTH" :height="TIMELINE_HEIGHT"
                    fill="white"
                  />
                  <rect
                    v-for="(gap, index) in timelineGaps"
                    :key="`gapmask-${index}`"
                    :x="gap.x1" y="0"
                    :width="gap.width" :height="TIMELINE_HEIGHT"
                    fill="black"
                  />
                </mask>

                <!-- Für die graue gestrichelte Linie: NUR Lücken zeigen -->
                <mask :id="timelineGapOnlyMaskId">
                  <rect
                    x="0" y="0"
                    :width="TIMELINE_WIDTH" :height="TIMELINE_HEIGHT"
                    fill="black"
                  />
                  <rect
                    v-for="(gap, index) in timelineGaps"
                    :key="`gaponly-${index}`"
                    :x="gap.x1" y="0"
                    :width="gap.width" :height="TIMELINE_HEIGHT"
                    fill="white"
                  />
                </mask>
              </defs>

              <!-- Hintergrund nur in den Lücken ausgrauen -->
              <rect
                v-for="(gap, index) in timelineGaps"
                :key="`gap-${index}`"
                :x="gap.x1" y="0"
                :width="gap.width" :height="TIMELINE_HEIGHT"
                class="sleep-timeline__gap-bg"
              />

              <!-- Tages-Zähne um Mitternacht (nur ein kurzer Zahn unten) -->
              <line
                v-for="tick in timelineDayTicks"
                :key="`tick-${tick}`"
                :x1="tick" :x2="tick"
                :y1="TIMELINE_HEIGHT - 10" :y2="TIMELINE_HEIGHT"
                class="sleep-timeline__day-tick"
              />

              <line
                x1="0" :x2="TIMELINE_WIDTH"
                :y1="TIMELINE_TOP_Y" :y2="TIMELINE_TOP_Y"
                class="sleep-timeline__guide"
              />
              <line
                x1="0" :x2="TIMELINE_WIDTH"
                :y1="TIMELINE_BOTTOM_Y" :y2="TIMELINE_BOTTOM_Y"
                class="sleep-timeline__guide"
              />

              <!-- Ziele: pro Tag gepunktete, sehr transparente Zeitmarken -->
              <line
                v-for="(goal, index) in timelineGoalLines"
                :key="`goal-${index}`"
                :x1="goal.x" :x2="goal.x"
                :y1="TIMELINE_TOP_Y" :y2="TIMELINE_BOTTOM_Y"
                class="sleep-timeline__goal"
              />

              <!-- Durchgezogene farbige Linie (Lücken + gestrichelte Zonen ausgeschnitten) -->
              <path
                :d="timelinePath"
                :mask="`url(#${timelineMaskId})`"
                :stroke="`url(#${timelineGradientId})`"
                fill="none"
                class="sleep-timeline__path"
                vector-effect="non-scaling-stroke"
              />

              <!-- Graue gestrichelte Linie: nur in Lücken -->
              <path
                :d="timelineDashedPath"
                :mask="`url(#${timelineGapOnlyMaskId})`"
                fill="none"
                class="sleep-timeline__path sleep-timeline__path--muted-dashed"
                vector-effect="non-scaling-stroke"
              />

              <!-- Farbige gestrichelte Linie: außerhalb der Lücken -->
              <path
                :d="timelineDashedPath"
                :mask="`url(#${timelineGapMaskId})`"
                :stroke="`url(#${timelineGradientId})`"
                fill="none"
                class="sleep-timeline__path sleep-timeline__path--dashed"
                vector-effect="non-scaling-stroke"
              />
            </svg>

            <!-- Tagesachse: läuft im selben Scroll-Track wie das SVG -->
            <div class="sleep-timeline__days">
              <span
                v-for="day in timelineDayLabels"
                :key="day.key"
                class="sleep-timeline__day-label"
                :style="{ left: `${day.centerPercent}%` }"
              >
                {{ day.label }}
              </span>
            </div>
            </div>
            </div>

            <!-- Hover/Tap-Details: außerhalb des Scroll-Containers,
                 damit der Tooltip nicht abgeschnitten wird. -->
            <template v-if="timelineHover">
              <div
                class="sleep-timeline__cursor"
                :style="{ left: `${timelineHover.ratio * 100}%` }"
              />

              <div
                class="sleep-timeline__time"
                :style="{ left: timelineHoverChipLeft }"
              >
                {{ timelineHover.time }}
              </div>

              <div
                class="sleep-timeline__tooltip"
                :class="{ 'sleep-timeline__tooltip--gap': timelineHover.gap }"
                :style="{ left: timelineHoverLeft }"
              >
                <div class="sleep-timeline__tooltip-label">
                  {{ timelineHover.label }}
                </div>
                <div class="sleep-timeline__tooltip-line">
                  {{ timelineHover.dateRange }}
                </div>
                <div class="sleep-timeline__tooltip-line">
                  {{ timelineHover.timeRange }}
                </div>
                <div class="sleep-timeline__tooltip-line sleep-timeline__tooltip-duration">
                  {{ timelineHover.duration }}
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- Liste: 3 Tage, Chevron erweitert auf 7 -->
      <div v-if="dayRows.length" class="sleep-days__more">
        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          size="sm"
          :icon="dayListDays === 3 ? 'mdi-chevron-down' : 'mdi-chevron-up'"
          @click="toggleDayListDays"
        >
          <q-tooltip :delay="300">
            {{ dayListDays === 3
              ? $t('RLG.sleep.show7Days')
              : $t('RLG.sleep.show3Days') }}
          </q-tooltip>
        </q-btn>
      </div>

      <!-- Per-day statistics (newest last, scrollbar für alle Tage) -->
      <div
        v-if="dayRows.length"
        ref="sleepDaysScrollRef"
        class="sleep-days-scroll"
        :style="{ maxHeight: dayListMaxHeight }"
      >
        <div class="sleep-days q-mt-sm">
        <!-- Links: Datum + Zeiten -->
        <div
          v-for="(row, index) in dayRows"
          :key="`label-${row.dateKey}`"
          class="sleep-day__label"
          :style="{gridRow: `${index + 1}`}"
        >
          <div class="sleep-day__date-row">
            <span class="sleep-day__date">{{ formatDayLabel(row.date) }}</span>

            <span
              v-if="row.quality !== null"
              class="sleep-day__quality-inline"
              :class="{ 'sleep-day__quality-inline--old': isOlderThanRecent(row) }"
            >
              {{ row.quality }} %
            </span>
          </div>

          <!-- Bar direkt unter dem Datum, dünn und ohne Padding. -->
          <div
            v-if="!dayQualityInline && row.quality !== null"
            class="sleep-day__quality"
          >
            <span class="sleep-day__quality-track">
              <span
                class="sleep-day__quality-fill"
                :style="{ width: `${row.quality}%` }"
              />
            </span>
          </div>

          <div class="sleep-day__times">
            {{ formatTime(row.start) }} → {{ formatTime(row.end) }}
          </div>
        </div>

        <!-- Ein Klickbereich über der gesamten Tageszeiten-Spalte. -->
        <div
          class="sleep-day__label-hit"
          role="button"
          tabindex="0"
          :style="{gridRow: `1 / span ${dayRows.length}`}"
          @click="toggleDayQualityView"
          @keydown.enter.prevent="toggleDayQualityView"
        >
          <q-tooltip :delay="400">
            {{ dayQualityInline
              ? $t('RLG.sleep.showQualityBar')
              : $t('RLG.sleep.showQualityInline') }}
          </q-tooltip>
        </div>

        <!-- Mitte: NUR die Balken in einem gemeinsamen Glow-Wrapper -->
        <GlowWrapper
          variant="none"
          hover="glow"
          touch="glow"
          touch-mode="sticky"
          border-radius="8px"
          class="sleep-days__bars"
          :class="{
            'sleep-days__bars--time': dayBarMode === 'time',
            'sleep-days__bars--quality': dayBarMode === 'qualityCenter'
          }"
          clickable
          :style="{gridRow: `1 / span ${dayRows.length}`}"
          @click="toggleDayBarMode"
        >
          <q-tooltip :delay="400">
            {{ dayBarHint }}
          </q-tooltip>

          <div class="sleep-days__bars-list">
            <div
              v-for="row in dayRows"
              :key="`bar-${row.dateKey}`"
              class="sleep-day__bar-slot"
            >
              <div class="sleep-day__bar">
                <div
                  class="sleep-day__fill"
                  :class="{ 'sleep-day__fill--old': isOlderThanRecent(row) }"
                  :style="dayBarStyle(row)"
                />
              </div>

              <span
                v-if="dayBarMode === 'qualityCenter'"
                class="sleep-day__bar-value"
              >
                {{ row.quality !== null ? `${row.quality} %` : '—' }}
              </span>
            </div>
          </div>

          <div
            v-if="dayBarMode === 'duration'"
            class="sleep-days__bars-scale"
          >
            <span>0 h</span>
            <span>{{ maxDurationLabel }}</span>
          </div>

          <div
            v-else-if="dayBarMode === 'time'"
            class="sleep-days__bars-scale"
          >
            <span>{{ earliestSleepLabel }}</span>
            <span>{{ latestWakeLabel }}</span>
          </div>
        </GlowWrapper>

        <!-- Rechts: Dauer -->
        <div
          v-for="(row, index) in dayRows"
          :key="`duration-${row.dateKey}`"
          class="sleep-day__duration"
          :style="{gridRow: `${index + 1}`}"
        >
          {{ formatDuration(row.duration / 1000) }}
          <span v-if="row.count > 1" class="sleep-day__count">· {{ row.count }}×</span>
        </div>
        </div>
      </div>

      <div v-else class="sleep-empty">
        {{ $t('RLG.sleep.empty') }}
      </div>

      <!-- SECTION: Verlauf (alle Einzel-Einträge, löschbar) -->
      <q-expansion-item
        v-if="historyEntries.length"
        class="sleep-history"
        dense
        icon="mdi-history"
        :label="$t('RLG.sleep.historyCount', {count: historyEntries.length})"
      >
        <div class="sleep-history__actions row items-center q-gutter-xs">
          <!-- Nachtragen ist auch für vergangene Tage gedacht: der Dialog
               hat ein freies Datumsfeld ohne Untergrenze. -->
          <q-btn
            class="toolbar-btn"
            flat dense no-caps size="sm"
            color="primary"
            icon="mdi-plus"
            :label="$t('RLG.sleep.addEntry')"
            @click="openNewEntry()"
          />

          <q-space/>

          <q-btn
            v-if="sleepStore.lastSession"
            class="toolbar-btn"
            flat dense no-caps size="sm"
            icon="mdi-delete-sweep-outline"
            :label="$t('RLG.sleep.deleteLastSession')"
            @click="deleteLastSession"
          />
        </div>

        <div class="sleep-history__list">
          <div
            v-for="entry in historyEntries"
            :key="entry.id"
            class="sleep-history__row"
          >
            <q-icon
              :name="entry.kind === 'sleep' ? 'mdi-weather-night' : 'mdi-weather-sunny'"
              size="18px"
              class="sleep-history__icon"
            />

            <div class="sleep-history__text">
              <div class="sleep-history__kind">{{ kindLabel(entry.kind) }}</div>
              <div class="sleep-history__when">
                {{ formatDayLabel(new Date(entry.at)) }} · {{ formatTime(entry.at) }}
              </div>

              <div
                v-if="entry.kind === 'wake' && Number.isFinite(Number(entry.quality))"
                class="sleep-history__quality"
              >
                <span class="sleep-history__quality-track">
                  <span
                    class="sleep-history__quality-fill"
                    :style="{ width: `${entry.quality}%` }"
                  />
                </span>
                <span class="sleep-history__quality-text">
                  {{ $t('RLG.sleep.qualityLabel') }} {{ entry.quality }} %
                </span>
              </div>
            </div>

            <!-- Status-Marke: feste Breite, damit die Buttons rechts bündig
                 bleiben (vorher verschoben sich Zeilen mit/ohne Warn-Icon). -->
            <div class="sleep-history__mark">
              <q-icon
                v-if="isImplausible(entry)"
                name="mdi-alert-circle-outline"
                size="16px"
                class="sleep-history__warning"
              >
                <q-tooltip :delay="300">{{ $t('RLG.sleep.implausibleEntry') }}</q-tooltip>
              </q-icon>

              <q-icon
                v-else-if="isOrphanWake(entry)"
                name="mdi-alert-circle-outline"
                size="16px"
                class="sleep-history__warning"
              >
                <q-tooltip :delay="300">{{ $t('RLG.sleep.orphanWake') }}</q-tooltip>
              </q-icon>

              <q-icon
                v-else-if="isReplacedSleep(entry)"
                name="mdi-information-outline"
                size="16px"
                class="sleep-history__info"
              >
                <q-tooltip :delay="300">{{ $t('RLG.sleep.replacedSleep') }}</q-tooltip>
              </q-icon>

              <q-icon
                v-else-if="isLongAwake(entry)"
                name="mdi-timer-alert-outline"
                size="16px"
                class="sleep-history__warning"
              >
                <q-tooltip :delay="300">{{ $t('RLG.sleep.longAwakeEntry') }}</q-tooltip>
              </q-icon>
            </div>

            <q-btn
              class="toolbar-btn sleep-history__btn"
              flat round dense size="sm"
              icon="mdi-pencil"
              @click="openEditEntry(entry)"
            >
              <q-tooltip :delay="300">{{ $t('RLG.sleep.editEntry') }}</q-tooltip>
            </q-btn>

            <q-btn
              class="toolbar-btn sleep-history__btn"
              flat round dense size="sm"
              icon="mdi-delete-outline"
              @click="deleteHistoryEntry(entry)"
            >
              <q-tooltip :delay="300">{{ $t('RLG.sleep.deleteEntry') }}</q-tooltip>
            </q-btn>
          </div>
        </div>
      </q-expansion-item>
      </template>

      <!-- Tab 2: Wake (lokale Präsenz-Statistik, read-only) -->
      <template v-else>
        <div v-if="!presenceEnabled" class="sleep-wake-empty">
          <q-icon name="mdi-account-clock-outline" size="28px" class="sleep-wake-empty__icon"/>
          <div class="sleep-wake-empty__title">{{ $t('RLG.sleep.presenceOffTitle') }}</div>
          <div class="sleep-wake-empty__hint">{{ $t('RLG.sleep.presenceOffHint') }}</div>
        </div>

        <div v-else-if="!presenceSummary.hasPresence && !hasVisibleSleepPhases" class="sleep-wake-empty">
          <q-icon name="mdi-chart-timeline-variant" size="28px" class="sleep-wake-empty__icon"/>
          <div class="sleep-wake-empty__title">{{ $t('RLG.sleep.presenceNoDataTitle') }}</div>
          <div class="sleep-wake-empty__hint">{{ $t('RLG.sleep.presenceNoDataHint') }}</div>
        </div>

        <template v-else>
          <!-- Statistiken: feste dünne Liste; alte Chips optional als Referenz -->
          <q-expansion-item
            v-model="wakeStatsOpen"
            class="sleep-stats sleep-wake-stats"
            dense
            icon="mdi-chart-box-outline"
            :label="$t('RLG.sleep.statsTitle')"
            header-class="sleep-stats__header"
          >
            <div class="sleep-stats__body">
              <div v-if="showStatChips" class="sleep-stats__chips">
                <!-- Legacy-Chips: Kennzahlen aus den Präsenz-Slots -->
                <div class="sleep-summary sleep-wake-summary row q-gutter-sm">
                  <div class="col-12 col-sm sleep-tile">
                    <div class="sleep-tile__label">{{ $t('RLG.sleep.presenceToday') }}</div>
                    <div class="sleep-tile__value sleep-tile__value--small">{{ wakeTodayRange }}</div>
                    <div class="sleep-tile__caption">{{ wakeTodayCaption }}</div>
                  </div>

                  <div class="col-12 col-sm sleep-tile">
                    <div class="sleep-tile__label">{{ $t('RLG.sleep.presenceWakeStart') }}</div>
                    <div class="sleep-tile__value">{{ wakeMedianLabel }}</div>
                    <div class="sleep-tile__caption">
                      {{ $t('RLG.sleep.presenceWakeStartCaption', {count: presenceSummary.recordedCount}) }}
                    </div>
                  </div>

                  <div class="col-12 col-sm sleep-tile">
                    <div class="sleep-tile__label">{{ $t('RLG.sleep.presenceAverageDay') }}</div>
                    <div class="sleep-tile__value">{{ wakeAverageDayLabel }}</div>
                    <div class="sleep-tile__caption">
                      {{ $t('RLG.sleep.presenceDaysRecorded', {count: presenceSummary.recordedCount}) }}
                    </div>
                  </div>
                </div>
              </div>

              <div class="sleep-stats__list">
                <div
                  v-for="row in wakeStatRows"
                  :key="`wake-stat-${row.key}`"
                  class="sleep-stats__row"
                  tabindex="0"
                >
                  <div class="sleep-stats__label">
                    <span class="sleep-stats__name">{{ row.label }}</span>
                  </div>

                  <div class="sleep-stats__value-wrap">
                    <span class="sleep-stats__value">{{ row.value }}</span>
                    <span
                      v-if="row.caption"
                      class="sleep-stats__caption"
                    >{{ row.caption }}</span>
                  </div>

                  <q-tooltip :delay="350" max-width="260px">
                    {{ row.hint }}
                  </q-tooltip>
                </div>
              </div>
            </div>
          </q-expansion-item>

          <!-- Präsenzrhythmus: 24-h-Tageszeilen à 96 Slots (15 min) -->
          <div class="sleep-timeline sleep-wake-chart q-mt-sm">
            <div class="sleep-timeline__head">
              <span class="sleep-timeline__title">{{ $t('RLG.sleep.presenceChartTitle') }}</span>

              <span class="sleep-wake-chart__head-meta">
                <span class="sleep-timeline__range">
                  {{ formatShortDate(wakeChartStartDate) }} – {{ formatShortDate(wakeChartEndDate) }}
                </span>

                <MiniInfoIcon
                  :text="$t('RLG.sleep.presencePhaseHelpAria')"
                  class="sleep-wake-chart__info"
                >
                  <span class="sleep-phase-help">
                    <span class="sleep-phase-help__row">
                      <q-icon name="mdi-mouse-left-click" size="14px"/>
                      <span>{{ $t('RLG.sleep.presencePhaseHelpConfirm') }}</span>
                    </span>

                    <span class="sleep-phase-help__row">
                      <q-icon name="mdi-plus-circle-outline" size="14px"/>
                      <span>{{ $t('RLG.sleep.presencePhaseHelpCreate') }}</span>
                    </span>

                    <span class="sleep-phase-help__row">
                      <q-icon name="mdi-cursor-move" size="14px"/>
                      <span>{{ $t('RLG.sleep.presencePhaseHelpMove') }}</span>
                    </span>

                    <span class="sleep-phase-help__row">
                      <q-icon name="mdi-arrow-expand-horizontal" size="14px"/>
                      <span>{{ $t('RLG.sleep.presencePhaseHelpResize') }}</span>
                    </span>

                    <span class="sleep-phase-help__row">
                      <q-icon name="mdi-mouse-right-click" size="14px"/>
                      <span>{{ $t('RLG.sleep.presencePhaseHelpDelete') }}</span>
                    </span>
                  </span>
                </MiniInfoIcon>
              </span>
            </div>

            <div class="sleep-wake-chart__legend">
              <span class="sleep-wake-chart__legend-item">
                <span class="sleep-wake-chart__swatch sleep-wake-chart__swatch--awake"/>
                {{ $t('RLG.sleep.presenceLegendAwake') }}
              </span>
              <span class="sleep-wake-chart__legend-item">
                <span class="sleep-wake-chart__swatch sleep-wake-chart__swatch--confirmed"/>
                {{ $t('RLG.sleep.presenceLegendSleepConfirmed') }}
              </span>
              <span class="sleep-wake-chart__legend-item">
                <span class="sleep-wake-chart__swatch sleep-wake-chart__swatch--proposal"/>
                {{ $t('RLG.sleep.presenceLegendSleepProposal') }}
              </span>
            </div>

            <div
              ref="wakeChartBodyRef"
              class="sleep-wake-chart__body"
            >
              <div
                ref="wakeChartScrollRef"
                class="sleep-wake-chart__scroll"
                :style="{ maxHeight: wakeChartMaxHeight }"
              >
                <div
                  v-for="row in wakeChartRows"
                  :key="row.dateKey"
                  class="sleep-wake-chart__row"
                  :class="{
                    'sleep-wake-chart__row--active': wakeHover && wakeHover.kind !== 'sleep' && wakeHover.dateKey === row.dateKey
                  }"
                  :style="{ height: `${wakeRowHeight}px` }"
                >
                  <span class="sleep-wake-chart__day">{{ formatAxisDay(row.date) }}</span>

                  <div
                    class="sleep-wake-chart__track"
                    @pointermove="handleWakePointer($event, row)"
                    @pointerdown="handleWakePointer($event, row)"
                    @pointerleave="clearWakeHover($event)"
                    @click="handleWakeTrackClick($event, row)"
                  >
                    <span
                      v-for="(run, runIndex) in row.runs"
                      :key="`run-${runIndex}`"
                      class="sleep-wake-chart__fill"
                      :class="{
                        'sleep-wake-chart__fill--interaction': run.level >= 2
                      }"
                      :style="wakeRunStyle(run)"
                    />

                    <div
                      v-for="segment in row.sleepSegments"
                      :key="`sleep-${segment.phaseId}-${row.dateKey}`"
                      class="sleep-phase-seg"
                      :class="{
                        'sleep-phase-seg--confirmed': segment.phase.confirmed,
                        'sleep-phase-seg--proposal': !segment.phase.confirmed,
                        'sleep-phase-seg--manual': segment.phase.origin === 'manual',
                        'sleep-phase-seg--dragging': sleepDrag.active && sleepDrag.phaseId === segment.phaseId
                      }"
                      :style="wakeSleepSegmentStyle(segment)"
                      role="button"
                      tabindex="0"
                      :aria-label="formatSleepPhaseAria(segment.phase)"
                      @pointerdown="startSleepPhasePointer($event, segment.phaseId)"
                      @pointermove="handleSleepPhaseHover($event, segment.phase)"
                      @pointerleave="clearSleepPhaseHover($event, segment.phase)"
                      @contextmenu="handleSleepPhaseContextMenu($event, segment.phase)"
                      @click.stop
                      @keydown.enter.prevent="toggleSleepPhaseConfirmed(segment.phase)"
                      @keydown.space.prevent="toggleSleepPhaseConfirmed(segment.phase)"
                    >
                      <q-icon
                        v-if="segment.continuesLeft"
                        name="mdi-chevron-left"
                        size="11px"
                        class="sleep-phase-seg__continue sleep-phase-seg__continue--left"
                        aria-hidden="true"
                      />
                      <q-icon
                        v-if="segment.continuesRight"
                        name="mdi-chevron-right"
                        size="11px"
                        class="sleep-phase-seg__continue sleep-phase-seg__continue--right"
                        aria-hidden="true"
                      />

                      <q-icon
                        v-if="segment.phase.confirmed && segment.widthPercent >= 5"
                        :name="segment.phase.origin === 'manual' ? 'mdi-lock-outline' : 'mdi-check'"
                        size="11px"
                        class="sleep-phase-seg__check"
                        aria-hidden="true"
                      />

                      <span
                        v-if="segment.isPhaseStart"
                        class="sleep-phase-seg__handle sleep-phase-seg__handle--start"
                        data-sleep-handle="start"
                        aria-hidden="true"
                      />
                      <span
                        v-if="segment.isPhaseEnd"
                        class="sleep-phase-seg__handle sleep-phase-seg__handle--end"
                        data-sleep-handle="end"
                        aria-hidden="true"
                      />
                    </div>

                    <span
                      v-if="wakeHover && wakeHover.kind !== 'sleep' && wakeHover.dateKey === row.dateKey"
                      class="sleep-wake-chart__cursor"
                      :style="{ left: `${wakeHover.ratio * 100}%` }"
                    />
                  </div>
                </div>
              </div>

              <div class="sleep-wake-chart__axis-row">
                <span/>
                <div class="sleep-wake-chart__axis">
                  <span
                    v-for="hour in WAKE_AXIS_HOURS"
                    :key="hour"
                    :style="{ left: `${(hour / 24) * 100}%` }"
                  >
                    {{ hour }}
                  </span>
                </div>
              </div>

              <div
                v-if="wakeHover"
                ref="wakeTooltipRef"
                class="sleep-wake-tooltip"
                :style="wakeHoverTooltipStyle"
              >
                <div class="sleep-wake-tooltip__head">
                  <span
                    class="sleep-wake-tooltip__dot"
                    :class="`sleep-wake-tooltip__dot--${wakeHover.levelClass}`"
                  />
                  <span class="sleep-wake-tooltip__date">
                    {{ wakeHover.dateLabel }}
                  </span>
                </div>

                <div class="sleep-wake-tooltip__line">
                  <span class="sleep-wake-tooltip__time">
                    {{ wakeHover.timeRange }}
                  </span>
                  <span
                    v-if="wakeHover.label"
                    class="sleep-wake-tooltip__state"
                  >
                    {{ wakeHover.label }}
                  </span>
                </div>

                <div class="sleep-wake-tooltip__meta">
                  {{ wakeHover.dayTotal }}
                </div>
              </div>
            </div>
          </div>
        </template>
      </template>
    </q-card-section>
  </q-card>

  <!-- DIALOG: Eintrag nachtragen/bearbeiten -->
  <q-dialog v-model="entryDialog.open">
    <q-card style="min-width: 320px">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6">
          {{ entryDialog.id ? $t('RLG.sleep.editEntry') : $t('RLG.sleep.addEntry') }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat round dense
          icon="mdi-close"
          v-close-popup
        />
      </q-card-section>

      <q-card-section class="q-gutter-sm">
        <!-- Art -->
        <q-btn-toggle
          v-model="entryDialog.kind"
          :options="kindOptions"
          spread no-caps unelevated
          toggle-color="primary"
        />

        <!-- Datum + Uhrzeit -->
        <div class="row q-gutter-sm">
          <QDatePickerWrapper
            v-model="entryDialog.date"
            class="col"
            :label="$t('RLG.sleep.date')"
            hide-bottom-space
          />

          <QTimePickerWrapper
            v-model="entryDialog.time"
            class="col"
            :label="$t('RLG.sleep.time')"
            hide-bottom-space
          />
        </div>

        <!-- Optional: Selbsteinschätzung „ausgeschlafen“ (nur Aufwachen,
             nur letzte 3 Tage). Leer = nicht erfasst. -->
        <div
          v-if="canEditQuality"
          class="sleep-quality"
        >
          <div class="row items-center no-wrap">
            <div class="sleep-quality__label">
              {{ $t('RLG.sleep.qualityLabel') }}
            </div>

            <q-space/>

            <span class="sleep-quality__value">
              {{ entryDialog.quality }} %
            </span>
          </div>

          <div class="sleep-quality__bar">
            <q-slider
              v-model="entryDialog.quality"
              class="sleep-quality__slider"
              :min="0"
              :max="100"
              :step="5"
              :thumb-size="'0px'"
              :track-size="'20px'"
              color="transparent"
            />

            <div
              class="sleep-quality__fill"
              :style="{ clipPath: `inset(0 ${100 - entryDialog.quality}% 0 0)` }"
              aria-hidden="true"
            />

            <div
              class="sleep-quality__filled"
              :style="{ width: `${entryDialog.quality}%` }"
              aria-hidden="true"
            >
              <div class="sleep-quality__shine"/>
            </div>

            <div class="sleep-quality__text" aria-hidden="true">
              {{ entryDialog.quality }} %
            </div>
          </div>
        </div>

        <div v-if="entryError" class="text-negative text-caption">
          {{ entryError }}
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          :label="$t('global.label.cancel')"
          v-close-popup
        />

        <q-btn
          class="toolbar-btn"
          unelevated
          color="primary"
          :label="$t('global.label.save')"
          :disable="!!entryError"
          @click="saveEntryDialog"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, onMounted, onUnmounted, reactive, ref, watch} from 'vue'
import {debounce, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useRLGSettingsStore} from '@/stores/RLG/settings-store'
import {useStoreConfig} from '@/stores/storeConfig'
import {useModulePageStore} from '@/composables/useModuleInstance'
import {useStoreSleep} from '@/stores/RLG/storeSleep'

import GlowWrapper from '@/components/general/GlowWrapper.vue'
import GeolocationButton from '@/components/general/GeolocationButton.vue'
import MiniInfoIcon from '@/components/general/MiniInfoIcon.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QDatePickerWrapper from '@/components/general/QDatePickerWrapper.vue'
import QTimePickerWrapper from '@/components/general/QTimePickerWrapper.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'

import {
  PRESENCE_RETENTION_DAYS,
  PRESENCE_SLOTS_PER_DAY,
  buildPresenceSummary,
  formatMinutesOfDay,
  formatSlotRange,
  formatSlotSpan
} from '@/services/sleep/sleepPresence'
import {
  PRESENCE_PHASE_EMPTY_MS,
  PRESENCE_PHASE_MIN_DURATION_MS,
  derivePresenceSleepPhases,
  normalizeSleepCustomPhases,
  normalizeSleepHiddenPhases,
  normalizeSleepPhaseOverrides,
  snapPresenceTimestamp,
  splitSleepPhasesByDay
} from '@/services/sleep/sleepPresencePhases'
import {
  buildDayData,
  normalizeDayDataLocation
} from '@/services/sky/dayDataService'
import {searchPlaces as searchGeocodingPlaces} from '@/services/sky/geocodingService'

import {contentMaxWidth} from '@/utils/layoutUtils'
import {getLocalDateKey} from '@/utils/dateUtils'
import {formatDuration} from '@/utils/timeUtils'

// region PROPS

const props = defineProps({
  id: {
    type: String,
    required: true
  },
  /*
   * Optionale Datenquelle für Einzel-Seiten (z. B. /sleep-tracker):
   * Ist sie gesetzt, liest und schreibt das Modul NICHT im RLG-Seiten-Store,
   * sondern arbeitet auf diesem Objekt (Titel, Anzeige-Zeitraum).
   */
  moduleData: {
    type: Object,
    default: null
  }
})

// endregion

// region VARIABLES

// framework
const $q = useQuasar()
const {t, locale} = useI18n()
const rlgSettingsStore = useRLGSettingsStore()
const storeConfig = useStoreConfig()
const modulePageStore = useModulePageStore()
const sleepStore = useStoreSleep()

// local
const windowWidth = ref(window.innerWidth)
const isNarrow = computed(() => windowWidth.value < 600)

// Schnell-Einträge je Hauptbutton: erste Karte übernimmt die letzte Zeit
// derselben Art (Schlafen bzw. Aufwachen), danach feste Platzhalter-Presets.
const MINUTE_MS = 60 * 1000

/**
 * Letzter Eintrag einer Art (chronologisch letzter Treffer).
 * @param {'sleep'|'wake'} kind
 * @returns {Object|null}
 */
function lastEntryOfKind(kind) {
  for (let index = sleepStore.entries.length - 1; index >= 0; index -= 1) {
    if (sleepStore.entries[index].kind === kind) {
      return sleepStore.entries[index]
    }
  }

  return null
}

// Temporärer Zustand pro geöffnetem Menü: Basiszeiten werden beim Öffnen
// eingefroren, `offsets` (30-Minuten-Schritte) gelten nur solange es offen ist.
const quickSession = reactive({
  wake: {baseAt: null, lastAt: null, offsets: {}},
  sleep: {baseAt: null, lastAt: null, offsets: {}}
})

/**
 * Gleiche Uhrzeit wie der letzte Eintrag, aber auf den letzten 24 Stunden
 * relativ zu jetzt abgebildet: Liegt die Uhrzeit heute noch in der Zukunft,
 * gehört sie zu gestern.
 * @param {number} timestamp
 * @returns {number}
 */
function lastClockWithin24h(timestamp) {
  const last = new Date(timestamp)
  const candidate = new Date()

  candidate.setHours(last.getHours(), last.getMinutes(), 0, 0)

  if (candidate.getTime() > Date.now()) {
    candidate.setDate(candidate.getDate() - 1)
  }

  return candidate.getTime()
}

/**
 * Friert die Basiszeiten ein und verwirft alle temporären Verschiebungen.
 * @param {'sleep'|'wake'} kind
 */
function openQuickSession(kind) {
  const last = lastEntryOfKind(kind)

  quickSession[kind] = {
    baseAt: now.value,
    lastAt: last ? lastClockWithin24h(last.at) : null,
    offsets: {}
  }
}

/**
 * Setzt das Menü beim Schließen komplett auf die Ursprungswerte zurück.
 * @param {'sleep'|'wake'} kind
 */
function closeQuickSession(kind) {
  quickSession[kind] = {baseAt: null, lastAt: null, offsets: {}}
}

/**
 * Rundet einen Zeitstempel lokal auf die nächste 30-/15-Minuten-Grenze.
 * 0/ungültig = unverändert (komplett frei).
 * @param {number} timestamp
 * @param {number} stepMinutes
 * @returns {number}
 */
function roundQuickTimestamp(timestamp, stepMinutes) {
  const step = Number(stepMinutes)

  if (!Number.isFinite(step) || step <= 0) {
    return timestamp
  }

  const stepMs = step * MINUTE_MS
  const date = new Date(timestamp)
  const midnight = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime()

  return midnight + Math.round((timestamp - midnight) / stepMs) * stepMs
}

/**
 * Karten für das Schnellmenü des jeweiligen Hauptbuttons.
 * `baseAt` ist die Ursprungszeit, `at` die aktuell angezeigte (gerundet).
 * @param {'sleep'|'wake'} kind
 * @returns {Array<{key: string, label: string, baseAt: number|null, at: number|null}>}
 */
function quickCards(kind) {
  const session = quickSession[kind]
  const base = session.baseAt ?? now.value

  // „Schlafen gehen" plant voraus (in X Min), „Aufwachen" blickt zurück.
  const ahead = kind === 'sleep'
  const sign = ahead ? 1 : -1
  const offsetLabel = (minutes) => t(
    ahead ? 'RLG.sleep.quickInMinutes' : 'RLG.sleep.quickMinutesAgo',
    {minutes}
  )

  const options = [
    {
      key: 'last',
      // Gleiche Uhrzeit wie zuletzt, abgebildet auf die letzten 24 h.
      label: t('RLG.sleep.quickLikeLast'),
      baseAt: session.lastAt
    },
    {key: 'now', label: t('RLG.sleep.quickNow'), baseAt: base},
    {
      key: 'minutes-5',
      label: offsetLabel(5),
      baseAt: base + (sign * 5 * MINUTE_MS)
    },
    {
      key: 'minutes-15',
      label: offsetLabel(15),
      baseAt: base + (sign * 15 * MINUTE_MS)
    }
  ]

  const roundStep = quickRoundMinutes.value

  return options.map(option => {
    const rawAt = option.baseAt === null
      ? null
      : option.baseAt + (session.offsets[option.key] ?? 0)

    return {
      ...option,
      at: rawAt === null
        ? null
        : roundQuickTimestamp(rawAt, roundStep)
    }
  })
}

/**
 * Verschiebt eine Karte temporär um die Rundungsstufe (30/15 Min; frei 30).
 * @param {'sleep'|'wake'} kind
 * @param {string} key
 * @param {1|-1} direction
 */
function shiftQuickCard(kind, key, direction) {
  const {offsets} = quickSession[kind]
  const stepMinutes = quickRoundMinutes.value > 0
    ? quickRoundMinutes.value
    : 30

  offsets[key] = (offsets[key] ?? 0) + (direction * stepMinutes * MINUTE_MS)
}

// "Jetzt" für die laufende Dauer (Sleep/Wach). Wird im Minutentakt
// aktualisiert, damit die Anzeige ohne eigenen Eingriff mitläuft.
const now = ref(Date.now())

const MOON_PHASE_KEYS = [
  'new',
  'waxingCrescent',
  'firstQuarter',
  'waxingGibbous',
  'full',
  'waningGibbous',
  'lastQuarter',
  'waningCrescent'
]

const MOON_PHASE_ICONS = [
  'mdi-moon-new',
  'mdi-moon-waxing-crescent',
  'mdi-moon-first-quarter',
  'mdi-moon-waxing-gibbous',
  'mdi-moon-full',
  'mdi-moon-waning-gibbous',
  'mdi-moon-last-quarter',
  'mdi-moon-waning-crescent'
]

// Tagesdaten aus lokaler suncalc-Berechnung (nur mit gesetztem Standort).
const dayData = computed(() => {
  const location = dayDataLocation.value

  if (!location) {
    return null
  }

  return buildDayData({
    now: now.value,
    latitude: location.latitude,
    longitude: location.longitude
  })
})

const SKY_DAY_MS = 24 * 60 * 60 * 1000
const SKY_LABEL_MIN_DISTANCE = 12

function skyPercent(timestamp, dayStart) {
  return Math.max(
    0,
    Math.min(100, ((timestamp - dayStart) / SKY_DAY_MS) * 100)
  )
}

function clampSkyToDay(timestamp, dayStart) {
  return Math.max(dayStart, Math.min(dayStart + SKY_DAY_MS, timestamp))
}

// SKY-Leiste für die Tagesdaten (eine 24-h-Timeline für Sonne + Mond).
const dayDataSky = computed(() => {
  const data = dayData.value

  if (!data) {
    return null
  }

  const dayDate = new Date(now.value)

  dayDate.setHours(0, 0, 0, 0)

  const dayStart = dayDate.getTime()
  const dayEnd = dayStart + SKY_DAY_MS
  const isValidEvent = timestamp => (
    Number.isFinite(Number(timestamp)) &&
    Number(timestamp) >= dayStart &&
    Number(timestamp) < dayEnd
  )
  const makeEvent = (key, tone, icon, label, timestamp) => {
    if (!isValidEvent(timestamp)) {
      return null
    }

    return {
      key,
      tone,
      icon,
      label,
      time: formatTime(Number(timestamp)),
      timestamp: Number(timestamp),
      percent: skyPercent(Number(timestamp), dayStart)
    }
  }
  const events = [
    makeEvent(
      'sunrise',
      'sun',
      'mdi-weather-sunset-up',
      t('RLG.sleep.dayData.sunrise'),
      data.sunrise
    ),
    makeEvent(
      'sunset',
      'sun',
      'mdi-weather-sunset-down',
      t('RLG.sleep.dayData.sunset'),
      data.sunset
    ),
    makeEvent(
      'moonrise',
      'moon',
      'mdi-moon-waxing-crescent',
      t('RLG.sleep.dayData.moonrise'),
      data.moonrise
    ),
    makeEvent(
      'moonset',
      'moon',
      'mdi-moon-waning-crescent',
      t('RLG.sleep.dayData.moonset'),
      data.moonset
    )
  ].filter(Boolean)
  const makeBand = (key, start, end, options = {}) => {
    const clampedStart = clampSkyToDay(start, dayStart)
    const clampedEnd = clampSkyToDay(end, dayStart)

    if (clampedEnd <= clampedStart) {
      return null
    }

    return {
      key,
      leftPercent: skyPercent(clampedStart, dayStart),
      widthPercent: skyPercent(clampedEnd, dayStart) - skyPercent(clampedStart, dayStart),
      continuesLeft: options.continuesLeft === true,
      continuesRight: options.continuesRight === true,
      full: options.full === true
    }
  }
  const sunBands = []

  if (
    Number.isFinite(Number(data.sunrise)) &&
    Number.isFinite(Number(data.sunset)) &&
    Number(data.sunrise) < Number(data.sunset)
  ) {
    const band = makeBand('sun', Number(data.sunrise), Number(data.sunset))

    if (band) {
      sunBands.push(band)
    }
  }

  const moonBands = []

  if (data.moonAlwaysUp) {
    moonBands.push(makeBand('moon-all', dayStart, dayEnd, {full: true}))
  } else if (!data.moonAlwaysDown) {
    const rise = Number.isFinite(Number(data.moonrise))
      ? Number(data.moonrise)
      : null
    const set = Number.isFinite(Number(data.moonset))
      ? Number(data.moonset)
      : null

    if (rise !== null && set !== null) {
      if (rise < set) {
        const band = makeBand('moon-today', rise, set, {
          continuesLeft: rise < dayStart,
          continuesRight: set > dayEnd
        })

        if (band) {
          moonBands.push(band)
        }
      } else {
        const early = makeBand('moon-early', dayStart, set, {
          continuesLeft: true
        })
        const late = makeBand('moon-late', rise, dayEnd, {
          continuesRight: true
        })

        if (early) {
          moonBands.push(early)
        }

        if (late) {
          moonBands.push(late)
        }
      }
    } else if (rise !== null) {
      const band = makeBand('moon-rise', rise, dayEnd, {
        continuesRight: true
      })

      if (band) {
        moonBands.push(band)
      }
    } else if (set !== null) {
      const band = makeBand('moon-set', dayStart, set, {
        continuesLeft: true
      })

      if (band) {
        moonBands.push(band)
      }
    }
  }

  const sortedEvents = [...events].sort((a, b) => a.percent - b.percent)
  const cullLabels = list => {
    const visible = []
    let lastPercent = -Infinity

    for (const event of list) {
      if (event.percent - lastPercent >= SKY_LABEL_MIN_DISTANCE) {
        visible.push(event)
        lastPercent = event.percent
      }
    }

    return visible
  }
  const dayLengthMs = (
    Number.isFinite(Number(data.sunrise)) &&
    Number.isFinite(Number(data.sunset)) &&
    Number(data.sunset) > Number(data.sunrise)
  )
    ? Number(data.sunset) - Number(data.sunrise)
    : null
  const phaseKey = MOON_PHASE_KEYS[data.moonPhaseIndex] ?? MOON_PHASE_KEYS[0]
  const phaseIcon = MOON_PHASE_ICONS[data.moonPhaseIndex] ?? 'mdi-moon-full'

  return {
    dayStart,
    sunrise: data.sunrise,
    sunset: data.sunset,
    moonrise: data.moonrise,
    moonset: data.moonset,
    dayLengthMs,
    sunBands: sunBands.filter(Boolean),
    moonBands: moonBands.filter(Boolean),
    events: sortedEvents,
    sunLabels: cullLabels(sortedEvents.filter(event => event.tone === 'sun')),
    moonLabels: cullLabels(sortedEvents.filter(event => event.tone === 'moon')),
    nowPercent: skyPercent(now.value, dayStart),
    moonPhaseKey: phaseKey,
    moonPhaseIcon: phaseIcon,
    moonAlwaysUp: data.moonAlwaysUp === true,
    moonAlwaysDown: data.moonAlwaysDown === true,
    moonIlluminationPercent: data.moonIlluminationPercent
  }
})

const DAY_AXIS_HOURS = [0, 6, 12, 18, 24]
const skyEventDetailKey = ref('')
const skyLaneMenuKey = ref('')

function formatSkyDetailTime(timestamp) {
  return Number.isFinite(Number(timestamp)) && Number(timestamp) > 0
    ? formatTime(Number(timestamp))
    : '—'
}

const skySunDetailRows = computed(() => {
  const sky = dayDataSky.value

  if (!sky) {
    return []
  }

  return [
    {
      key: 'sunrise',
      icon: 'mdi-weather-sunset-up',
      label: t('RLG.sleep.dayData.sunrise'),
      value: formatSkyDetailTime(sky.sunrise)
    },
    {
      key: 'sunset',
      icon: 'mdi-weather-sunset-down',
      label: t('RLG.sleep.dayData.sunset'),
      value: formatSkyDetailTime(sky.sunset)
    },
    {
      key: 'dayLength',
      icon: 'mdi-timer-outline',
      label: t('RLG.sleep.dayData.dayLength'),
      value: sky.dayLengthMs !== null
        ? formatDuration(sky.dayLengthMs / 1000)
        : '—'
    }
  ]
})

const skyMoonDetailRows = computed(() => {
  const sky = dayDataSky.value

  if (!sky) {
    return []
  }

  const phaseLabel = t(`RLG.sleep.dayData.moonPhases.${sky.moonPhaseKey}`)
  const rows = [
    {
      key: 'moonrise',
      icon: 'mdi-moon-waxing-crescent',
      label: t('RLG.sleep.dayData.moonrise'),
      value: sky.moonAlwaysUp
        ? t('RLG.sleep.dayData.moonAllDay')
        : (sky.moonAlwaysDown
          ? t('RLG.sleep.dayData.moonNotVisible')
          : formatSkyDetailTime(sky.moonrise))
    },
    {
      key: 'moonset',
      icon: 'mdi-moon-waning-crescent',
      label: t('RLG.sleep.dayData.moonset'),
      value: sky.moonAlwaysUp
        ? t('RLG.sleep.dayData.moonAllDay')
        : (sky.moonAlwaysDown
          ? t('RLG.sleep.dayData.moonNotVisible')
          : formatSkyDetailTime(sky.moonset))
    },
    {
      key: 'moonPhase',
      icon: sky.moonPhaseIcon,
      label: t('RLG.sleep.dayData.moonPhase'),
      value: phaseLabel,
      caption: t('RLG.sleep.dayData.illumination', {
        percent: sky.moonIlluminationPercent
      })
    }
  ]

  return rows
})

function toggleSkyLaneMenu(key) {
  skyLaneMenuKey.value = skyLaneMenuKey.value === key ? '' : key
}

function clearSkyLaneMenu(key) {
  if (skyLaneMenuKey.value === key) {
    skyLaneMenuKey.value = ''
  }
}

function toggleSkyEventDetail(key) {
  skyEventDetailKey.value = skyEventDetailKey.value === key ? '' : key
}

function clearSkyEventDetail(key) {
  if (skyEventDetailKey.value === key) {
    skyEventDetailKey.value = ''
  }
}

// Dialog „Eintrag nachtragen/bearbeiten" (id null = neu)
const entryDialog = reactive({
  open: false,
  id: null,
  kind: 'sleep',
  date: getLocalDateKey(),
  time: '',
  // Optionale Selbsteinschätzung „ausgeschlafen“ (nur Aufwachen).
  quality: 0
})

// Qualität ist immer editierbar (nur für Aufwachen).
const canEditQuality = computed(() => entryDialog.kind === 'wake')

// Hover/Tap-Zustand des Rhythmus-Charts
const timelineHover = ref(null)
let timelineHoverTimer = null

const RANGES = [3, 7, 14, 30]
const DEFAULT_RANGE = 3

// Wachphasen über 2 Tage sind untypisch – Hinweis, keine Wertungsgrenze.
const LONG_AWAKE_MS = 48 * 60 * 60 * 1000

// Ohne Eintrag über 24 h gilt die Zeit im Chart als unbestätigt (Lücke):
// Linie + Hintergrund werden dort ausgegraut.
const TIMELINE_GAP_MS = 24 * 60 * 60 * 1000

// Fällt auf lokale Anzeige-Daten zurück, wenn das Modul ohne RLG-Instanz
// gerendert wird (Dialog, Einzel-Seite). Es gibt dann nichts zu speichern.
const localModelData = reactive({
  title: t('RLG.sleep.title'),
  rangeDays: DEFAULT_RANGE
})

const modelData = computed(() => {
  if (props.moduleData) {
    return props.moduleData
  }

  return modulePageStore.findModule(props.id)?.data?.[0] ?? localModelData
})

// Legacy-Statistik-Kacheln zusätzlich zur Liste anzeigen (gerätespezifisch).
const showStatChips = computed({
  get: () => storeConfig.settings.sleepShowStatChips === true,
  set: (value) => {
    storeConfig.settings.sleepShowStatChips = value === true
    storeConfig.saveStore()
  }
})

// Einklapp-Zustand der Statistik-Expansionen je Tab (Default zu, Gerät).
const dayDataOpen = computed({
  get: () => storeConfig.settings.dayDataOpen === true,
  set: (value) => {
    storeConfig.settings.dayDataOpen = value === true
    storeConfig.saveStore()
  }
})

const dayDataLocation = computed(() => (
  normalizeDayDataLocation(storeConfig.settings.dayDataLocation)
))

const manualLatitudeInput = ref('')
const manualLongitudeInput = ref('')
const locationMenuOpen = ref(false)
const manualCoordsOpen = ref(false)
const placeSearchQuery = ref('')
const placeSearchResults = ref([])
const placeSearchLoading = ref(false)
const placeSearchError = ref('')
const placeSearchPerformed = ref(false)
let placeSearchController = null

const dayDataLocationLabel = computed(() => {
  const location = dayDataLocation.value

  if (!location) {
    return ''
  }

  if (location.label) {
    return location.label
  }

  return `${location.latitude.toFixed(4)}°, ${location.longitude.toFixed(4)}°`
})

function parseCoordinateInput(value) {
  const raw = String(value ?? '').trim().replace(',', '.')

  if (!raw) {
    return null
  }

  const number = Number(raw)

  return Number.isFinite(number) ? number : null
}

const manualLocationValid = computed(() => {
  const latitude = parseCoordinateInput(manualLatitudeInput.value)
  const longitude = parseCoordinateInput(manualLongitudeInput.value)

  return latitude !== null &&
    longitude !== null &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
})

function setDayDataLocation(value) {
  const normalized = normalizeDayDataLocation(value)

  storeConfig.settings.dayDataLocation = normalized
  storeConfig.saveStore()
  return normalized
}

function handleGeolocationLocation(value) {
  if (setDayDataLocation(value)) {
    locationMenuOpen.value = false
  }
}

function applyManualLocation() {
  if (!manualLocationValid.value) {
    return
  }

  setDayDataLocation({
    latitude: parseCoordinateInput(manualLatitudeInput.value),
    longitude: parseCoordinateInput(manualLongitudeInput.value)
  })
  locationMenuOpen.value = false
}

async function searchDayDataPlaces() {
  const query = String(placeSearchQuery.value ?? '').trim()

  if (query.length < 2) {
    return
  }

  if (placeSearchController) {
    placeSearchController.abort()
  }

  const controller = new AbortController()

  placeSearchController = controller
  placeSearchLoading.value = true
  placeSearchError.value = ''
  placeSearchPerformed.value = false

  try {
    const results = await searchGeocodingPlaces(query, {
      language: locale.value,
      signal: controller.signal
    })

    if (controller.signal.aborted || placeSearchController !== controller) {
      return
    }

    placeSearchResults.value = results
    placeSearchPerformed.value = true
  } catch {
    if (controller.signal.aborted || placeSearchController !== controller) {
      return
    }

    placeSearchResults.value = []
    placeSearchPerformed.value = true
    placeSearchError.value = t('RLG.sleep.dayData.placeSearchError')
  } finally {
    if (placeSearchController === controller) {
      placeSearchController = null
      placeSearchLoading.value = false
    }
  }
}

function selectGeocodedPlace(place) {
  if (!place) {
    return
  }

  setDayDataLocation({
    latitude: place.latitude,
    longitude: place.longitude,
    label: place.label
  })
  placeSearchQuery.value = place.label
  placeSearchResults.value = []
  placeSearchPerformed.value = false
  placeSearchError.value = ''
  locationMenuOpen.value = false
}

watch(locationMenuOpen, isOpen => {
  if (isOpen) {
    return
  }

  if (placeSearchController) {
    placeSearchController.abort()
    placeSearchController = null
  }

  placeSearchLoading.value = false
  placeSearchError.value = ''
  placeSearchResults.value = []
  placeSearchPerformed.value = false
})

watch(
  dayDataLocation,
  location => {
    manualLatitudeInput.value = location ? String(location.latitude) : ''
    manualLongitudeInput.value = location ? String(location.longitude) : ''

    // Gespeicherter Ortsname bleibt im Suchfeld sichtbar.
    placeSearchQuery.value = location?.label ?? ''
  },
  {immediate: true}
)

const sleepStatsOpen = computed({
  get: () => storeConfig.settings.sleepStatsSleepOpen === true,
  set: (value) => {
    storeConfig.settings.sleepStatsSleepOpen = value === true
    storeConfig.saveStore()
  }
})

const wakeStatsOpen = computed({
  get: () => storeConfig.settings.sleepStatsWakeOpen === true,
  set: (value) => {
    storeConfig.settings.sleepStatsWakeOpen = value === true
    storeConfig.saveStore()
  }
})

// Zeitraum der Statistik (im Modul gespeichert, nicht in den RLG-Settings)
const rangeDays = computed({
  get: () => {
    const value = Number(storeConfig.settings.sleepRangeDays)

    return RANGES.includes(value) ? value : DEFAULT_RANGE
  },
  set: (value) => {
    const next = RANGES.includes(Number(value))
      ? Number(value)
      : DEFAULT_RANGE

    storeConfig.settings.sleepRangeDays = next
    storeConfig.saveStore()
  }
})

const rangeOptions = computed(() =>
  RANGES.map(value => ({
    value,
    label: t('RLG.sleep.rangeShort', {count: value})
  }))
)

// Schnellmenü: Vorschlagszeiten auf 30/15 Minuten runden (0 = frei).
const QUICK_ROUND_MINUTES = [30, 15, 0]

const quickRoundMinutes = computed({
  get: () => {
    const value = Number(storeConfig.settings.sleepQuickRoundMinutes)

    return QUICK_ROUND_MINUTES.includes(value) ? value : 30
  },
  set: (value) => {
    const next = Number(value)
    const safe = QUICK_ROUND_MINUTES.includes(next) ? next : 30

    storeConfig.settings.sleepQuickRoundMinutes = safe
    storeConfig.saveStore()
  }
})

const quickRoundOptions = computed(() => [
  {label: t('RLG.sleep.quickRound30'), value: 30},
  {label: t('RLG.sleep.quickRound15'), value: 15},
  {label: t('RLG.sleep.quickRoundFree'), value: 0}
])

// Tabs oben im Modul-Header: Sleep (bisheriger Inhalt) | Wake (Präsenz).
// Zuletzt aktiver Tab wird gerätespezifisch in hgc-config gemerkt.
const activeTab = computed({
  get: () => (
    storeConfig.settings.sleepActiveTab === 'wake' ? 'wake' : 'sleep'
  ),
  set: (value) => {
    const next = value === 'wake' ? 'wake' : 'sleep'

    storeConfig.settings.sleepActiveTab = next
    storeConfig.saveStore()
  }
})

const tabOptions = computed(() => [
  {label: t('RLG.sleep.tabSleep'), value: 'sleep'},
  {label: t('RLG.sleep.tabWake'), value: 'wake'}
])

// Ziel-Button exakt so hoch wie der Zeitraum-Select daneben.
const goalButtonStyle = computed(() => {
  const size = rlgSettingsStore.settings.modulesDense ? '32px' : '40px'

  return {
    width: size,
    height: size,
    minWidth: size,
    minHeight: size
  }
})

// Ziele als "HH:MM" im Modul gespeichert. Leer = kein Ziel (inaktiv).
const goalWake = computed({
  get: () => String(modelData.value.goalWake ?? ''),
  set: (value) => {
    modelData.value.goalWake = String(value ?? '')
  }
})

const goalSleep = computed({
  get: () => String(modelData.value.goalSleep ?? ''),
  set: (value) => {
    modelData.value.goalSleep = String(value ?? '')
  }
})

// Präsenz-Tracking (gerätespezifisch in hgc-config, Default aus).
const presenceEnabled = computed({
  get: () => storeConfig.settings.sleepPresenceEnabled === true,
  set: (value) => {
    const next = value === true

    storeConfig.settings.sleepPresenceEnabled = next

    if (!next) {
      // Datenschutz: Ausschalten löscht gesammelte Samples und lokale
      // Schlafphasen-Vorschläge sofort.
      storeConfig.settings.sleepPresenceDays = []
      storeConfig.settings.sleepPresencePhaseOverrides = {}
      storeConfig.settings.sleepPresenceCustomPhases = []
      storeConfig.settings.sleepPresenceHiddenPhases = []
    }

    storeConfig.saveStore()
  }
})

// Start der Anzeige (lokale Mitternacht vor rangeDays - 1 Tagen)
const rangeStart = computed(() => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (rangeDays.value - 1))

  return start.getTime()
})

// Nur plausible Paare (≤ 24 h) zählen für Dauer, Ø-Werte und Balken.
// Lücken bleiben Lücken: es wird nichts interpoliert oder aufgefüllt.
const statsSessions = computed(() =>
  sleepStore.sessions.filter(session => session.valid)
)

const rangeSessions = computed(() =>
  statsSessions.value.filter(session => session.end >= rangeStart.value)
)

// Ausgeschlossene Paare im Zeitraum (z. B. vergessenes „Aufwachen")
const implausibleCount = computed(() =>
  sleepStore.sessions.filter(
    session => !session.valid && session.end >= rangeStart.value
  ).length
)

const kindOptions = computed(() => [
  {label: t('RLG.sleep.kindWake'), value: 'wake'},
  {label: t('RLG.sleep.kindSleep'), value: 'sleep'}
])

const entryTimestamp = computed(() =>
  parseLocalDateTime(entryDialog.date, entryDialog.time)
)

const entryError = computed(() => {
  const at = entryTimestamp.value

  if (!Number.isFinite(at)) {
    return t('RLG.sleep.invalidDateTime')
  }

  if (at > Date.now() + 5 * 60 * 1000) {
    return t('RLG.sleep.futureEntry')
  }

  return ''
})

// Eine Zeile pro Tag (mehrere Sessions an einem Tag werden summiert)
const dayRows = computed(() => {
  const rows = new Map()

  for (const session of rangeSessions.value) {
    const hasQuality = Number.isFinite(Number(session.quality))
    const quality = hasQuality ? Number(session.quality) : 0

    const row = rows.get(session.dateKey)

    if (!row) {
      rows.set(session.dateKey, {
        dateKey: session.dateKey,
        date: new Date(session.end),
        start: session.start,
        end: session.end,
        duration: session.duration,
        count: 1,
        qualitySum: quality,
        qualityCount: hasQuality ? 1 : 0,
        qualities: hasQuality ? [quality] : []
      })

      continue
    }

    row.start = Math.min(row.start, session.start)
    row.end = Math.max(row.end, session.end)
    row.duration += session.duration
    row.count += 1

    if (hasQuality) {
      row.qualitySum += quality
      row.qualityCount += 1
      row.qualities.push(quality)
    }
  }

  return [...rows.values()]
  .map(row => ({
    ...row,
    quality: row.qualityCount > 0
      ? Math.round(row.qualitySum / row.qualityCount)
      : null
  }))
  .sort((a, b) => a.end - b.end)
})

// Liste: max. 7 Zeilen gleichzeitig; bei 14/30 Tagen starten wir mit 3
// sichtbaren Zeilen und scrollen nach unten (neueste). Chevron: 3 ↔ 7.
const dayListDays = ref(3)

const sleepDaysScrollRef = ref(null)

const recentStartIndex = computed(() =>
  Math.max(0, dayRows.value.length - 3)
)

function isOlderThanRecent(row) {
  const index = dayRows.value.indexOf(row)

  return index >= 0 && index < recentStartIndex.value
}

function toggleDayListDays() {
  dayListDays.value = dayListDays.value === 3 ? 7 : 3
}

const dayListMaxHeight = computed(() => {
  const extra = dayListDays.value === 3 ? 50 : 0

  return `${(dayListDays.value * 38) + extra}px`
})

async function scrollDayListToBottom() {
  await nextTick()

  const element = sleepDaysScrollRef.value

  if (element) {
    element.scrollTop = element.scrollHeight
  }
}

// Wochenansicht zeigt 7, sonst 3; bei 14/30 bleibt es bei 3 + Scrollen.
watch(
  () => rangeDays.value,
  (days) => {
    dayListDays.value = days === 7 ? 7 : 3
    scrollDayListToBottom()
  }
)

watch(
  () => [dayRows.value.length, dayListDays.value],
  () => scrollDayListToBottom()
)

// Tageszeiten-Spalte: Klick wechselt zwischen Prozent neben dem Datum
// (Default, ohne Bar) und der Quality-Bar unter den Zeiten.
const dayQualityInline = ref(true)

function toggleDayQualityView() {
  dayQualityInline.value = !dayQualityInline.value
}

const maxDuration = computed(() =>
  Math.max(1, ...dayRows.value.map(row => row.duration))
)

const maxDurationLabel = computed(() => {
  const hours = maxDuration.value / (60 * 60 * 1000)

  return `${hours.toLocaleString(locale.value, {maximumFractionDigits: 1})} h`
})

const averages = computed(() => {
  const list = rangeSessions.value

  if (!list.length) {
    return {duration: '—', times: '—'}
  }

  const averageMs = list.reduce(
    (sum, session) => sum + session.duration,
    0
  ) / list.length

  return {
    duration: formatDuration(averageMs / 1000),
    times: `${averageTimeOfDay(list.map(session => session.start))} / ` +
      `${averageTimeOfDay(list.map(session => session.end))}`
  }
})

const statusTime = computed(() =>
  sleepStore.lastEntry ? formatTime(sleepStore.lastEntry.at) : ''
)

const statusDuration = computed(() => {
  if (!sleepStore.lastEntry) {
    return ''
  }

  return formatDuration((now.value - sleepStore.lastEntry.at) / 1000)
})

const lastEntryKindLabel = computed(() =>
  sleepStore.lastEntry ? kindLabel(sleepStore.lastEntry.kind) : ''
)

// Alle Einzel-Einträge für den Verlauf, neueste zuerst
const historyEntries = computed(() =>
  [...sleepStore.entries].reverse()
)

// Letzte gültige (plausible) Session für die Live-Kacheln
const lastValidSession = computed(() => {
  const list = sleepStore.sessions

  for (let index = list.length - 1; index >= 0; index--) {
    if (list[index].valid) {
      return list[index]
    }
  }

  return null
})

// Live-Werte: letzte Schlaflänge + aktuelle Wachzeit
const live = computed(() => {
  const session = lastValidSession.value
  const last = sleepStore.lastEntry
  const isAwake = last?.kind === 'wake'
  const awakeMs = isAwake ? Math.max(0, now.value - last.at) : null

  return {
    sleepDuration: session
      ? formatDuration(session.duration / 1000)
      : '—',
    sleepRange: session
      ? `${formatTime(session.start)} → ${formatTime(session.end)}`
      : '',
    awakeDuration: awakeMs !== null
      ? formatDuration(awakeMs / 1000)
      : '—',
    awakeCaption: isAwake
      ? t('RLG.sleep.sinceTime', {time: formatTime(last.at)})
      : (sleepStore.isSleeping ? t('RLG.sleep.currentlySleeping') : '')
  }
})

// Durchschnitt Schlaf: letzte 3 Kalendertage (heute inklusive).
const averageSleepWindowStart = computed(() => {
  const start = new Date()

  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - 2)

  return start.getTime()
})

const averageSleep3Days = computed(() => {
  const list = statsSessions.value.filter(
    session => session.end >= averageSleepWindowStart.value
  )

  if (!list.length) {
    return '—'
  }

  const averageMs = list.reduce(
    (sum, session) => sum + session.duration,
    0
  ) / list.length

  return formatDuration(averageMs / 1000)
})

// Schlafmenge der letzten 24 h (rollierend, nur plausible Sessions).
const sleepLast24hMs = computed(() => {
  const end = now.value
  const start = end - (24 * 60 * 60 * 1000)

  return statsSessions.value.reduce((sum, session) => {
    const overlap = Math.max(
      0,
      Math.min(session.end, end) - Math.max(session.start, start)
    )

    return sum + (Number.isFinite(overlap) ? overlap : 0)
  }, 0)
})

// Feste, dünne Statistikliste der Sleep-Ansicht (ersetzt die Kacheln).
const sleepStatRows = computed(() => {
  const stats = live.value
  const avg = averages.value

  return [
    {
      key: 'sleep24h',
      label: t('RLG.sleep.last24hSleep'),
      value: formatDuration(sleepLast24hMs.value / 1000),
      caption: '',
      hint: t('RLG.sleep.statsHintLast24h')
    },
    {
      key: 'averageSleep',
      label: t('RLG.sleep.averageSleep'),
      value: averageSleep3Days.value,
      caption: t('RLG.sleep.last3Days'),
      hint: t('RLG.sleep.statsHintAverageSleep')
    },
    {
      key: 'currentAwake',
      label: t('RLG.sleep.currentAwake'),
      value: stats.awakeDuration,
      caption: stats.awakeCaption,
      hint: t('RLG.sleep.statsHintCurrentAwake')
    },
    {
      key: 'averageTimes',
      label: t('RLG.sleep.averageTimes'),
      value: avg.times,
      caption: '',
      hint: t('RLG.sleep.statsHintAverageTimes')
    }
  ]
})

// Aufwachen-Einträge, nach denen länger als 2 Tage keine Schlafphase folgt
const longAwakeIds = computed(() => {
  const ids = new Set()
  let openWake = null

  for (const entry of sleepStore.entries) {
    if (entry.kind === 'wake') {
      openWake = entry
      continue
    }

    if (openWake && entry.at - openWake.at > LONG_AWAKE_MS) {
      ids.add(openWake.id)
    }

    openWake = null
  }

  // Noch offene Wachphase (letzter Eintrag = Aufwachen)
  if (openWake && now.value - openWake.at > LONG_AWAKE_MS) {
    ids.add(openWake.id)
  }

  return ids
})

const currentAwakeTooLong = computed(() =>
  sleepStore.lastEntry?.kind === 'wake'
  && now.value - sleepStore.lastEntry.at > LONG_AWAKE_MS
)

// Wake-Tab: read-only Auswertung der lokalen Präsenz-Slots (15 min).
const presenceSummary = computed(() =>
  buildPresenceSummary(
    storeConfig.settings.sleepPresenceDays,
    rangeDays.value,
    now.value
  )
)

/**
 * Minuten als Dauer formatieren (0 bleibt als "0 min" sichtbar).
 * @param {number} minutes
 */
function formatPresenceDuration(minutes) {
  const total = Number(minutes)

  if (!Number.isFinite(total) || total <= 0) {
    return '0 min'
  }

  return formatDuration(total * 60)
}

const wakeRows = computed(() => presenceSummary.value.rows)

// Hybrid-Schlafphasen: bestätigte hgc-sleep-Sessions + lokale Vorschläge aus
// Präsenzlücken/Custom-Fenstern. Drag-Vorschau überschreibt nur die Anzeige.
const sleepPhases = computed(() => derivePresenceSleepPhases({
  presenceDays: storeConfig.settings.sleepPresenceDays,
  sessions: sleepStore.sessions,
  overrides: storeConfig.settings.sleepPresencePhaseOverrides,
  customPhases: storeConfig.settings.sleepPresenceCustomPhases,
  hiddenPhases: storeConfig.settings.sleepPresenceHiddenPhases,
  now: now.value
}))

const sleepDrag = reactive({
  active: false,
  moved: false,
  phaseId: '',
  mode: '',
  pointerId: null,
  startClientX: 0,
  trackWidth: 0,
  originalStart: 0,
  originalEnd: 0,
  previewStart: 0,
  previewEnd: 0
})

const sleepPhasesForDisplay = computed(() => {
  const phases = sleepPhases.value

  if (!sleepDrag.active || !sleepDrag.moved) {
    return phases
  }

  return phases.map(phase => (
    phase.id === sleepDrag.phaseId
      ? {...phase, start: sleepDrag.previewStart, end: sleepDrag.previewEnd}
      : phase
  ))
})

const sleepSegmentsByDay = computed(() => splitSleepPhasesByDay(
  sleepPhasesForDisplay.value,
  wakeRows.value.map(row => row.dateKey)
))

// Anzeige: jüngster Tag oben, ältester unten (Daten bleiben chronologisch).
const wakeChartRows = computed(() => [...wakeRows.value]
  .reverse()
  .map(row => ({
    ...row,
    sleepSegments: sleepSegmentsByDay.value.get(row.dateKey) ?? []
  })))

const hasVisibleSleepPhases = computed(() => wakeChartRows.value
  .some(row => row.sleepSegments.length > 0))

const wakeChartStartDate = computed(() => (
  wakeRows.value.length
    ? wakeRows.value[0].date
    : new Date(rangeStart.value)
))

const wakeChartEndDate = computed(() => (
  wakeRows.value.length
    ? wakeRows.value[wakeRows.value.length - 1].date
    : new Date(now.value)
))

const wakeTodayRange = computed(() => {
  const today = presenceSummary.value.today

  if (!today.hasData) {
    return '—'
  }

  return formatSlotSpan(today.firstSlot, today.lastSlot)
})

const wakeTodayCaption = computed(() => {
  const today = presenceSummary.value.today

  if (!today.hasData) {
    return t('RLG.sleep.presenceTodayNone')
  }

  return t('RLG.sleep.presenceTodayCaption', {
    duration: formatPresenceDuration(today.activeMinutes)
  })
})

const wakeMedianLabel = computed(() => {
  const minutes = presenceSummary.value.wakeMedianMinutes

  return minutes === null ? '—' : formatMinutesOfDay(minutes)
})

const wakeAverageDayLabel = computed(() => {
  const minutes = presenceSummary.value.averageActiveMinutes

  return minutes === null ? '—' : formatPresenceDuration(minutes)
})

// Letztes Ende einer gültigen Schlafphase (für „Wach seit“).
const lastSleepPhaseEnd = computed(() => {
  let latest = 0

  for (const session of statsSessions.value) {
    if (Number.isFinite(session.end) && session.end > latest) {
      latest = session.end
    }
  }

  return latest || null
})

const awakeSince = computed(() => {
  if (sleepStore.isSleeping) {
    return {
      value: '—',
      caption: t('RLG.sleep.currentlySleeping')
    }
  }

  const end = lastSleepPhaseEnd.value

  if (!end) {
    return {value: '—', caption: ''}
  }

  return {
    value: formatDuration(Math.max(0, now.value - end) / 1000),
    caption: t('RLG.sleep.sinceTime', {time: formatTime(end)})
  }
})

// Feste, dünne Statistikliste der Wake-Ansicht (ersetzt die Kacheln).
const wakeStatRows = computed(() => [
  {
    key: 'awakeSince',
    label: t('RLG.sleep.awakeSince'),
    value: awakeSince.value.value,
    caption: awakeSince.value.caption,
    hint: t('RLG.sleep.statsHintAwakeSince')
  }
])

// Chart: eine Zeile je Tag im Zeitraum, 96 Slots (15 min) als Aktivitätsstreifen.
const WAKE_AXIS_HOURS = [0, 6, 12, 18, 24]

const wakeRowHeight = computed(() => {
  if (rangeDays.value >= 30) {
    return 22
  }

  if (rangeDays.value >= 14) {
    return 24
  }

  return rangeDays.value >= 7 ? 28 : 34
})

const wakeChartMaxHeight = computed(() => {
  const contentHeight = wakeRows.value.length * wakeRowHeight.value

  return contentHeight > 240 ? '240px' : `${contentHeight}px`
})

const wakeChartScrollRef = ref(null)
const wakeChartBodyRef = ref(null)

async function scrollWakeChartToTop() {
  await nextTick()

  const element = wakeChartScrollRef.value

  if (element) {
    element.scrollTop = 0
  }
}

watch(
  () => [rangeDays.value, activeTab.value, wakeRows.value.length],
  () => {
    if (activeTab.value === 'wake') {
      scrollWakeChartToTop()
    }
  }
)

/**
 * Slot-Lauf als Prozentposition im 24-h-Track.
 * @param {{start: number, end: number}} run
 */
function wakeRunStyle(run) {
  return {
    left: `${(run.start / PRESENCE_SLOTS_PER_DAY) * 100}%`,
    width: `${((run.end - run.start) / PRESENCE_SLOTS_PER_DAY) * 100}%`
  }
}

const wakeHover = ref(null)
let wakeHoverTimer = null

/**
 * Hover/Tap auf einer Tageszeile: Datum, Slot-Zeitraum, Status und
 * Tages-Präsenzdauer ermitteln. Slot-Grad: 0 = keine, 1 = Präsenz,
 * 2 = Interaktion.
 * @param {PointerEvent} event
 * @param {{dateKey: string, date: Date, slots: number[], activeMinutes: number}} row
 */
function handleWakePointer(event, row) {
  if (sleepDrag.active) {
    return
  }

  const track = event.currentTarget
  const rect = track.getBoundingClientRect()

  if (!rect.width) {
    return
  }

  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  const slot = Math.min(
    PRESENCE_SLOTS_PER_DAY - 1,
    Math.floor(ratio * PRESENCE_SLOTS_PER_DAY)
  )
  const level = Number(row.slots[slot]) || 0
  const label = level >= 2
    ? t('RLG.sleep.presenceTooltipInteraction')
    : (level >= 1
      ? t('RLG.sleep.presenceTooltipActive')
      : t('RLG.sleep.presenceTooltipInactive'))

  const bodyRect = wakeChartBodyRef.value?.getBoundingClientRect()
  const pointerX = bodyRect
    ? Math.min(bodyRect.width, Math.max(0, event.clientX - bodyRect.left))
    : 0
  const pointerY = bodyRect
    ? Math.min(bodyRect.height, Math.max(0, event.clientY - bodyRect.top))
    : 0

  wakeHover.value = {
    kind: 'presence',
    dateKey: row.dateKey,
    ratio,
    pointerX,
    pointerY,
    bodyWidth: bodyRect?.width ?? 0,
    bodyHeight: bodyRect?.height ?? 0,
    levelClass: level >= 2
      ? 'interaction'
      : (level >= 1 ? 'active' : 'inactive'),
    timeRange: formatSlotRange(slot),
    label,
    dateLabel: formatDayLabel(row.date),
    dayTotal: t('RLG.sleep.presenceTooltipDayTotal', {
      duration: formatPresenceDuration(row.activeMinutes)
    })
  }

  // Touch: Detailkarte nach kurzer Zeit wieder ausblenden
  if (event.pointerType !== 'mouse') {
    clearTimeout(wakeHoverTimer)
    wakeHoverTimer = setTimeout(() => {
      wakeHover.value = null
    }, 2500)
  }
}

/**
 * Blendet die Wake-Chart-Details beim Verlassen aus (Touch behält sie kurz).
 */
function clearWakeHover(event) {
  if (event?.pointerType && event.pointerType !== 'mouse') {
    return
  }

  wakeHover.value = null
}

// Einzelner Tooltip direkt am Mauszeiger (kleiner Abstand, an Chart-Rändern
// eingeklemmt). Größe wird nach Inhaltswechsel gemessen, damit die Position
// auch bei langen Datums-/Dauertexten exakt bleibt.
const WAKE_TOOLTIP_GAP = 8
const WAKE_TOOLTIP_MARGIN = 4
const wakeTooltipRef = ref(null)
const wakeTooltipSize = reactive({width: 170, height: 72})

watch(
  () => wakeHover.value
    ? [
      wakeHover.value.kind,
      wakeHover.value.dateKey ?? wakeHover.value.phaseId,
      wakeHover.value.timeRange,
      wakeHover.value.label,
      wakeHover.value.dayTotal
    ]
    : null,
  value => {
    if (!value) {
      return
    }

    nextTick(() => {
      const element = wakeTooltipRef.value

      if (!element) {
        return
      }

      const width = Math.ceil(element.offsetWidth)
      const height = Math.ceil(element.offsetHeight)

      if (width > 0 && height > 0) {
        wakeTooltipSize.width = width
        wakeTooltipSize.height = height
      }
    })
  },
  {flush: 'post'}
)

const wakeHoverTooltipStyle = computed(() => {
  const hover = wakeHover.value

  if (!hover) {
    return {}
  }

  const bodyWidth = Number(hover.bodyWidth) || 0
  const bodyHeight = Number(hover.bodyHeight) || 0
  const tooltipWidth = wakeTooltipSize.width || 170
  const tooltipHeight = wakeTooltipSize.height || 72
  const maxLeft = Math.max(
    WAKE_TOOLTIP_MARGIN,
    bodyWidth - tooltipWidth - WAKE_TOOLTIP_MARGIN
  )
  const maxTop = Math.max(
    WAKE_TOOLTIP_MARGIN,
    bodyHeight - tooltipHeight - WAKE_TOOLTIP_MARGIN
  )
  const rightLeft = hover.pointerX + WAKE_TOOLTIP_GAP
  const leftLeft = hover.pointerX - WAKE_TOOLTIP_GAP - tooltipWidth
  let left

  if (rightLeft + tooltipWidth <= bodyWidth - WAKE_TOOLTIP_MARGIN) {
    left = rightLeft
  } else if (leftLeft >= WAKE_TOOLTIP_MARGIN) {
    left = leftLeft
  } else {
    // Weder rechts noch links genug Platz: mittig über/unter dem Zeiger.
    left = hover.pointerX - (tooltipWidth / 2)
  }

  left = Math.max(WAKE_TOOLTIP_MARGIN, Math.min(left, maxLeft))

  let top = hover.pointerY + WAKE_TOOLTIP_GAP

  if (bodyHeight && top + tooltipHeight > bodyHeight - WAKE_TOOLTIP_MARGIN) {
    top = hover.pointerY - WAKE_TOOLTIP_GAP - tooltipHeight
  }

  top = Math.max(WAKE_TOOLTIP_MARGIN, Math.min(top, maxTop))

  return {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`
  }
})

// region SLEEP PHASES (Hybrid aus Präsenz + hgc-sleep)

const SLEEP_DRAG_THRESHOLD_PX = 4
const SLEEP_DOUBLE_TAP_MS = 350
const SLEEP_DOUBLE_TAP_DISTANCE_PX = 18
const DAY_MS = 24 * 60 * 60 * 1000
const sleepLastTap = {phaseId: '', at: 0, x: 0, y: 0}
const wakeTrackLastTap = {dateKey: '', at: 0, x: 0, y: 0}
let sleepDragCaptureTarget = null

/**
 * Segment-Style (Prozent der 24-h-Achse).
 * @param {{leftPercent: number, widthPercent: number}} segment
 */
function wakeSleepSegmentStyle(segment) {
  return {
    left: `${segment.leftPercent}%`,
    width: `${Math.max(0.8, segment.widthPercent)}%`
  }
}

/**
 * Zeitraum einer Schlafphase (Datum + Start–Ende, ggf. über Mitternacht).
 * @param {{start: number, end: number}} phase
 */
function formatSleepPhaseRange(phase) {
  const startDate = new Date(phase.start)
  const endDate = new Date(phase.end)
  const sameDay = getLocalDateKey(startDate) === getLocalDateKey(endDate)

  if (sameDay) {
    return `${formatDayLabel(startDate)} · ${formatTime(phase.start)}–${formatTime(phase.end)}`
  }

  return `${formatDayLabel(startDate)} ${formatTime(phase.start)} – ` +
    `${formatDayLabel(endDate)} ${formatTime(phase.end)}`
}

function sleepPhaseStateLabel(phase) {
  return phase.confirmed
    ? t('RLG.sleep.presencePhaseConfirmed')
    : t('RLG.sleep.presencePhaseProposal')
}

function formatSleepPhaseAria(phase) {
  const manual = phase.origin === 'manual'
    ? ` · ${t('RLG.sleep.presencePhaseManual')}`
    : ''

  return `${sleepPhaseStateLabel(phase)}${manual}: ${formatSleepPhaseRange(phase)}`
}

function getSleepPhaseById(id) {
  return sleepPhases.value.find(phase => phase.id === id) ?? null
}

/**
 * Schreibt den Schlafphasen-Tooltip (Hover oder laufender Drag).
 * @param {PointerEvent} event
 * @param {Object} phase
 */
function writeSleepPhaseHover(event, phase) {
  const bodyRect = wakeChartBodyRef.value?.getBoundingClientRect()
  const pointerX = bodyRect
    ? Math.min(bodyRect.width, Math.max(0, event.clientX - bodyRect.left))
    : 0
  const pointerY = bodyRect
    ? Math.min(bodyRect.height, Math.max(0, event.clientY - bodyRect.top))
    : 0

  wakeHover.value = {
    kind: 'sleep',
    phaseId: phase.id,
    pointerX,
    pointerY,
    bodyWidth: bodyRect?.width ?? 0,
    bodyHeight: bodyRect?.height ?? 0,
    levelClass: phase.confirmed ? 'sleep-confirmed' : 'sleep-proposal',
    dateLabel: sleepPhaseStateLabel(phase),
    timeRange: formatSleepPhaseRange(phase),
    label: phase.origin === 'manual'
      ? t('RLG.sleep.presencePhaseManual')
      : '',
    dayTotal: t('RLG.sleep.presencePhaseDuration', {
      duration: formatDuration((phase.end - phase.start) / 1000)
    })
  }
}

/**
 * Zeigt denselben Cursor-Tooltip wie die Präsenzwerte, aber mit Phasendaten.
 * @param {PointerEvent} event
 * @param {Object} phase
 */
function handleSleepPhaseHover(event, phase) {
  if (sleepDrag.active) {
    // Nicht stopPropagation: Pointer-Capture leitet pointermove über das
    // Segment; der globale Drag-Listener am Window braucht das Event.
    return
  }

  event.stopPropagation()

  if (event.pointerType && event.pointerType !== 'mouse') {
    return
  }

  writeSleepPhaseHover(event, phase)
}

/**
 * Drag-Tooltip: zeigt während des Verschiebens laufend die Vorschauzeit
 * (inkl. 15-min-Snapping) an der aktuellen Pointer-Position.
 * @param {PointerEvent} event
 */
function updateSleepDragHover(event) {
  if (!sleepDrag.active || !sleepDrag.moved) {
    return
  }

  const phase = getSleepPhaseById(sleepDrag.phaseId)

  if (!phase) {
    return
  }

  writeSleepPhaseHover(event, {
    ...phase,
    start: sleepDrag.previewStart,
    end: sleepDrag.previewEnd
  })
}

function clearSleepDragHover() {
  if (wakeHover.value?.kind === 'sleep') {
    wakeHover.value = null
  }
}

function clearSleepPhaseHover(event, phase) {
  if (sleepDrag.active) {
    return
  }

  if (
    wakeHover.value?.kind === 'sleep' &&
    (!phase || wakeHover.value.phaseId === phase.id)
  ) {
    wakeHover.value = null
  }
}

function getSleepDragBounds() {
  const today = new Date()

  today.setHours(0, 0, 0, 0)

  const minDate = new Date(today)
  const maxDate = new Date(today)

  minDate.setDate(minDate.getDate() - (PRESENCE_RETENTION_DAYS - 1))
  maxDate.setDate(maxDate.getDate() + 1)

  return {min: minDate.getTime(), max: maxDate.getTime()}
}

function clampSleepDragValue(value, min, max) {
  return Math.max(min, Math.min(value, max))
}

function updateSleepDragPreview(deltaMs) {
  const {mode, originalStart: origStart, originalEnd: origEnd} = sleepDrag
  const bounds = getSleepDragBounds()

  if (mode === 'move') {
    const duration = Math.max(
      origEnd - origStart,
      PRESENCE_PHASE_MIN_DURATION_MS
    )
    const start = clampSleepDragValue(
      snapPresenceTimestamp(origStart + deltaMs),
      bounds.min,
      Math.max(bounds.min, bounds.max - duration)
    )

    sleepDrag.previewStart = start
    sleepDrag.previewEnd = start + duration
    return
  }

  if (mode === 'start') {
    const start = clampSleepDragValue(
      snapPresenceTimestamp(origStart + deltaMs),
      bounds.min,
      origEnd - PRESENCE_PHASE_MIN_DURATION_MS
    )

    sleepDrag.previewStart = Math.min(start, origEnd - PRESENCE_PHASE_MIN_DURATION_MS)
    sleepDrag.previewEnd = origEnd
    return
  }

  const end = clampSleepDragValue(
    snapPresenceTimestamp(origEnd + deltaMs),
    origStart + PRESENCE_PHASE_MIN_DURATION_MS,
    bounds.max
  )

  sleepDrag.previewStart = origStart
  sleepDrag.previewEnd = end
}

/**
 * Pointerdown auf einer Schlafphasen-Segmentfläche: Griffe = Start/Ende,
 * Fläche = verschieben. Kurzes Tap wird für Doppel-Tap gemerkt.
 * @param {PointerEvent} event
 * @param {string} phaseId
 */
function startSleepPhasePointer(event, phaseId) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const phase = getSleepPhaseById(phaseId)

  if (!phase) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  const segmentElement = event.currentTarget
  const trackElement = segmentElement.closest('.sleep-wake-chart__track')
  const rect = trackElement?.getBoundingClientRect()

  if (!rect?.width) {
    return
  }

  const handle = event.target?.closest?.('[data-sleep-handle]')
  const mode = handle?.dataset?.sleepHandle ?? 'move'

  wakeHover.value = null
  wakeTrackLastTap.at = 0
  sleepDrag.active = true
  sleepDrag.moved = false
  sleepDrag.phaseId = phaseId
  sleepDrag.mode = mode
  sleepDrag.pointerId = event.pointerId
  sleepDrag.startClientX = event.clientX
  sleepDrag.trackWidth = rect.width
  sleepDrag.originalStart = phase.start
  sleepDrag.originalEnd = phase.end
  sleepDrag.previewStart = phase.start
  sleepDrag.previewEnd = phase.end

  sleepDragCaptureTarget = segmentElement

  try {
    segmentElement.setPointerCapture?.(event.pointerId)
  } catch {
    // Pointer-Capture ist optional; Window-Listener unten tragen den Drag.
  }

  window.addEventListener('pointermove', onSleepDragWindowMove, {passive: false})
  window.addEventListener('pointerup', onSleepDragWindowUp)
  window.addEventListener('pointercancel', onSleepDragWindowCancel)
}

function removeSleepDragListeners() {
  if (typeof window === 'undefined') {
    return
  }

  window.removeEventListener('pointermove', onSleepDragWindowMove)
  window.removeEventListener('pointerup', onSleepDragWindowUp)
  window.removeEventListener('pointercancel', onSleepDragWindowCancel)
}

function resetSleepDrag() {
  sleepDrag.active = false
  sleepDrag.moved = false
  sleepDrag.phaseId = ''
  sleepDrag.mode = ''
  sleepDrag.pointerId = null
  sleepDrag.trackWidth = 0
  sleepDragCaptureTarget = null
}

/**
 * Globaler Pointermove während eines Drags: funktioniert auch, wenn das
 * Segment beim Verschieben über Mitternacht die Tageszeile wechselt.
 * @param {PointerEvent} event
 */
function onSleepDragWindowMove(event) {
  if (!sleepDrag.active || event.pointerId !== sleepDrag.pointerId) {
    return
  }

  const deltaX = event.clientX - sleepDrag.startClientX

  if (!sleepDrag.moved && Math.abs(deltaX) < SLEEP_DRAG_THRESHOLD_PX) {
    return
  }

  event.preventDefault()

  if (!sleepDrag.moved) {
    sleepDrag.moved = true
    sleepLastTap.phaseId = ''
  }

  const deltaMs = (deltaX / sleepDrag.trackWidth) * DAY_MS

  updateSleepDragPreview(deltaMs)
  updateSleepDragHover(event)
}

/**
 * Doppel-Tap-Prüfung (gleiche Phase, kurzes Zeit-/Nähefenster).
 * @param {string} phaseId
 * @param {number} clientX
 * @param {number} clientY
 */
function handleSleepPhaseTap(phaseId, clientX, clientY) {
  const phase = getSleepPhaseById(phaseId)

  if (!phase) {
    return
  }

  const nowTs = Date.now()
  const sameTap = sleepLastTap.phaseId === phaseId &&
    nowTs - sleepLastTap.at <= SLEEP_DOUBLE_TAP_MS &&
    Math.abs(clientX - sleepLastTap.x) <= SLEEP_DOUBLE_TAP_DISTANCE_PX &&
    Math.abs(clientY - sleepLastTap.y) <= SLEEP_DOUBLE_TAP_DISTANCE_PX

  if (sameTap) {
    sleepLastTap.phaseId = ''
    sleepLastTap.at = 0
    toggleSleepPhaseConfirmed(phase)
    return
  }

  sleepLastTap.phaseId = phaseId
  sleepLastTap.at = nowTs
  sleepLastTap.x = clientX
  sleepLastTap.y = clientY
}

function releaseSleepDragCapture(event) {
  if (!sleepDragCaptureTarget) {
    return
  }

  try {
    sleepDragCaptureTarget.releasePointerCapture?.(event.pointerId)
  } catch {
    // Ziel kann beim Zeilenwechsel bereits unmounted sein.
  }
}

/**
 * Globaler Pointerup: Drag committet die neue Zeit; ohne Bewegung Tap.
 * @param {PointerEvent} event
 */
function onSleepDragWindowUp(event) {
  if (!sleepDrag.active || event.pointerId !== sleepDrag.pointerId) {
    return
  }

  event.preventDefault()
  releaseSleepDragCapture(event)

  const phaseId = sleepDrag.phaseId
  const wasMoved = sleepDrag.moved
  const previewStart = sleepDrag.previewStart
  const previewEnd = sleepDrag.previewEnd

  removeSleepDragListeners()
  resetSleepDrag()
  clearSleepDragHover()

  if (wasMoved) {
    sleepLastTap.phaseId = ''
    commitSleepPhaseDrag(phaseId, previewStart, previewEnd)
    return
  }

  handleSleepPhaseTap(phaseId, event.clientX, event.clientY)
}

function onSleepDragWindowCancel(event) {
  if (!sleepDrag.active || event.pointerId !== sleepDrag.pointerId) {
    return
  }

  releaseSleepDragCapture(event)
  removeSleepDragListeners()
  resetSleepDrag()
  clearSleepDragHover()
}

/**
 * Doppel-Tap auf bestätigter Präsenz-Phase (echtes Paar löschen) oder
 * unbestätigtem Vorschlag (Paar in hgc-sleep anlegen). Manuelle Einträge
 * werden nie per Doppel-Tap gelöscht.
 * @param {Object} phase
 */
function toggleSleepPhaseConfirmed(phase) {
  const current = getSleepPhaseById(phase.id) ?? phase

  wakeHover.value = null
  sleepLastTap.phaseId = ''

  if (current.confirmed) {
    if (
      current.origin !== 'presence' ||
      !current.sleepId ||
      !current.wakeId
    ) {
      return
    }

    sleepStore.removeEntries([current.sleepId, current.wakeId])
    return
  }

  sleepStore.createPresencePhaseEntries(current.start, current.end, current.id)
}

/**
 * Rechtsklick auf einen unbestätigten Schlafphasen-Vorschlag löscht ihn:
 * Custom-Fenster aus der Liste, Lücken-Vorschläge über die Hidden-Liste.
 * Bestätigte Phasen bleiben unangetastet (Browser-Kontextmenü bleibt dort).
 * @param {MouseEvent} event
 * @param {Object} phase
 */
function handleSleepPhaseContextMenu(event, phase) {
  const current = phase ? (getSleepPhaseById(phase.id) ?? phase) : null

  if (!current || current.confirmed) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  wakeHover.value = null
  sleepLastTap.phaseId = ''

  if (current.origin === 'custom') {
    const custom = normalizeSleepCustomPhases(
      storeConfig.settings.sleepPresenceCustomPhases
    )
    const next = custom.filter(item => item.id !== current.id)

    if (next.length !== custom.length) {
      storeConfig.settings.sleepPresenceCustomPhases = next
      storeConfig.saveStore()
    }

    return
  }

  if (current.origin !== 'gap') {
    return
  }

  const id = current.proposalId || current.id
  const hidden = normalizeSleepHiddenPhases(
    storeConfig.settings.sleepPresenceHiddenPhases
  )

  if (!hidden.includes(id)) {
    storeConfig.settings.sleepPresenceHiddenPhases = [...hidden, id]
  }

  const overrides = normalizeSleepPhaseOverrides(
    storeConfig.settings.sleepPresencePhaseOverrides
  )

  if (overrides[id]) {
    delete overrides[id]
    storeConfig.settings.sleepPresencePhaseOverrides = overrides
  }

  storeConfig.saveStore()
}

function commitSleepPhaseDrag(phaseId, start, end) {
  const phase = getSleepPhaseById(phaseId)

  if (!phase || end <= start || end - start < PRESENCE_PHASE_MIN_DURATION_MS) {
    return
  }

  if (phase.confirmed) {
    if (phase.sleepId && phase.wakeId) {
      sleepStore.updateSessionEntries(phase.sleepId, phase.wakeId, {
        start,
        end
      })
    }

    return
  }

  if (phase.origin === 'gap') {
    const overrides = normalizeSleepPhaseOverrides(
      storeConfig.settings.sleepPresencePhaseOverrides
    )

    overrides[phaseId] = {start, end}
    storeConfig.settings.sleepPresencePhaseOverrides = overrides
    storeConfig.saveStore()
    return
  }

  if (phase.origin === 'custom') {
    const custom = normalizeSleepCustomPhases(
      storeConfig.settings.sleepPresenceCustomPhases
    )
    const index = custom.findIndex(item => item.id === phaseId)

    if (index >= 0) {
      custom[index] = {...custom[index], start, end}
      storeConfig.settings.sleepPresenceCustomPhases = custom
      storeConfig.saveStore()
    }
  }
}

/**
 * Doppel-Tap auf leeren Track: erzeugt ein zentriertes 1,5-h-Fenster
 * (Vorschlag, 15-Min-Raster) um die getappte Uhrzeit.
 * @param {PointerEvent} event
 * @param {{date: Date}} row
 */
function createEmptySleepProposalAtTap(event, row) {
  const rect = event.currentTarget?.getBoundingClientRect?.()

  if (!rect?.width || !(row.date instanceof Date)) {
    return
  }

  const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  const dayStart = new Date(
    row.date.getFullYear(),
    row.date.getMonth(),
    row.date.getDate()
  ).getTime()
  const center = snapPresenceTimestamp(dayStart + ratio * DAY_MS)
  const start = center - (PRESENCE_PHASE_EMPTY_MS / 2)
  const end = center + (PRESENCE_PHASE_EMPTY_MS / 2)
  const custom = normalizeSleepCustomPhases(
    storeConfig.settings.sleepPresenceCustomPhases
  )
  const id = `custom:${crypto.randomUUID()}`

  custom.push({id, start, end})

  storeConfig.settings.sleepPresenceCustomPhases = custom.sort(
    (a, b) => a.start - b.start
  )
  storeConfig.saveStore()
  wakeHover.value = null
}

/**
 * Klick auf den Track außerhalb von Segmenten: zweiter Klick/Tap im
 * Zeit-/Nähefenster erzeugt ein 1,5-h-Schlaffenster.
 * @param {MouseEvent} event
 * @param {{date: Date}} row
 */
function handleWakeTrackClick(event, row) {
  if (event.target?.closest?.('.sleep-phase-seg')) {
    return
  }

  const nowTs = Date.now()
  const sameTap = wakeTrackLastTap.dateKey === getLocalDateKey(row.date) &&
    nowTs - wakeTrackLastTap.at <= SLEEP_DOUBLE_TAP_MS &&
    Math.abs(event.clientX - wakeTrackLastTap.x) <= SLEEP_DOUBLE_TAP_DISTANCE_PX &&
    Math.abs(event.clientY - wakeTrackLastTap.y) <= SLEEP_DOUBLE_TAP_DISTANCE_PX

  if (sameTap) {
    wakeTrackLastTap.dateKey = ''
    wakeTrackLastTap.at = 0
    createEmptySleepProposalAtTap(event, row)
    return
  }

  wakeTrackLastTap.dateKey = getLocalDateKey(row.date)
  wakeTrackLastTap.at = nowTs
  wakeTrackLastTap.x = event.clientX
  wakeTrackLastTap.y = event.clientY
}

// endregion SLEEP PHASES

// Schlafrhythmus-Chart: Wach = obere Linie, Schlaf = untere Linie.
// Übergänge sind kurze S-Kurven statt harter Sprünge.
const TIMELINE_WIDTH = 600
const TIMELINE_HEIGHT = 112
const TIMELINE_TOP_Y = 24
const TIMELINE_BOTTOM_Y = 88

// Volle Breite der sichtbaren Auswahl: Chart zeigt immer genau die xT
// aus dem Header (3/7/14/30), ohne versteckte 30-Tage-Historie.
const chartStart = computed(() => rangeStart.value)

// Übergänge Wach↔Schlaf: ca. 15 min gesamt (7,5 min je Flanke), asymmetrisch
// (Wach-Seite hart, Schlaf-Seite weich) ohne die alte ~1 h-Drift.
const TIMELINE_TRANSITION_MS = 15 * 60 * 1000
const TIMELINE_TRANSITION_MIN_RADIUS = 0.05

// Ab wann eine Phase als untypisch gilt und gestrichelt gezeichnet wird:
// Schlaf ab 16 h, Wach ab 24 h (jeweils ab dem Start der Phase).
const TIMELINE_SLEEP_DASH_AFTER_MS = 16 * 60 * 60 * 1000
const TIMELINE_AWAKE_DASH_AFTER_MS = 24 * 60 * 60 * 1000

const timelineGradientId = computed(() =>
  `sleep-timeline-gradient-${props.id}`
)

const timelineMaskId = computed(() =>
  `sleep-timeline-mask-${props.id}`
)

const timelineGapMaskId = computed(() =>
  `sleep-timeline-gap-mask-${props.id}`
)

const timelineGapOnlyMaskId = computed(() =>
  `sleep-timeline-gap-only-mask-${props.id}`
)

const timelineStartDate = computed(() => new Date(rangeStart.value))
const timelineEndDate = computed(() => new Date(now.value))

const timelinePath = computed(() => {
  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const span = end - start

  const yOf = kind => kind === 'sleep'
    ? TIMELINE_BOTTOM_Y
    : TIMELINE_TOP_Y

  const xOf = at => ((at - start) / span) * TIMELINE_WIDTH

  // 30 min je Flanke in Chart-Einheiten (gesamt ~60 min), mit Mindestbreite
  const transitionRadius = Math.max(
    TIMELINE_TRANSITION_MIN_RADIUS,
    ((TIMELINE_TRANSITION_MS / 2) / span) * TIMELINE_WIDTH
  )

  // Nur tatsächlich vorhandene Ereignisse zeichnen: vor dem ersten
  // Eintrag im Zeitraum gibt es keine belegte Linie (kein Fake-„Wach").
  const events = sleepStore.entries.filter(
    entry => entry.at >= start && entry.at <= end
  )

  if (!events.length) {
    return ''
  }

  let state = events[0].kind
  let currentX = Math.max(0, Math.min(TIMELINE_WIDTH, xOf(events[0].at)))

  const parts = [`M ${round(currentX)} ${yOf(state)}`]

  for (const entry of events.slice(1)) {
    if (entry.kind === state) {
      continue
    }

    const x = Math.min(
      TIMELINE_WIDTH,
      Math.max(currentX, xOf(entry.at))
    )

    // Radius an den verfügbaren Platz klemmen (dichte Ereignisse)
    const radius = Math.max(0, Math.min(
      transitionRadius,
      (x - currentX) / 2,
      (TIMELINE_WIDTH - x) / 2
    ))

    if (x - radius > currentX) {
      parts.push(`L ${round(x - radius)} ${yOf(state)}`)
    }

    const fromY = yOf(state)
    const toY = yOf(entry.kind)
    const fromIsSleep = fromY === TIMELINE_BOTTOM_Y
    const toIsSleep = toY === TIMELINE_BOTTOM_Y
    // Asymmetrisches Ease: Schlaf-Seite weich (horizontale Tangente),
    // Wach-Seite hart (steiler Ein-/Austritt) – Richtung egal.
    const control1X = fromIsSleep ? x - radius / 2 : x - radius * 0.65
    const control1Y = fromIsSleep ? fromY : fromY + ((toY - fromY) * 0.55)
    const control2X = toIsSleep ? x + radius / 2 : x + radius * 0.65
    const control2Y = toIsSleep ? toY : toY - ((toY - fromY) * 0.55)

    parts.push(
      `C ${round(control1X)} ${round(control1Y)}, ` +
      `${round(control2X)} ${round(control2Y)}, ` +
      `${round(x + radius)} ${toY}`
    )

    state = entry.kind
    currentX = x + radius
  }

  parts.push(`L ${TIMELINE_WIDTH} ${yOf(state)}`)

  return parts.join(' ')
})

// Lücken: Zeiträume ohne Eintrag über 24 h (Linie + Hintergrund grau)
const timelineGaps = computed(() => {
  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const span = end - start
  const xOf = at => Math.min(
    TIMELINE_WIDTH,
    Math.max(0, ((at - start) / span) * TIMELINE_WIDTH)
  )

  const events = sleepStore.entries.filter(
    entry => entry.at >= start && entry.at <= end
  )

  if (!events.length) {
    return []
  }

  const gaps = []

  for (let index = 1; index < events.length; index++) {
    const previous = events[index - 1]
    const next = events[index]

    if (next.at - previous.at > TIMELINE_GAP_MS) {
      const x1 = xOf(previous.at + TIMELINE_GAP_MS)
      const x2 = xOf(next.at)

      gaps.push({x1, width: Math.max(0, x2 - x1)})
    }
  }

  // Offene Lücke bis „jetzt": letzter Eintrag älter als 24 h
  const last = events[events.length - 1]

  if (end - last.at > TIMELINE_GAP_MS) {
    const x1 = xOf(last.at + TIMELINE_GAP_MS)

    gaps.push({
      x1,
      width: Math.max(0, TIMELINE_WIDTH - x1)
    })
  }

  return gaps
})

// Tages-Zähne: jeweils um lokale Mitternacht, nur ein kurzer Zahn unten.
const timelineDayTicks = computed(() => {
  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const span = end - start

  const ticks = []
  const cursor = new Date(start)
  cursor.setHours(24, 0, 0, 0)

  while (cursor.getTime() <= end) {
    const x = ((cursor.getTime() - start) / span) * TIMELINE_WIDTH

    if (x > 0 && x < TIMELINE_WIDTH) {
      ticks.push(round(x))
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  return ticks
})

/**
 * "HH:MM" → Minuten seit Mitternacht (null bei leer/ungültig).
 * @param {string} value
 * @returns {number|null}
 */
function parseTimeToMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? '').trim())

  if (!match) {
    return null
  }

  const hours = Number(match[1])
  const minutes = Number(match[2])

  if (hours > 23 || minutes > 59) {
    return null
  }

  return (hours * 60) + minutes
}

// Ziel-Zeitmarken: pro Tag ein Punkt-Strich für Aufstehen und Schlafen.
const timelineGoalLines = computed(() => {
  const wakeMinutes = parseTimeToMinutes(goalWake.value)
  const sleepMinutes = parseTimeToMinutes(goalSleep.value)

  if (wakeMinutes === null && sleepMinutes === null) {
    return []
  }

  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const span = end - start
  const lines = []
  const cursor = new Date(start)

  cursor.setHours(0, 0, 0, 0)

  while (cursor.getTime() <= end) {
    for (const [kind, minutes] of [
      ['wake', wakeMinutes],
      ['sleep', sleepMinutes]
    ]) {
      if (minutes === null) {
        continue
      }

      const at = new Date(cursor)
      at.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)

      const x = ((at.getTime() - start) / span) * TIMELINE_WIDTH

      if (x > 0 && x < TIMELINE_WIDTH) {
        lines.push({x: round(x), kind})
      }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  return lines
})

// Tagesachse: pro Tag Wochentag + Tag, abhängig von der Breite ausgedünnt.
const timelineDayLabels = computed(() => {
  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const span = end - start

  const days = []
  const cursor = new Date(start)
  cursor.setHours(0, 0, 0, 0)

  while (cursor.getTime() < end) {
    const next = new Date(cursor)
    next.setDate(next.getDate() + 1)

    const dayStart = Math.max(cursor.getTime(), start)
    const dayEnd = Math.min(next.getTime(), end)

    if (dayEnd > dayStart) {
      days.push({
        key: getLocalDateKey(cursor),
        label: formatAxisDay(cursor),
        centerPercent: (((dayStart + dayEnd) / 2 - start) / span) * 100
      })
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  // Labels an die sichtbare Auswahl anpassen: 3/7 Tage → jeder Tag,
  // 14 → jeder 2., 30 → jeder 5.
  const step = Math.max(1, Math.ceil(rangeDays.value / 7))
  const filterEdges = rangeDays.value === 30

  return days
  .filter((day, index) => index % step === 0)
  .filter(day => !filterEdges
    || (day.centerPercent >= 5 && day.centerPercent <= 95))
})

// Gestrichelte Zonen: Phasen über 16 h (Schlaf) bzw. 24 h (Wach).
// Die Intervalle werden über Zustandswechsel gebildet; gleichartige
// Einträge setzen eine laufende Phase NICHT zurück.
const timelineDashedZones = computed(() => {
  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const span = end - start
  const xOf = at => Math.min(
    TIMELINE_WIDTH,
    Math.max(0, ((at - start) / span) * TIMELINE_WIDTH)
  )

  const events = sleepStore.entries.filter(
    entry => entry.at >= start && entry.at <= end
  )

  if (!events.length) {
    return []
  }

  const zones = []
  let state = events[0].kind
  let stateStart = events[0].at

  for (let index = 1; index <= events.length; index++) {
    const next = events[index]

    if (next && next.kind === state) {
      continue
    }

    const boundary = next ? next.at : end

    if (boundary > stateStart) {
      const threshold = state === 'sleep'
        ? TIMELINE_SLEEP_DASH_AFTER_MS
        : TIMELINE_AWAKE_DASH_AFTER_MS

      const dashStart = stateStart + threshold

      if (boundary > dashStart) {
        const x1 = xOf(Math.max(start, dashStart))
        const x2 = xOf(boundary)

        zones.push({
          x1,
          x2,
          width: Math.max(0, x2 - x1),
          y: state === 'sleep' ? TIMELINE_BOTTOM_Y : TIMELINE_TOP_Y
        })
      }
    }

    if (!next) {
      break
    }

    state = next.kind
    stateStart = next.at
  }

  return zones.filter(zone => zone.width > 0)
})

const timelineDashedPath = computed(() =>
  timelineDashedZones.value
  .map(zone => `M ${round(zone.x1)} ${zone.y} L ${round(zone.x2)} ${zone.y}`)
  .join(' ')
)

// Tooltip-Position an den Rändern klemmen (nicht aus der Karte laufen)
const timelineHoverLeft = computed(() => {
  const ratio = timelineHover.value?.ratio ?? 0

  return `${Math.min(0.86, Math.max(0.14, ratio)) * 100}%`
})

// Zeit-Chip am Cursor: links/rechts genug Platz lassen, damit er nicht
// aus dem Plot läuft (der Cursor-Strich selbst bleibt exakt).
const timelineHoverChipLeft = computed(() => {
  const ratio = timelineHover.value?.ratio ?? 0

  return `clamp(40px, ${ratio * 100}%, calc(100% - 40px))`
})

// endregion

// region LIFECYCLE HOOKS

const handleResize = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)

let clockTimer = null

/**
 * Load the stored sleep entries once initially.
 */
onMounted(async () => {
  await sleepStore.loadStore()

  window.addEventListener('resize', handleResize)
  clockTimer = setInterval(() => {
    now.value = Date.now()
  }, 30000)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  removeSleepDragListeners()
  resetSleepDrag()

  if (placeSearchController) {
    placeSearchController.abort()
    placeSearchController = null
  }

  if (clockTimer) {
    clearInterval(clockTimer)
    clockTimer = null
  }

  if (timelineHoverTimer) {
    clearTimeout(timelineHoverTimer)
    timelineHoverTimer = null
  }

  if (wakeHoverTimer) {
    clearTimeout(wakeHoverTimer)
    wakeHoverTimer = null
  }
})

/**
 * Der Zeitraum liegt in data[0] des Moduls – wie bei den Dailies wird
 * jede Änderung dort direkt gespeichert. Auf einer Einzel-Seite
 * (`moduleData`-Prop) gibt es keinen Page-Eintrag, also nichts zu speichern.
 */
watch(
  () => modelData.value,
  () => {
    // Nur speichern, wenn das Modul wirklich an einer RLG-Seite hängt.
    if (props.moduleData || !modulePageStore.findModule(props.id)) {
      return
    }

    modulePageStore.saveStore()
  },
  {deep: true}
)

// endregion

// region FUNCTIONS

/**
 * Bucht die angezeigte Zeit einer Schnellkarte als `sleep` bzw. `wake`.
 * Bewusst ohne Zustands-Guard: Die Karte zeigt eine feste Zeit, der Nutzer
 * bestätigt sie mit dem Check.
 * @param {'sleep'|'wake'} kind
 * @param {number|null} at Zeitstempel (ms)
 */
function logQuickSleep(kind, at) {
  if (!Number.isFinite(at)) {
    return
  }

  sleepStore.addEntry(kind, at)

  // Laufende Dauer sofort neu berechnen (nicht bis zum nächsten Tick warten)
  now.value = Date.now()
}

/**
 * Öffnet den Dialog zum Nachtragen. Vorbelegung: heute, aktuelle Uhrzeit
 * und der nächste sinnvolle Schritt.
 * @param {'sleep'|'wake'} [kind]
 */
function openNewEntry(kind) {
  const current = new Date()

  entryDialog.open = true
  entryDialog.id = null
  entryDialog.kind = kind ?? (sleepStore.isSleeping ? 'wake' : 'sleep')
  entryDialog.date = getLocalDateKey(current)
  entryDialog.time = formatTimeInput(current)
  entryDialog.quality = 0
}

/**
 * Öffnet den Dialog zum Bearbeiten eines bestehenden Eintrags.
 * @param {{id: string, kind: string, at: number}} entry
 */
function openEditEntry(entry) {
  const date = new Date(entry.at)

  entryDialog.open = true
  entryDialog.id = entry.id
  entryDialog.kind = entry.kind
  entryDialog.date = getLocalDateKey(date)
  entryDialog.time = formatTimeInput(date)

  const quality = Number(entry.quality)
  entryDialog.quality = entry.kind === 'wake' && Number.isFinite(quality)
    ? quality
    : 0
}

/**
 * Speichert den Dialog: bestehenden Eintrag aktualisieren oder neu anlegen.
 */
function saveEntryDialog() {
  if (entryError.value) {
    return
  }

  const at = entryTimestamp.value
  const qualityValue = Number(entryDialog.quality)
  const quality = entryDialog.kind === 'wake' && qualityValue > 0
    ? qualityValue
    : null

  if (entryDialog.id) {
    sleepStore.updateEntry(entryDialog.id, {
      kind: entryDialog.kind,
      at,
      quality
    })
  } else {
    sleepStore.addEntry(entryDialog.kind, at, quality)
  }

  now.value = Date.now()
  entryDialog.open = false
}

/**
 * Entfernt die letzte abgeschlossene Session (beide Einträge) nach
 * Bestätigung – z. B. wenn eine ganze Nacht falsch erfasst wurde.
 */
function deleteLastSession() {
  const session = sleepStore.lastSession

  if (!session) {
    return
  }

  $q.dialog({
    title: t('RLG.sleep.deleteSessionTitle'),
    message: t('RLG.sleep.deleteSessionMessage', {
      date: formatDayLabel(new Date(session.end)),
      sleep: formatTime(session.start),
      wake: formatTime(session.end)
    }),
    persistent: true,
    cancel: {label: t('global.label.cancel'), flat: true},
    ok: {label: t('global.label.delete'), color: 'negative', flat: true}
  }).onOk(() => {
    sleepStore.removeEntries([session.sleepId, session.wakeId])
    now.value = Date.now()
  })
}

/**
 * Ermittelt beim Hover/Tap den Zustand an der Zeigerposition und zeigt
 * Zeitraum + Dauer (auch für Lücken).
 */
function handleTimelinePointer(event) {
  const rect = event.currentTarget.getBoundingClientRect()

  if (!rect.width) {
    return
  }

  const offsetX = event.clientX - rect.left
  const ratio = Math.min(1, Math.max(0, offsetX / rect.width))

  const start = chartStart.value
  const end = Math.max(now.value, start + 60000)
  const at = start + ratio * (end - start)

  let current = null
  let next = null

  for (const entry of sleepStore.entries) {
    if (entry.at <= at) {
      current = entry
      continue
    }

    if (entry.at <= end) {
      next = entry
      break
    }
  }

  // Vor dem ersten Eintrag im Zeitraum gibt es keine Linie
  if (!current || current.at < start) {
    timelineHover.value = null
    return
  }

  const segmentEnd = next ? next.at : end
  const inGap = segmentEnd - current.at > TIMELINE_GAP_MS
    && at > current.at + TIMELINE_GAP_MS

  const fromDate = new Date(current.at)
  const endDate = new Date(segmentEnd)
  const sameDay = getLocalDateKey(fromDate) === getLocalDateKey(endDate)

  const dateRange = sameDay
    ? formatDayLabel(fromDate)
    : `${formatDayLabel(fromDate)} – ${formatDayLabel(endDate)}`

  const timeRange = `${formatTime(current.at)} – ` +
    `${next ? formatTime(next.at) : t('RLG.sleep.nowShort')}`

  timelineHover.value = {
    ratio,
    gap: inGap,
    label: inGap
      ? t('RLG.sleep.timelineGap')
      : kindLabel(current.kind),
    dateRange,
    timeRange,
    duration: formatDuration((segmentEnd - current.at) / 1000),
    // Exakter Zeitpunkt unter dem Zeiger (Chip am Cursor)
    time: `${formatShortDate(new Date(at))} · ${formatTime(at)}`
  }

  // Touch: Detailkarte nach kurzer Zeit wieder ausblenden
  if (event.pointerType !== 'mouse') {
    clearTimeout(timelineHoverTimer)
    timelineHoverTimer = setTimeout(() => {
      timelineHover.value = null
    }, 2500)
  }
}

/**
 * Blendet die Chart-Details beim Verlassen aus (Touch behält sie kurz).
 */
function clearTimelineHover(event) {
  if (event?.pointerType && event.pointerType !== 'mouse') {
    return
  }

  timelineHover.value = null
}

/**
 * Entfernt den letzten Eintrag nach Bestätigung.
 */
function undoLastEntry() {
  const entry = sleepStore.lastEntry

  if (!entry) {
    return
  }

  confirmDeleteEntry(entry, t('RLG.sleep.undoMessage', {
    kind: kindLabel(entry.kind),
    time: formatTime(entry.at)
  }))
}

/**
 * Löscht einen beliebigen Eintrag aus dem Verlauf (fehlerhafte
 * Erfassung korrigieren).
 * @param {{id: string, kind: string, at: number}} entry
 */
function deleteHistoryEntry(entry) {
  confirmDeleteEntry(entry, t('RLG.sleep.deleteEntryMessage', {
    kind: kindLabel(entry.kind),
    date: formatDayLabel(new Date(entry.at)),
    time: formatTime(entry.at)
  }))
}

/**
 * Gemeinsame Lösch-Bestätigung: erst nach „Löschen" wird der Eintrag
 * entfernt und die Statistik neu berechnet (computed).
 */
function confirmDeleteEntry(entry, message) {
  $q.dialog({
    title: t('RLG.sleep.deleteEntryTitle'),
    message,
    persistent: true,
    cancel: {label: t('global.label.cancel'), flat: true},
    ok: {label: t('global.label.delete'), color: 'negative', flat: true}
  }).onOk(() => {
    sleepStore.removeEntry(entry.id)
    now.value = Date.now()
  })
}

// endregion

// region HELPER FUNCTIONS

/**
 * Anzeige-Label einer Ereignisart.
 * @param {'sleep'|'wake'} kind
 */
function kindLabel(kind) {
  return kind === 'sleep'
    ? t('RLG.sleep.kindSleep')
    : t('RLG.sleep.kindWake')
}

/**
 * Eintrag eines unplausiblen Paars (> 24 h): zählt nicht in die Statistik.
 * @param {{id: string}} entry
 */
function isImplausible(entry) {
  return sleepStore.implausibleEntryIds.has(entry.id)
}

/**
 * „Aufwachen" ohne vorheriges „Schlafen gehen": zählt nicht als Session.
 * Kann nur aus Altbeständen stammen – die Buttons verhindern neue Fälle.
 * @param {{id: string, kind: string}} entry
 */
function isOrphanWake(entry) {
  return entry.kind === 'wake' && !sleepStore.pairedEntryIds.has(entry.id)
}

/**
 * Aufwachen-Eintrag, nach dem eine untypisch lange Wachphase (> 2 Tage)
 * liegt. Nur ein Hinweis – die Schlaf-Statistik bleibt unberührt.
 * @param {{id: string}} entry
 */
function isLongAwake(entry) {
  return longAwakeIds.value.has(entry.id)
}

/**
 * Ein Schlafen-Eintrag, den ein späterer Schlafen-Eintrag ersetzt hat
 * (nicht der zuletzt offene Eintrag).
 * @param {{id: string, kind: string}} entry
 */
function isReplacedSleep(entry) {
  return entry.kind === 'sleep'
    && !sleepStore.pairedEntryIds.has(entry.id)
    && entry.id !== sleepStore.lastEntry?.id
}

/**
 * Lokale Uhrzeit immer im 24-h-Format (HH:MM) – unabhängig von der
 * UI-Sprache, damit Zeiträume auch in EN nicht als AM/PM erscheinen.
 * @param {number} timestamp
 */
function formatTime(timestamp) {
  const date = new Date(timestamp)
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${hours}:${minutes}`
}

/**
 * Uhrzeit als Wert für ein <input type="time"> (HH:MM, immer 24 h).
 * @param {Date} date
 */
function formatTimeInput(date) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${hours}:${minutes}`
}

/**
 * Baut aus Datums- und Zeitfeld einen lokalen Zeitstempel (ms).
 * @param {string} dateKey "YYYY-MM-DD"
 * @param {string} time "HH:MM"
 * @returns {number} Zeitstempel oder NaN
 */
function parseLocalDateTime(dateKey, time) {
  const [year, month, day] = String(dateKey ?? '').split('-').map(Number)
  const [hours, minutes] = String(time ?? '').split(':').map(Number)

  if (
    [year, month, day, hours, minutes]
    .some(value => !Number.isFinite(value))
  ) {
    return NaN
  }

  return new Date(year, month - 1, day, hours, minutes, 0, 0).getTime()
}

// Feste Wochentags-Kürzel: unabhängig von Intl-/Browser-Eigenheiten und
// robust bei ungültigen Datumswerten (dann „—" statt kaputtem Text).
const WEEKDAY_LABELS = {
  de: ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
}

function isValidDate(date) {
  return date instanceof Date && !Number.isNaN(date.getTime())
}

function weekdayLabel(date) {
  const key = String(locale.value || '').toLowerCase().startsWith('de')
    ? 'de'
    : 'en'

  return WEEKDAY_LABELS[key][date.getDay()]
}

/**
 * Kurzes Datumslabel (z. B. "Mo., 18.11.").
 * @param {Date} date
 */
function formatDayLabel(date) {
  if (!isValidDate(date)) {
    return '—'
  }

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')

  return `${weekdayLabel(date)}, ${day}.${month}.`
}

/**
 * Noch kürzeres Datum für die Chart-Achse (z. B. "18.11.").
 * @param {Date} date
 */
function formatShortDate(date) {
  if (!isValidDate(date)) {
    return '—'
  }

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')

  return `${day}.${month}.`
}

/**
 * Tagesachse unter dem Chart (z. B. "Mo. 18.").
 * @param {Date} date
 */
function formatAxisDay(date) {
  if (!isValidDate(date)) {
    return '—'
  }

  return `${weekdayLabel(date)} ${String(date.getDate()).padStart(2, '0')}.`
}

/**
 * Rundet auf eine Nachkommastelle (kürzere SVG-Pfade).
 * @param {number} value
 */
function round(value) {
  return Math.round(value * 10) / 10
}

/**
 * Minuten seit Mitternacht eines Zeitpunkts.
 * @param {number} timestamp
 */
function minutesOfDay(timestamp) {
  const date = new Date(timestamp)
  return date.getHours() * 60 + date.getMinutes()
}

/**
 * Durchschnittliche Uhrzeit über mehrere Zeitpunkte. Zeiten vor 12 Uhr
 * werden als "nach Mitternacht" gerechnet (+24 h), damit 23:40 und 00:20
 * nicht zu 12:00 mitteln.
 *
 * @param {number[]} timestamps
 * @returns {string} "HH:MM"
 */
function averageTimeOfDay(timestamps) {
  if (!timestamps.length) {
    return '—'
  }

  const shifted = timestamps.map(timestamp => {
    const minutes = minutesOfDay(timestamp)
    return minutes < 12 * 60 ? minutes + 24 * 60 : minutes
  })

  const average = Math.round(
    shifted.reduce((sum, value) => sum + value, 0) / shifted.length
  ) % (24 * 60)

  const hours = String(Math.floor(average / 60)).padStart(2, '0')
  const minutes = String(average % 60).padStart(2, '0')

  return `${hours}:${minutes}`
}

/**
 * Balkenbreite relativ zur längsten Dauer im Zeitraum (min. 4 %,
 * damit kurze Nächte sichtbar bleiben).
 * @param {{duration: number}} row
 */
function barWidth(row) {
  return `${Math.max(4, Math.round((row.duration / maxDuration.value) * 100))}%`
}

// Drei Ansichten im Wechsel: Dauer → Zeitfenster → Qualität (mittig).
const DAY_BAR_MODES = ['duration', 'time', 'qualityCenter']

const dayBarMode = ref('duration')

function toggleDayBarMode() {
  const index = DAY_BAR_MODES.indexOf(dayBarMode.value)

  dayBarMode.value = DAY_BAR_MODES[(index + 1) % DAY_BAR_MODES.length]
}

const dayBarHint = computed(() => {
  if (dayBarMode.value === 'time') {
    return t('RLG.sleep.barsTime')
  }

  if (dayBarMode.value === 'qualityCenter') {
    return t('RLG.sleep.barsQualityCenter')
  }

  return t('RLG.sleep.barsDuration')
})

function clockMinutes(timestamp) {
  const date = new Date(timestamp)

  return (date.getHours() * 60) + date.getMinutes()
}

// Einschlafzeit relativ zum Aufwachtag: nach Mitternacht negative Minuten.
function rowStartMinutes(row) {
  const start = clockMinutes(row.start)
  const end = clockMinutes(row.end)

  return start >= end ? start - 1440 : start
}

// Achse: früheste Einschlafzeit → späteste Aufwachzeit.
const timeAxis = computed(() => {
  if (!dayRows.value.length) {
    return null
  }

  const starts = dayRows.value.map(rowStartMinutes)
  const ends = dayRows.value.map(row => clockMinutes(row.end))

  return {
    min: Math.min(...starts),
    max: Math.max(...ends)
  }
})

const earliestSleepLabel = computed(() => {
  const axis = timeAxis.value

  if (!axis) {
    return ''
  }

  const row = dayRows.value.find(item => rowStartMinutes(item) === axis.min)

  return row ? formatTime(row.start) : ''
})

const latestWakeLabel = computed(() => {
  const axis = timeAxis.value

  if (!axis) {
    return ''
  }

  const row = dayRows.value.find(item => clockMinutes(item.end) === axis.max)

  return row ? formatTime(row.end) : ''
})

// Balken je Ansicht: Zeitfenster liegt als Segment zwischen Start und Ende,
// Dauer/Qualität füllen von links.
function dayBarStyle(row) {
  if (dayBarMode.value === 'time') {
    const axis = timeAxis.value

    if (!axis || axis.max <= axis.min) {
      return {left: '0%', width: '0%'}
    }

    const span = axis.max - axis.min
    const start = rowStartMinutes(row)
    const end = clockMinutes(row.end)
    const left = ((start - axis.min) / span) * 100
    const width = ((end - axis.min) / span) * 100 - left

    return {
      left: `${Math.max(0, Math.min(100, left))}%`,
      width: `${Math.max(0, Math.min(100, width))}%`
    }
  }

  if (dayBarMode.value === 'qualityCenter') {
    const quality = Math.max(0, Math.min(100, Number(row.quality) || 0))

    return {
      left: `${(100 - quality) / 2}%`,
      width: `${quality}%`
    }
  }

  return {left: '0%', width: barWidth(row)}
}

// endregion
</script>

<style lang="scss">
// region STATUS

.sleep-status {
  flex-wrap: wrap;
  row-gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: color-mix(in srgb, var(--q-primary) 7%, transparent);
}

.sleep-status__icon {
  color: var(--q-primary);
  margin-right: 10px;
}

.sleep-status__text {
  min-width: 120px;
}

.sleep-status__state {
  font-weight: 500;
  line-height: 1.2;
}

.sleep-status__meta {
  font-size: 0.75rem;
  line-height: 1.3;
  opacity: 0.7;
}

.sleep-actions {
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  margin-left: auto;
}

.sleep-main-actions {
  align-items: center;
  gap: 4px;
}

// Unter 600 px: Aufwachen oben, Schlafen darunter; der "+"-Button sitzt
// links daneben auf gleicher oberer Kante wie der erste Haupt-Button.
.sleep-actions--narrow {
  width: 100%;
  align-items: flex-start;
}

.sleep-actions--narrow .sleep-main-actions {
  flex: 1 1 auto;
  min-width: 0;

  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
}

.sleep-actions--narrow .sleep-main-actions .q-btn {
  width: 100%;
}

.sleep-quick-menu {
  min-width: 250px;
}

.sleep-quick-card {
  min-height: 44px;
  padding: 0 0 0 6px;
}

.sleep-quick-card__side {
  align-items: center;
  padding: 0 0 0 4px !important;
}

.sleep-quick-card__shift {
  align-items: center;
  gap: 4px;
}

.sleep-quick-card__shift-btn {
  flex: none;
}

// Der gesamte linke Bereich (Zeit + Datum + Label) ist der Buchen-Button.
.sleep-quick-card__main {
  width: 100%;
  min-height: 0;
  padding: 2px 6px;
}

.sleep-quick-card__content {
  width: 100%;
  text-align: left;
}

// Erste Zeile: Uhrzeit + kleines graues Datum, zweite Zeile Preset-Label.
.sleep-quick-card__line {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.sleep-quick-card__time {
  color: var(--q-primary);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.sleep-quick-card__day {
  font-size: 10px;
  line-height: 1.2;
  white-space: nowrap;
  color: rgba(0, 0, 0, 0.55);

  .body--dark & {
    color: rgba(255, 255, 255, 0.6);
  }
}

.sleep-quick-card__label {
  margin-top: 1px;
  font-size: 11px;
  line-height: 1.2;
  opacity: 0.7;
}

// Eintrag nachtragen: Quadrat in Button-Höhe, soft hervorgehoben (Tint).
.sleep-add-btn {
  --sleep-add-bg: color-mix(in srgb, var(--q-primary) 16%, transparent);
  flex: none;
  transition: background-color 0.15s ease;
}

.sleep-add-btn:hover,
.sleep-add-btn:focus-visible {
  --sleep-add-bg: color-mix(in srgb, var(--q-primary) 26%, transparent);
}

body.body--light .sleep-add-btn {
  --sleep-add-bg: color-mix(in srgb, var(--q-primary) 10%, transparent);
}

body.body--light .sleep-add-btn:hover,
body.body--light .sleep-add-btn:focus-visible {
  --sleep-add-bg: color-mix(in srgb, var(--q-primary) 18%, transparent);
}

.sleep-range {
  min-width: 72px;
  max-width: 96px;
  padding: 0 4px 0 8px;
  border-radius: 6px;

  // Leicht grauer Hintergrund, etwas heller als die Karte bzw. der Dialog.
  background: rgba(255, 255, 255, 0.06);
}

/* Einstellungen-Button: Größe kommt dynamisch aus `goalButtonStyle` (Select-Höhe). */
.sleep-goal-btn {
  flex: none;
}

/* Einstellungen-Panel im Header: Ziel-Zeilen, Rundung, Präsenz-Toggle. */
.sleep-goal-menu {
  min-width: 300px;
}

.sleep-goal-list {
  padding: 4px 0;
}

.sleep-goal-row {
  padding: 4px 12px;
}

.sleep-goal-row__icon {
  min-width: 0;
  padding-right: 6px;
  opacity: 0.7;
}

.sleep-goal-menu .q-separator {
  margin: 4px 0;
}

.sleep-presence-row {
  padding-top: 8px;
  padding-bottom: 8px;
}

.sleep-round-row {
  padding-top: 8px;
  padding-bottom: 8px;
}

.sleep-round-label {
  font-size: 0.75rem;
  font-weight: 500;
}

.sleep-round-tabs {
  width: 100%;
  margin-top: 4px;
}

.sleep-presence-toggle {
  font-size: 0.8rem;
}

.sleep-presence-toggle .q-toggle__label {
  white-space: normal;
  line-height: 1.25;
}

.sleep-presence-hint {
  margin-top: 2px;
  font-size: 0.65rem;
  line-height: 1.25;
  opacity: 0.6;
}

.sleep-goal-input {
  width: 96px;
}

.sleep-goal-input :deep(.q-field__control) {
  min-height: 28px;
  height: 28px;
}

body.body--light .sleep-range {
  background: rgba(0, 0, 0, 0.04);
}

// endregion

// region LAST ENTRY

.sleep-last {
  margin-top: 6px;
  font-size: 0.72rem;
  opacity: 0.65;
}

.sleep-separator {
  margin: 12px 0 10px;
}

// endregion

// region SUMMARY

.sleep-tile {
  min-width: 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--q-primary) 5%, transparent);
}

.sleep-tile__label {
  font-size: 0.7rem;
  line-height: 1.2;
  opacity: 0.6;
}

.sleep-tile__value {
  font-size: 1.1rem;
  font-weight: 600;
  line-height: 1.3;
}

.sleep-tile__value--small {
  font-size: 0.95rem;
}

.sleep-tile__caption {
  margin-top: 1px;
  font-size: 0.65rem;
  line-height: 1.2;
  opacity: 0.55;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sleep-coverage {
  margin-top: 4px;
  font-size: 0.7rem;
  opacity: 0.6;
}

/* Statistik-Expansion: feste dünne Liste, optionale Legacy-Chips oben. */
.sleep-stats {
  margin-top: 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--q-primary) 4%, transparent);
}

.sleep-stats :deep(.sleep-stats__header) {
  min-height: 34px;
  padding: 0 10px;
  font-size: 0.74rem;
  font-weight: 500;
}

.sleep-stats__body {
  padding: 2px 10px 6px;
}

.sleep-stats__chips {
  padding-top: 4px;
  padding-bottom: 6px;
}

.sleep-day-data .sleep-stats__body {
  display: flex;
  flex-direction: column;
}

.sleep-day-data__separator {
  order: -1;
  margin: 0 0 8px;
}

.sleep-day-data__location {
  order: -2;
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 0;
  margin-bottom: 0;
  padding-top: 0;
  padding-bottom: 4px;
  border-top: 0;
}

.sleep-day-data {
  --sky-sun: #f2b84b;
  --sky-moon: #a9a3ff;
}

body.body--light .sleep-day-data {
  --sky-sun: #b45309;
  --sky-moon: #5b58d6;
}

.sleep-day-data__time-only {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 2px 3px;
  font-size: 0.7rem;
}

.sleep-day-data__time-icon {
  color: var(--q-primary);
  opacity: 0.8;
}

.sleep-day-data__time-label {
  opacity: 0.65;
}

.sleep-day-data__time-value {
  margin-left: auto;
  font-size: 0.82rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.sleep-day-data__sky {
  --sky-label-w: 46px;
}

.sleep-day-data__sky-now-row {
  position: relative;
  height: 14px;
  margin-left: calc(var(--sky-label-w) + 6px);
}

.sleep-day-data__sky-now-bubble {
  position: absolute;
  top: 0;
  height: 14px;
  transform: translateX(-50%);
  padding: 0 5px;
  border-radius: 4px;
  background: var(--q-secondary);
  color: var(--q-primary);
  font-size: 0.58rem;
  font-weight: 600;
  line-height: 14px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.sleep-day-data__sky-body {
  display: grid;
  grid-template-columns: var(--sky-label-w) minmax(0, 1fr);
  column-gap: 6px;
  align-items: stretch;
}

.sleep-day-data__sky-lane-labels {
  display: flex;
  flex-direction: column;
}

.sleep-day-data__sky-lane-labels > span {
  height: 12px;
}

.sleep-day-data__sky-lane-label {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 14px;
  font-size: 0.56rem;
  line-height: 1;
  white-space: nowrap;
  opacity: 0.8;
  border-radius: 3px;
  cursor: pointer;
}

.sleep-day-data__sky-lane-label:hover,
.sleep-day-data__sky-lane-label:focus-visible {
  background: color-mix(in srgb, currentColor 10%, transparent);
  opacity: 1;
  outline: none;
}

.sleep-day-data__sky-lane-label .q-icon {
  display: block;
  flex: none;
}

.sleep-day-data__sky-lane-label--sun {
  color: var(--sky-sun);
}

.sleep-day-data__sky-lane-label--moon {
  color: var(--sky-moon);
}

.sleep-day-data__sky-tracks {
  position: relative;
  display: flex;
  flex-direction: column;
}

.sleep-day-data__sky-lane {
  position: relative;
  height: 14px;
  border-radius: 999px;
  background-color: color-mix(in srgb, currentColor 6%, transparent);
  background-image: linear-gradient(
    to right,
    color-mix(in srgb, currentColor 8%, transparent) 1px,
    transparent 1px
  );
  background-size: 25% 100%;
}

/* Vergangene Zeit dezent abdunkeln, Zukunft bleibt heller. */
.sleep-day-data__sky-lane::after {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 2;
  width: var(--sky-now-percent, 0%);
  border-radius: 999px 0 0 999px;
  background: rgba(0, 0, 0, 0.16);
  pointer-events: none;
}

body.body--light .sleep-day-data__sky-lane::after {
  background: rgba(0, 0, 0, 0.05);
}

.sleep-day-data__sky-lane-times {
  position: relative;
  height: 12px;
}

.sleep-day-data__sky-lane-time {
  position: absolute;
  top: 1px;
  display: inline-flex;
  align-items: center;
  gap: 1px;
  height: 10px;
  padding: 0 2px;
  border-radius: 3px;
  transform: translateX(-50%);
  font-size: 0.5rem;
  line-height: 1;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  opacity: 0.92;
  cursor: pointer;
}

.sleep-day-data__sky-lane-time:hover,
.sleep-day-data__sky-lane-time:focus-visible {
  background: color-mix(in srgb, currentColor 14%, transparent);
  opacity: 1;
  outline: none;
}

.sleep-day-data__sky-lane-time .q-icon {
  display: block;
  flex: none;
}

.sleep-day-data__sky-lane-time--sun {
  color: var(--sky-sun);
}

.sleep-day-data__sky-lane-time--moon {
  color: var(--sky-moon);
}

.sleep-day-data__sky-band {
  position: absolute;
  top: 1px;
  bottom: 1px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-width: 2px;
  border-radius: 999px;
  pointer-events: none;
}

.sleep-day-data__sky-band--sun {
  background: color-mix(in srgb, var(--sky-sun) 70%, transparent);
  box-shadow: 0 0 8px color-mix(in srgb, var(--sky-sun) 30%, transparent);
}

.sleep-day-data__sky-band--moon {
  background: color-mix(in srgb, var(--sky-moon) 55%, transparent);
  box-shadow: 0 0 8px color-mix(in srgb, var(--sky-moon) 25%, transparent);
}

.sleep-day-data__sky-band--full {
  background: color-mix(in srgb, var(--sky-moon) 32%, transparent);
}

.sleep-day-data__sky-band-arrow {
  flex: none;
  display: block;
  margin: 0 -1px;
  color: var(--sky-moon);
  opacity: 0.9;
}

.sleep-day-data__sky-lane-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.55rem;
  opacity: 0.55;
  pointer-events: none;
}

.sleep-day-data__sky-now-line {
  position: absolute;
  top: 0;
  bottom: 12px;
  z-index: 4;
  width: 1px;
  transform: translateX(-50%);
  background: var(--q-primary);
  opacity: 0.8;
  pointer-events: none;
}

.sleep-day-data__sky-axis {
  position: relative;
  height: 14px;
  margin-top: 2px;
  margin-left: calc(var(--sky-label-w) + 6px);
  font-size: 0.54rem;
  line-height: 1;
  opacity: 0.5;
}

.sleep-day-data__sky-axis span {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  white-space: nowrap;
}

.sleep-day-data__sky-axis span:first-child {
  transform: none;
}

.sleep-day-data__sky-axis span:last-child {
  transform: translateX(-100%);
}

.sleep-sky-detail,
.sleep-lane-detail {
  --sky-sun: #f2b84b;
  --sky-moon: #a9a3ff;
}

body.body--light .sleep-sky-detail,
body.body--light .sleep-lane-detail {
  --sky-sun: #b45309;
  --sky-moon: #5b58d6;
}

.sleep-sky-detail {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  font-size: 0.68rem;
  line-height: 1.25;
}

.sleep-sky-detail--sun .sleep-sky-detail__icon {
  color: var(--sky-sun);
}

.sleep-sky-detail--moon .sleep-sky-detail__icon {
  color: var(--sky-moon);
}

.sleep-sky-detail__icon {
  display: block;
  flex: none;
}

.sleep-sky-detail__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.sleep-sky-detail__label {
  font-weight: 500;
}

.sleep-sky-detail__time {
  opacity: 0.7;
  font-variant-numeric: tabular-nums;
}

.sleep-lane-detail {
  display: flex;
  flex-direction: column;
  gap: 5px;
  width: 224px;
  max-width: calc(100vw - 32px);
  padding: 8px;
}

.sleep-lane-detail__title {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.68rem;
  font-weight: 600;
}

.sleep-lane-detail__title .q-icon {
  display: block;
  flex: none;
}

.sleep-lane-detail--sun .sleep-lane-detail__title,
.sleep-lane-detail--sun .sleep-lane-detail__label .q-icon,
.sleep-lane-detail--sun .sleep-lane-detail__value {
  color: var(--sky-sun);
}

.sleep-lane-detail--moon .sleep-lane-detail__title,
.sleep-lane-detail--moon .sleep-lane-detail__label .q-icon,
.sleep-lane-detail--moon .sleep-lane-detail__value {
  color: var(--sky-moon);
}

.sleep-lane-detail__rows {
  display: flex;
  flex-direction: column;
}

.sleep-lane-detail__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 0;
  border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.sleep-lane-detail__row:first-child {
  border-top: 0;
}

.sleep-lane-detail__label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  font-size: 0.64rem;
  line-height: 1.2;
  opacity: 0.75;
}

.sleep-lane-detail__label .q-icon {
  display: block;
  flex: none;
}

.sleep-lane-detail__value-wrap {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  text-align: right;
}

.sleep-lane-detail__value {
  font-size: 0.72rem;
  font-weight: 500;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.sleep-lane-detail__caption {
  font-size: 0.58rem;
  line-height: 1.2;
  opacity: 0.55;
}

.sleep-day-data__location-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 30px;
}

.sleep-day-data__add-location {
  flex: 0 1 auto;
}

.sleep-day-data__location-current {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 28px;
  min-width: 0;
  font-size: 0.68rem;
  line-height: 1.3;
  opacity: 0.75;
}

.sleep-day-data__location-current span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sleep-day-data__location-settings {
  flex: none;
}

.sleep-day-data__hint {
  font-size: 0.62rem;
  line-height: 1.25;
  opacity: 0.6;
}

.sleep-location-menu {
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 272px;
  max-width: calc(100vw - 32px);
  padding: 8px;
}

.sleep-location-menu__title {
  font-size: 0.72rem;
  font-weight: 600;
}

.sleep-location-menu__search {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sleep-location-menu__search-row {
  display: flex;
  align-items: center;
  gap: 4px;
}

.sleep-location-menu__search-input {
  flex: 1 1 auto;
  min-width: 0;
}

.sleep-location-menu__hint {
  font-size: 0.6rem;
  line-height: 1.25;
  opacity: 0.55;
}

.sleep-location-menu__error {
  font-size: 0.62rem;
  line-height: 1.25;
  color: var(--q-negative);
}

.sleep-location-menu__results {
  max-height: 138px;
  overflow-y: auto;
  border-radius: 6px;
  background: color-mix(in srgb, var(--q-primary) 4%, transparent);
}

.sleep-location-menu__result {
  min-height: 32px;
  padding: 3px 6px;
}

.sleep-location-menu__result :deep(.q-item__label) {
  font-size: 0.72rem;
  line-height: 1.2;
}

.sleep-location-menu__result :deep(.q-item__label--caption) {
  font-size: 0.6rem;
  opacity: 0.6;
}

.sleep-location-menu__manual-expansion {
  padding-top: 4px;
  border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.sleep-location-menu__manual-expansion .q-expansion-item__container > .q-item {
  min-height: 30px;
  padding: 0 2px;
}

.sleep-location-menu__manual-expansion .q-item__label {
  font-size: 0.68rem;
  font-weight: 600;
}

.sleep-location-menu__manual-expansion .q-expansion-item__icon-section {
  min-width: 22px;
  padding: 0;
}

.sleep-location-menu__manual-expansion .q-expansion-item__icon-section .q-icon {
  font-size: 16px;
}

.sleep-location-menu__manual-expansion .q-expansion-item__content {
  padding-top: 4px;
}

.sleep-location-menu__manual {
  display: flex;
  align-items: center;
  gap: 4px;
}

.sleep-location-menu__coord {
  flex: 1 1 0;
  min-width: 0;
}

.sleep-stats__list {
  display: flex;
  flex-direction: column;
}

.sleep-stats__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 2px;
  border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
  cursor: help;
}

.sleep-stats__row:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--q-primary) 55%, transparent);
  outline-offset: -2px;
}

.sleep-stats__row:first-child {
  border-top: 0;
}

.sleep-stats__label {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.sleep-stats__name {
  font-size: 0.72rem;
  line-height: 1.2;
  opacity: 0.72;
}

.sleep-stats__value-wrap {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  min-width: 0;
  max-width: 62%;
  text-align: right;
}

.sleep-stats__caption {
  font-size: 0.62rem;
  line-height: 1.2;
  text-align: right;
  opacity: 0.5;
}

.sleep-stats__value {
  font-size: 0.82rem;
  font-weight: 500;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  text-align: right;
  overflow-wrap: anywhere;
}

.sleep-implausible {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
  font-size: 0.7rem;
  color: #f59e0b;
}

body.body--light .sleep-implausible {
  color: #b45309;
}

// endregion

// region TIMELINE

.sleep-timeline {
  padding: 8px 10px 6px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--q-primary) 4%, transparent);
}

.sleep-timeline__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.7rem;
}

.sleep-wake-chart .sleep-timeline__head {
  align-items: center;
}

.sleep-wake-chart__head-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.sleep-wake-chart__info {
  flex: 0 0 auto;
}

/* Befehls-Tooltip der Schlafphasen: pro Zeile ein Icon + Label. */
.sleep-phase-help {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.sleep-phase-help__row {
  display: flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.sleep-phase-help__row .q-icon {
  flex: none;
  opacity: 0.7;
}

.sleep-timeline__title {
  font-weight: 500;
  opacity: 0.75;
}

.sleep-timeline__range {
  opacity: 0.55;
  white-space: nowrap;
}

.sleep-timeline__body {
  display: flex;
  align-items: stretch;
  gap: 8px;
  margin-top: 4px;
}

.sleep-timeline__axis {
  flex: none;
  width: 44px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-size: 0.62rem;
  line-height: 1.2;
  opacity: 0.55;
  text-align: right;
}

.sleep-timeline__plot {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
}

/* Kein verstecktes Scrollen: Chart zeigt genau die gewählte Range. */
.sleep-timeline__scroll {
  overflow: hidden;
}

.sleep-timeline__track {
  position: relative;
}

.sleep-timeline__svg {
  width: 100%;
  min-width: 0;
  height: 112px;
  display: block;
}

/* Tagesachse im Scroll-Track (scrollt mit dem Chart) */
.sleep-timeline__days {
  position: relative;
  height: 15px;
}

.sleep-timeline__day-label {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  font-size: 0.6rem;
  line-height: 1.2;
  white-space: nowrap;
  opacity: 0.5;
}

.sleep-timeline__gap-bg {
  fill: currentColor;
  opacity: 0.07;
}

.sleep-timeline__day-tick {
  stroke: currentColor;
  stroke-width: 1;
  opacity: 0.12;
  vector-effect: non-scaling-stroke;
}

.sleep-timeline__guide {
  stroke: currentColor;
  stroke-width: 1;
  opacity: 0.14;
  vector-effect: non-scaling-stroke;
}

/* Ziel-Zeitmarken: dünn, gepunktet mit weitem Abstand, sehr transparent. */
.sleep-timeline__goal {
  stroke: #fff6c2;
  stroke-width: 1;
  stroke-linecap: round;
  stroke-dasharray: 1 10;
  opacity: 0.28;
  pointer-events: none;
  vector-effect: non-scaling-stroke;
}

.sleep-timeline__path {
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sleep-timeline__path--dashed {
  stroke-width: 2;
  stroke-dasharray: 5 4;
  stroke-linecap: butt;
}

.sleep-timeline__path--muted-dashed {
  stroke: currentColor;
  stroke-opacity: 0.3;
  stroke-dasharray: 5 4;
  stroke-linecap: butt;
}

.sleep-timeline__cursor {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: currentColor;
  opacity: 0.25;
  pointer-events: none;
}

// Zeit unter der Maus direkt am Cursor
.sleep-timeline__time {
  position: absolute;
  top: 2px;
  transform: translateX(-50%);
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--q-dark);
  color: #fff;
  font-size: 0.62rem;
  line-height: 1.3;
  white-space: nowrap;
  pointer-events: none;
  z-index: 3;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
}

body.body--light .sleep-timeline__time {
  background: #fff;
  color: #222;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
}

.sleep-timeline__tooltip {
  position: absolute;
  bottom: calc(100% + 6px);
  transform: translateX(-50%);
  min-width: 110px;
  max-width: 60vw;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--q-dark);
  color: #fff;
  font-size: 0.68rem;
  line-height: 1.25;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 2;
}

body.body--light .sleep-timeline__tooltip {
  background: #fff;
  color: #222;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.sleep-timeline__tooltip--gap {
  opacity: 0.92;
}

.sleep-timeline__tooltip-label {
  font-weight: 600;
}

.sleep-timeline__tooltip-line {
  opacity: 0.75;
  white-space: nowrap;
}

.sleep-timeline__tooltip-duration {
  opacity: 0.9;
  font-weight: 600;
}

// endregion

// region DAY LIST

.sleep-days {
  display: grid;
  grid-template-columns: 96px minmax(0, 1fr) 86px;
  grid-auto-rows: 32px;
  gap: 4px 10px;
  align-items: stretch;
}

.sleep-day__label {
  grid-column: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.sleep-day__date-row {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.sleep-day__date {
  font-size: 0.75rem;
  line-height: 1.2;
}

.sleep-day__quality-inline {
  margin-left: auto;

  font-size: 0.6rem;
  line-height: 1.2;
  white-space: nowrap;

  /* Farbe wie der Quality-Bar-Verlauf (Text-Clipping). */
  color: transparent;
  background: linear-gradient(90deg, #9fc6f0, #c3b1f2 70%, #eef2ff);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.sleep-day__quality-inline--old {
  background: linear-gradient(90deg, #7794b8, #8f81b4 70%, #b0b5cf);
  -webkit-background-clip: text;
  background-clip: text;
}

/* Ein Klickbereich über der gesamten linken Spalte (wie die Balken). */
.sleep-day__label-hit {
  grid-column: 1;
  z-index: 2;

  border-radius: 4px;
  cursor: pointer;
}

.sleep-day__label-hit:hover {
  background: color-mix(in srgb, currentColor 5%, transparent);
}

.sleep-day__times {
  font-size: 0.65rem;
  line-height: 1.2;
  opacity: 0.6;
  white-space: nowrap;
}

/* Qualitätsbalken je Tag: dünner Strich direkt unter dem Datum. */
.sleep-day__quality {
  display: block;

  margin: 0;
  padding: 0;
}

.sleep-day__quality-track {
  position: relative;

  display: block;

  width: 100%;
  height: 3px;
  overflow: hidden;

  border-radius: 999px;
  background: color-mix(in srgb, #a9b8e8 22%, transparent);
}

.sleep-day__quality-fill {
  position: absolute;
  inset: 0 auto 0 0;

  border-radius: inherit;
  background: linear-gradient(90deg, #9fc6f0, #c3b1f2 70%, #eef2ff);
  box-shadow: 0 0 6px color-mix(in srgb, #b7c6ff 60%, transparent);
}

/* Tageszeiten-Zeile: die ganze Spalte ist die Klickfläche. */

/* Verlauf: Qualität direkt am Aufwach-Eintrag. */
.sleep-history__quality {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.sleep-history__quality-track {
  position: relative;

  width: 52px;
  height: 4px;
  overflow: hidden;

  border-radius: 999px;
  background: color-mix(in srgb, #a9b8e8 22%, transparent);
}

.sleep-history__quality-fill {
  position: absolute;
  inset: 0 auto 0 0;

  border-radius: inherit;
  background: linear-gradient(90deg, #9fc6f0, #c3b1f2 70%, #eef2ff);
  box-shadow: 0 0 6px color-mix(in srgb, #b7c6ff 60%, transparent);
}

.sleep-history__quality-text {
  font-size: 0.6rem;
  line-height: 1;
  opacity: 0.7;
  white-space: nowrap;
}

/* Dialog: „Ausgeschlafen“-Leiste. */
.sleep-quality {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.sleep-quality__label {
  font-size: 0.8rem;
}

.sleep-quality__value {
  min-width: 38px;

  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  text-align: right;
  opacity: 0.8;
}

.sleep-quality__bar {
  position: relative;
  overflow: hidden;

  height: 20px;

  border-radius: 999px;
  background: color-mix(in srgb, #a9b8e8 16%, transparent);
}

.sleep-quality__slider {
  position: absolute;
  inset: 0;
  z-index: 2;
}

.sleep-quality__slider .q-slider__track-container {
  padding: 0;
}

/* Quasar legt sonst einen grauen Schleier (innerer Track/Schatten) über
 * die obere Hälfte der eigenen Leiste. */
.sleep-quality__slider .q-slider__track {
  background: transparent !important;
  border-radius: inherit;
}

.sleep-quality__slider .q-slider__inner {
  background: transparent !important;
  border-radius: inherit;
}

.sleep-quality__slider .q-slider__selection {
  background: transparent !important;
  box-shadow: none;
}

/* Fester Verlauf über die volle Bar, per clip-path auf den Wert gekürzt:
   bei 10 % ist nur das linke Zehntel des Verlaufs sichtbar. */
.sleep-quality__fill {
  position: absolute;
  inset: 0;
  z-index: 1;

  border-radius: inherit;
  background: linear-gradient(90deg, #9fc6f0, #c3b1f2 65%, #eef2ff);
  box-shadow: 0 0 10px color-mix(in srgb, #b7c6ff 55%, transparent);
}

/* Schimmer nur über dem gefüllten Teil: Clip folgt der Prozentbreite. */
.sleep-quality__filled {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 3;

  overflow: hidden;
  pointer-events: none;
}

.sleep-quality__shine {
  position: absolute;
  top: 2px;
  right: 0;
  left: 0;

  height: 2px;

  pointer-events: none;
  opacity: 0.7;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.85),
    rgba(255, 255, 255, 0.35) 45%,
    rgba(255, 255, 255, 0)
  );
}

.sleep-quality__text {
  position: absolute;
  inset: 0;
  z-index: 4;

  display: flex;
  align-items: center;
  justify-content: center;

  font-size: 0.65rem;
  font-weight: 600;
  color: #f4f6ff;
  text-shadow: 0 0 4px rgba(0, 0, 0, 0.35);
  pointer-events: none;
}

// Der Wrapper umfasst NUR die Balken-Spalte (nicht Datum/Dauer) und
// bekommt seine Höhe aus dem Grid-Span.
.sleep-days__bars {
  grid-column: 2;
  align-self: stretch;
}

.sleep-days .sleep-days__bars {
  padding: 0;
}

.sleep-days__bars-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

/* Skala unter den Dauer-Balken: 0 h bis längste Nacht im Zeitraum. */
.sleep-days__bars-scale {
  display: flex;
  justify-content: space-between;

  margin-top: 4px;
  padding: 0 2px;

  font-size: 0.6rem;
  line-height: 1;
  opacity: 0.55;
}

.sleep-day__bar-slot {
  height: 32px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.sleep-day__bar {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;

  width: 100%;
  height: 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  overflow: hidden;
}

.sleep-days__bars {
  cursor: pointer;
}

.sleep-day__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;

  height: 100%;
  border-radius: 999px;
  background: color-mix(in srgb, var(--q-primary) 70%, transparent);

  transition: width 0.25s ease, left 0.25s ease;
}

/* Ansicht „Zeitraum": Segment zwischen Einschlafen und Aufwachen;
   letzte 3 Tage Primary wie in der Dauer-Ansicht, ältere Secondary. */
.sleep-days__bars--time .sleep-day__bar {
  background: color-mix(in srgb, var(--q-secondary) 12%, transparent);
}

.sleep-days__bars--time .sleep-day__fill {
  background: color-mix(in srgb, var(--q-primary) 70%, transparent);
}

/* Ansicht „Qualität": gleiche Längen-Logik wie Dauer, Optik der Quality-Bar. */
.sleep-days__bars--quality .sleep-day__bar {
  background: color-mix(in srgb, #a9b8e8 22%, transparent);
}

.sleep-days__bars--quality .sleep-day__fill {
  background: linear-gradient(90deg, #9fc6f0, #c3b1f2 70%, #eef2ff);
  box-shadow: 0 0 6px color-mix(in srgb, #b7c6ff 60%, transparent);
}

/* Älter als die letzten 3 Tage: gedämpfte Secondary-Füllung;
   die letzten 3 Tage bleiben hell (Primary/Secondary/Quality-Gradient). */
.sleep-day__fill--old,
.sleep-days__bars--time .sleep-day__fill--old {
  background: color-mix(in srgb, var(--q-secondary) 40%, transparent);
}

.sleep-days__bars--quality .sleep-day__fill--old {
  background: linear-gradient(90deg, #7794b8, #8f81b4 70%, #b0b5cf);
  box-shadow: 0 0 4px rgba(110, 120, 170, 0.3);
}

/* Chevron über der Tagesliste: 3 ↔ 7 Tage. */
.sleep-days__more {
  display: flex;
  justify-content: flex-end;

  margin-top: 6px;
}

/* Tagesliste: max. 7 Zeilen sichtbar, restliche Tage scrollbar. */
.sleep-days-scroll {
  overflow-y: auto;
  scrollbar-width: thin;
}

.sleep-day__bar-value {
  flex: 0 0 auto;

  min-width: 34px;

  font-size: 0.6rem;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  text-align: right;

  color: transparent;
  background: linear-gradient(90deg, #9fc6f0, #c3b1f2 70%, #eef2ff);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.sleep-day__duration {
  grid-column: 3;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  font-size: 0.75rem;
  font-weight: 600;
  white-space: nowrap;
}

.sleep-day__count {
  font-weight: 400;
  opacity: 0.6;
}

.sleep-empty {
  padding: 14px 4px;
  font-size: 0.8rem;
  opacity: 0.6;
  text-align: center;
}

// endregion

// region HISTORY

.sleep-history {
  margin-top: 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

body.body--light .sleep-history {
  border-top-color: rgba(0, 0, 0, 0.08);
}

.sleep-history__list {
  max-height: 220px;
  overflow-y: auto;
  padding: 2px 6px 4px 4px;
}

.sleep-history__actions {
  flex-wrap: wrap;
  row-gap: 4px;
  padding: 2px 4px 2px;
}

.sleep-history__row {
  display: grid;
  grid-template-columns: 18px minmax(0, 1fr) 20px 28px 28px;
  align-items: center;
  gap: 8px;
  padding: 4px 2px;
}

.sleep-history__row + .sleep-history__row {
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

body.body--light .sleep-history__row + .sleep-history__row {
  border-top-color: rgba(0, 0, 0, 0.06);
}

.sleep-history__icon {
  color: var(--q-primary);
  opacity: 0.85;
}

.sleep-history__text {
  min-width: 0;
}

.sleep-history__kind {
  font-size: 0.78rem;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sleep-history__when {
  font-size: 0.65rem;
  line-height: 1.2;
  opacity: 0.6;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// Feste Marken-Spalte: hält Bearbeiten/Löschen in jeder Zeile bündig,
// auch wenn nur manche Zeilen ein Warn-/Info-Icon tragen.
.sleep-history__mark {
  display: flex;
  align-items: center;
  justify-content: center;
}

.sleep-history__btn {
  justify-self: center;
}

// Feste Button-Größe: verhindert, dass Quasar-Rundbuttons die Grid-Spalte
// sprengen (sonst wirken Icon und Klickfläche verschoben).
.sleep-history__row .sleep-history__btn {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;
}

.sleep-history__warning {
  color: #f59e0b;
}

body.body--light .sleep-history__warning {
  color: #b45309;
}

.sleep-history__info {
  color: var(--q-primary);
  opacity: 0.7;
}

// endregion

// region WAKE
.sleep-tabs {
  flex: none;
}

.sleep-wake-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 22px 16px;
  text-align: center;
  border-radius: 10px;
  background: color-mix(in srgb, var(--q-primary) 5%, transparent);
}

.sleep-wake-empty__icon {
  color: var(--q-primary);
  opacity: 0.75;
}

.sleep-wake-empty__title {
  font-size: 0.85rem;
  font-weight: 500;
}

.sleep-wake-empty__hint {
  max-width: 420px;
  font-size: 0.72rem;
  line-height: 1.35;
  opacity: 0.65;
}

.sleep-wake-summary {
  margin-top: 0;
}

// Farben/Ebenen des Hybrid-Charts: Präsenz bleibt Primary (Teal),
// Schlafphasen nutzen ein eigenes Nacht-Indigo (bestätigt gefüllt, Vorschlag
// gestrichelt). Dark/ Light kontrastieren jeweils eigenständig.
.sleep-wake-chart {
  --sleep-phase-confirmed: #8f86ff;
  --sleep-phase-confirmed-fg: #11131f;
  --sleep-phase-proposal: #b7b1ff;
  --sleep-phase-box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
}

body.body--light .sleep-wake-chart {
  --sleep-phase-confirmed: #5b58d6;
  --sleep-phase-confirmed-fg: #ffffff;
  --sleep-phase-proposal: #4f4bc4;
  --sleep-phase-box-shadow: 0 3px 8px rgba(35, 32, 100, 0.18);
}

.sleep-wake-chart__legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 10px;
  margin-top: 4px;
  font-size: 0.6rem;
  line-height: 1.2;
  opacity: 0.85;
}

.sleep-wake-chart__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.sleep-wake-chart__swatch {
  flex: none;
  width: 14px;
  height: 7px;
  border-radius: 999px;
}

.sleep-wake-chart__swatch--awake {
  background: color-mix(in srgb, var(--q-primary) 70%, transparent);
}

.sleep-wake-chart__swatch--confirmed {
  background: var(--sleep-phase-confirmed);
}

.sleep-wake-chart__swatch--proposal {
  border: 1px dashed var(--sleep-phase-proposal);
  background: color-mix(in srgb, var(--sleep-phase-proposal) 16%, transparent);
}

.sleep-wake-chart__body {
  --sleep-wake-label-w: 56px;
  position: relative;
  margin-top: 4px;
}

.sleep-wake-chart__scroll {
  overflow-y: auto;
  scrollbar-width: thin;
}

.sleep-wake-chart__row {
  display: grid;
  grid-template-columns: var(--sleep-wake-label-w) minmax(0, 1fr);
  column-gap: 6px;
  align-items: center;
  border-radius: 5px;
  transition: background-color 0.12s ease;
}

.sleep-wake-chart__row--active {
  background: color-mix(in srgb, var(--q-primary) 7%, transparent);
}

.sleep-wake-chart__day {
  font-size: 0.58rem;
  line-height: 1;
  white-space: nowrap;
  opacity: 0.55;
  transition: color 0.12s ease, opacity 0.12s ease;
}

.sleep-wake-chart__row--active .sleep-wake-chart__day {
  color: var(--q-primary);
  opacity: 1;
}

.sleep-wake-chart__track {
  position: relative;
  height: calc(100% - 8px);
  max-height: 18px;
  min-height: 10px;
  overflow: hidden;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--q-primary) 10%, transparent);
  background-image: linear-gradient(
    to right,
    color-mix(in srgb, currentColor 10%, transparent) 1px,
    transparent 1px
  );
  background-size: 25% 100%;
  touch-action: manipulation;
}

.sleep-wake-chart__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 1;
  border-radius: 999px;
  background: color-mix(in srgb, var(--q-primary) 70%, transparent);
}

.sleep-wake-chart__fill--interaction {
  background: var(--q-primary);
}

.sleep-wake-chart__cursor {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 3;
  width: 1px;
  background: currentColor;
  opacity: 0.5;
  pointer-events: none;
}

/* Schlafphasen-Segmente (24-h-Track): unbestätigt gestrichelt/transparent,
   bestätigt gefüllt mit Haken; Endgriffe = resize, Mitte = move. */
.sleep-phase-seg {
  position: absolute;
  top: 1px;
  bottom: 1px;
  z-index: 2;

  display: flex;
  align-items: center;
  justify-content: center;

  min-width: 2px;
  overflow: visible;
  border-radius: 5px;

  cursor: grab;
  touch-action: none;
  user-select: none;
  transition:
    box-shadow 0.12s ease,
    opacity 0.12s ease;
}

.sleep-phase-seg--confirmed {
  background: var(--sleep-phase-confirmed);
  color: var(--sleep-phase-confirmed-fg);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, #fff 22%, transparent);
}

.sleep-phase-seg--proposal {
  border: 1px dashed var(--sleep-phase-proposal);
  background: color-mix(in srgb, var(--sleep-phase-proposal) 16%, transparent);
  color: var(--sleep-phase-proposal);
}

.sleep-phase-seg:hover {
  box-shadow: var(--sleep-phase-box-shadow);
}

.sleep-phase-seg--dragging {
  z-index: 4;
  cursor: grabbing;
  box-shadow: var(--sleep-phase-box-shadow);
  opacity: 0.92;
}

.sleep-phase-seg__check {
  flex: none;
  pointer-events: none;
}

.sleep-phase-seg__continue {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0.85;
  pointer-events: none;
}

.sleep-phase-seg__continue--left {
  left: 1px;
}

.sleep-phase-seg__continue--right {
  right: 1px;
}

.sleep-phase-seg__handle {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 3;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 8px;
  border-radius: 4px;

  background: color-mix(in srgb, currentColor 16%, transparent);
  cursor: ew-resize;
  touch-action: none;
}

.sleep-phase-seg__handle::before {
  content: '';

  width: 2px;
  height: 58%;
  border-radius: 2px;

  background: currentColor;
  opacity: 0.9;
}

.sleep-phase-seg__handle--start {
  left: -4px;
}

.sleep-phase-seg__handle--end {
  right: -4px;
}

.sleep-wake-chart__axis-row {
  display: grid;
  grid-template-columns: var(--sleep-wake-label-w) minmax(0, 1fr);
  column-gap: 6px;
  margin-top: 2px;
}

.sleep-wake-chart__axis {
  position: relative;
  height: 14px;
  font-size: 0.58rem;
  line-height: 1;
  opacity: 0.5;
}

.sleep-wake-chart__axis span {
  position: absolute;
  top: 0;
  transform: translateX(-50%);
  white-space: nowrap;
}

.sleep-wake-chart__axis span:first-child {
  transform: none;
}

.sleep-wake-chart__axis span:last-child {
  transform: translateX(-100%);
}

/* Einzelner Cursor-Tooltip direkt am Mauszeiger (8 px Abstand, 4 px Rand). */
.sleep-wake-tooltip {
  position: absolute;
  z-index: 5;

  max-width: 220px;
  padding: 7px 9px;

  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;

  background: #1f1f1f;
  color: #fff;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32);

  font-size: 0.68rem;
  line-height: 1.3;
  white-space: nowrap;
  pointer-events: none;
}

body.body--light .sleep-wake-tooltip {
  border-color: rgba(0, 0, 0, 0.08);

  background: #fff;
  color: #222;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);
}

.sleep-wake-tooltip__head {
  display: flex;
  align-items: center;
  gap: 5px;
  font-weight: 600;
}

.sleep-wake-tooltip__dot {
  flex: none;

  width: 6px;
  height: 6px;
  border-radius: 50%;

  background: currentColor;
  opacity: 0.35;
}

.sleep-wake-tooltip__dot--active {
  background: var(--q-primary);
  opacity: 0.75;
}

.sleep-wake-tooltip__dot--interaction {
  background: var(--q-primary);
  opacity: 1;
  box-shadow: 0 0 6px color-mix(in srgb, var(--q-primary) 65%, transparent);
}

.sleep-wake-tooltip__dot--sleep-confirmed {
  background: var(--sleep-phase-confirmed);
  opacity: 1;
}

.sleep-wake-tooltip__dot--sleep-proposal {
  background: transparent;
  box-shadow: inset 0 0 0 1.5px var(--sleep-phase-proposal);
  opacity: 1;
}

.sleep-wake-tooltip__line {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 2px;
}

.sleep-wake-tooltip__time {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.sleep-wake-tooltip__state {
  opacity: 0.65;
}

.sleep-wake-tooltip__meta {
  margin-top: 3px;
  padding-top: 3px;
  border-top: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  opacity: 0.7;
}

@media (max-width: 600px) {
  .sleep-wake-chart__body {
    --sleep-wake-label-w: 44px;
  }

  .sleep-wake-chart__day {
    font-size: 0.52rem;
  }
}

// endregion
</style>
