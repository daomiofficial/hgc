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

      <!-- Live-Werte: letzte Schlaflänge + aktuelle Wachzeit -->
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

      <div v-if="currentAwakeTooLong" class="sleep-implausible">
        <q-icon name="mdi-alert-circle-outline" size="14px"/>
        <span>{{ $t('RLG.sleep.longAwakeHint') }}</span>
      </div>

      <!-- Averages of the selected range -->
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

      <!-- Abdeckung: Lücken sind erlaubt, werden aber transparent gezeigt -->
      <div v-if="dayRows.length" class="sleep-coverage">
        {{ $t('RLG.sleep.coverage', {
          recorded: coverage.recorded,
          total: coverage.total,
          percent: coverage.percent
        }) }}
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

        <div v-else-if="!presenceSummary.hasPresence" class="sleep-wake-empty">
          <q-icon name="mdi-chart-timeline-variant" size="28px" class="sleep-wake-empty__icon"/>
          <div class="sleep-wake-empty__title">{{ $t('RLG.sleep.presenceNoDataTitle') }}</div>
          <div class="sleep-wake-empty__hint">{{ $t('RLG.sleep.presenceNoDataHint') }}</div>
        </div>

        <template v-else>
          <!-- Kennzahlen aus den Präsenz-Slots -->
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

          <div class="sleep-coverage">
            {{ $t('RLG.sleep.presenceCoverage', {
              recorded: presenceSummary.recordedCount,
              total: presenceSummary.totalDays,
              percent: presenceSummary.recordedPercent
            }) }}
          </div>

          <!-- Präsenzrhythmus: 24-h-Tageszeilen à 96 Slots (15 min) -->
          <div class="sleep-timeline sleep-wake-chart q-mt-sm">
            <div class="sleep-timeline__head">
              <span class="sleep-timeline__title">{{ $t('RLG.sleep.presenceChartTitle') }}</span>
              <span class="sleep-timeline__range">
                {{ formatShortDate(wakeChartStartDate) }} – {{ formatShortDate(wakeChartEndDate) }}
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
                    'sleep-wake-chart__row--active': wakeHover && wakeHover.dateKey === row.dateKey
                  }"
                  :style="{ height: `${wakeRowHeight}px` }"
                >
                  <span class="sleep-wake-chart__day">{{ formatAxisDay(row.date) }}</span>

                  <div
                    class="sleep-wake-chart__track"
                    @pointermove="handleWakePointer($event, row)"
                    @pointerdown="handleWakePointer($event, row)"
                    @pointerleave="clearWakeHover($event)"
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

                    <span
                      v-if="wakeHover && wakeHover.dateKey === row.dateKey"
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
                  <span class="sleep-wake-tooltip__state">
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
import QDatePickerWrapper from '@/components/general/QDatePickerWrapper.vue'
import QTimePickerWrapper from '@/components/general/QTimePickerWrapper.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'

import {
  PRESENCE_SLOTS_PER_DAY,
  buildPresenceSummary,
  formatMinutesOfDay,
  formatSlotRange,
  formatSlotSpan
} from '@/services/sleep/sleepPresence'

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
const activeTab = ref('sleep')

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
      // Datenschutz: Ausschalten löscht gesammelte Samples sofort.
      storeConfig.settings.sleepPresenceDays = []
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

// Erfasste Nächte im Zeitraum (Tage mit mind. einer gültigen Session)
const coverage = computed(() => {
  const recorded = dayRows.value.length
  const total = rangeDays.value

  return {
    recorded,
    total,
    percent: total > 0 ? Math.round((recorded / total) * 100) : 0
  }
})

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

// Anzeige: jüngster Tag oben, ältester unten (Daten bleiben chronologisch).
const wakeChartRows = computed(() => [...wakeRows.value].reverse())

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

// Chart: eine Zeile je Tag im Zeitraum, 96 Slots (15 min) als Aktivitätsstreifen.
const WAKE_AXIS_HOURS = [0, 6, 12, 18, 24]

const wakeRowHeight = computed(() => {
  if (rangeDays.value >= 14) {
    return 14
  }

  return rangeDays.value >= 7 ? 18 : 24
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
      wakeHover.value.dateKey,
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

// Schlafrhythmus-Chart: Wach = obere Linie, Schlaf = untere Linie.
// Übergänge sind kurze S-Kurven statt harter Sprünge.
const TIMELINE_WIDTH = 600
const TIMELINE_HEIGHT = 112
const TIMELINE_TOP_Y = 24
const TIMELINE_BOTTOM_Y = 88

// Volle Breite der sichtbaren Auswahl: Chart zeigt immer genau die xT
// aus dem Header (3/7/14/30), ohne versteckte 30-Tage-Historie.
const chartStart = computed(() => rangeStart.value)

// Übergänge Wach↔Schlaf sollen ca. 60 min abbilden (30 min je Flanke).
// Mindestbreite in Chart-Einheiten, damit die Flanke bei 30 Tagen nicht
// sub-pixel verschwindet.
const TIMELINE_TRANSITION_MS = 60 * 60 * 1000
const TIMELINE_TRANSITION_MIN_RADIUS = 0.5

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

    parts.push(
      `C ${round(x - radius / 2)} ${fromY}, ` +
      `${round(x + radius / 2)} ${toY}, ` +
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
  height: calc(100% - 5px);
  max-height: 12px;
  min-height: 6px;
  overflow: hidden;
  border-radius: 999px;
  background-color: color-mix(in srgb, var(--q-primary) 10%, transparent);
  background-image: linear-gradient(
    to right,
    color-mix(in srgb, currentColor 10%, transparent) 1px,
    transparent 1px
  );
  background-size: 25% 100%;
}

.sleep-wake-chart__fill {
  position: absolute;
  top: 0;
  bottom: 0;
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
  width: 1px;
  background: currentColor;
  opacity: 0.35;
  pointer-events: none;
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
