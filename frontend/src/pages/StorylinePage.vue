<template>
  <q-page
    :style-fn="pageStyle"
    class="storyline-page"
  >
    <div
      v-if="showStatusBars && statusBarModules.length"
      class="storyline-page__status"
    >
      <bar-module
        v-for="module in statusBarModules"
        :key="module.id"
        :id="module.id"
      />
    </div>

    <wrapper-card
      class="storyline-page__wrapper"
      :appearance="cardStyleOption.appearance"
    >
      <wrapper-header
        :title="storylineTitle.full"
        :title-short="storylineTitle.short"
        enable-back-button
      >
        <template #title>
          <span
            class="storyline__title-text"
            role="button"
            tabindex="0"
            aria-label="Anzeige-Label wechseln"
            @click="cycleStorylineTitle"
            @keydown.enter.prevent="cycleStorylineTitle"
            @keydown.space.prevent="cycleStorylineTitle"
          >
            <span class="storyline__title-full">
              {{ storylineTitle.full }}
            </span>
            <span class="storyline__title-short">
              {{ storylineTitle.short }}
            </span>
          </span>

          <q-btn
            class="toolbar-btn storyline__rlg-btn"
            :class="{'storyline__rlg-btn--spinning': rlgSpinning}"
            round
            unelevated
            aria-label="RLG"
            :style="{'--rlg-rotate': `${rlgRotation}deg`}"
            @mouseenter="spinRlgHover"
            @click="spinRlg"
          >
            <img
              src="/icons/RLG%20Icon.png"
              alt=""
              class="storyline__rlg-img"
            >
            <q-tooltip>RLG</q-tooltip>
          </q-btn>
        </template>

        <template #back>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="mdi-arrow-left"
            to="/questlines"
            aria-label="Zurück zu Questlines"
          >
            <q-tooltip>Zurück zu Questlines</q-tooltip>
          </q-btn>
        </template>

        <template #info>
          <p class="q-mb-sm">
            Die Storyline ist dein narrativer Einstieg: ein Verlauf, der dich
            durch den Tag begleitet und dir die nächsten Schritte zeigt.
          </p>

          <p class="q-mb-none">
            Demo: Der Verlauf wird lokal gespeichert. Die Verknüpfung mit
            echten Modulen und Questlines folgt Schritt für Schritt.
          </p>
        </template>

        <template #actions>
          <q-select
            v-model="viewMode"
            class="storyline__view-select"
            :class="{
              'storyline__view-select--active': viewSelectActive
            }"
            :options="VIEW_MODE_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            dense
            outlined
            hide-bottom-space
            options-dense
            label="Ansicht"
            aria-label="Ansicht"
            @focus="viewSelectActive = true"
            @blur="viewSelectActive = false"
            @popup-show="viewSelectActive = true"
            @popup-hide="viewSelectActive = false"
          >
            <q-tooltip>Ansicht wechseln (User/Dev)</q-tooltip>
          </q-select>

          <TrackingPointsButton
            class="storyline__tracking-btn"
            color="primary"
          />

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="settings"
            aria-label="Storyline-Ansicht"
          >
            <q-tooltip>Storyline-Ansicht</q-tooltip>

            <q-menu
              anchor="bottom right"
              self="top right"
            >
              <q-list class="storyline-view-menu">
                <!-- Karten-Stil: eine schmale Leiste über dem Design-Abschnitt. -->
                <div class="storyline-view-menu__stylebar">
                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    :color="cardStyleOption.color"
                    :icon="cardStyleOption.icon"
                    :aria-label="`Karten-Stil: ${cardStyleOption.label}`"
                    @click="cycleCardStyle"
                  >
                    <q-tooltip>
                      Karten-Stil: {{ cardStyleOption.label }}
                    </q-tooltip>
                  </q-btn>
                </div>

                <q-expansion-item
                  v-model="designSettingsOpen"
                  group="storyline-settings"
                  icon="mdi-palette-outline"
                  label="Design"
                  dense
                  expand-icon-class="text-primary"
                >
                  <div class="storyline-view-menu__section">
                    <q-select
                      v-model="historyMode"
                      :options="HISTORY_MODE_OPTIONS"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Verlauf"
                    />

                    <q-select
                      v-model="historyOrder"
                      :options="HISTORY_ORDER_OPTIONS"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Anzeigerichtung"
                    />

                    <q-checkbox
                      v-model="showHint"
                      dense
                      label="Hinweis anzeigen"
                    />

                    <q-checkbox
                      v-model="showNarratorImage"
                      dense
                      label="Narrator-Cover im Chat anzeigen"
                    />

                    <q-btn
                      v-if="store.welcomeHidden"
                      class="storyline-view-menu__restore-greeting full-width"
                      flat
                      dense
                      no-caps
                      align="left"
                      icon="mdi-restore"
                      label="Begrüßung wieder anzeigen"
                      @click="store.setWelcomeHidden(false)"
                    />
                  </div>
                </q-expansion-item>

                <q-expansion-item
                  v-model="narratorSettingsOpen"
                  group="storyline-settings"
                  icon="mdi-account-voice"
                  label="Narrator"
                  dense
                  expand-icon-class="text-primary"
                >
                  <div class="storyline-view-menu__section">
                    <div class="storyline-narrator-settings">
                      <div class="storyline-narrator-settings__fields">
                        <q-input
                          v-model="narratorName"
                          outlined
                          dense
                          hide-bottom-space
                          label="Name"
                          placeholder="RLG Trainer"
                        />

                        <q-input
                          v-model="narratorImageUrl"
                          outlined
                          dense
                          label="Bild-URL"
                          placeholder="/custom/… oder https://…"
                          :error="narratorImageError"
                          error-message="Ungültige Bild-URL"
                        />

                        <q-file
                          v-model="narratorImageFile"
                          outlined
                          dense
                          clearable
                          accept="image/*"
                          label="Oder Bild hochladen"
                          @update:model-value="handleNarratorImageUpload"
                        />
                      </div>

                      <q-img
                        v-if="narratorPreviewUrl"
                        :src="narratorPreviewUrl"
                        fit="cover"
                        class="storyline-narrator-settings__preview"
                      >
                        <template #error>
                          <div class="storyline-narrator-settings__preview-error text-caption">
                            Kein Bild
                          </div>
                        </template>
                      </q-img>
                    </div>

                    <div class="text-caption text-grey-6 q-mt-xs">
                      Standard: RLG Trainer · Trainer A aus public/custom.
                      Alternativ eine eigene URL, ein Pfad wie /custom/… oder
                      ein Upload (wird verkleinert gespeichert).
                    </div>
                  </div>
                </q-expansion-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </wrapper-header>

      <q-card-section class="storyline">
        <div
          v-if="hasOlderEntries"
          class="storyline__archive"
        >
          <q-btn
            class="toolbar-btn storyline__archive-btn"
            flat
            round
            dense
            size="12px"
            color="primary"
            :icon="hasMoreOlderDays
              ? 'mdi-chevron-down'
              : 'mdi-chevron-up'"
            :aria-label="hasMoreOlderDays
              ? 'Älteren Tag laden'
              : 'Ältere Tage ausblenden'"
            @click="hasMoreOlderDays ? loadOlderDay() : resetOlderDays()"
          >
            <q-tooltip>
              {{ hasMoreOlderDays
                ? 'Einen weiteren Tag aus der Historie laden'
                : 'Vergangene Tage ausblenden' }}
            </q-tooltip>
          </q-btn>
        </div>

        <div
          v-if="showHint"
          class="storyline__intro"
        >
          <q-icon name="mdi-account-voice" size="22px" color="primary"/>

          <div class="storyline__intro-text">
            <div class="text-subtitle1">
              Dein Weg durch den Club
            </div>
            <div class="text-caption text-grey-6">
              Schreibe einen Begriff aus der Vorschlagsliste oder nutze die
              Schnellstart-Buttons. Die Storyline ordnet ihn ein und antwortet
              als Narrator.
            </div>
          </div>

          <q-btn
            class="toolbar-btn storyline__intro-close"
            flat
            round
            dense
            icon="close"
            aria-label="Hinweis ausblenden"
            @click="showHint = false"
          >
            <q-tooltip>Hinweis ausblenden</q-tooltip>
          </q-btn>
        </div>

        <div
          ref="historyRef"
          class="storyline__history"
          :class="{'storyline__history--top': historyOrder === 'top'}"
          aria-live="polite"
        >
          <template
            v-for="entry in displayedHistoryOrdered"
            :key="entry.id"
          >
            <div
              v-if="entry.kind === 'session'"
              class="storyline__session-divider"
              :class="revealClass(entry.id)"
              :style="revealStyle(entry.id)"
            >
              <div
                v-if="viewMode === 'dev' && entry.sessionEndAt"
                class="storyline__session-label"
              >
                Tagesende · {{ formatDateTime(entry.sessionEndAt) }}
              </div>

              <div class="storyline__day-line">
                <span class="storyline__day-line-label">
                  {{ dayLabel(entry) }}
                </span>
              </div>

              <div
                v-if="viewMode === 'dev'"
                class="storyline__session-label"
              >
                Tagesbeginn · {{ formatDateTime(entry.sessionStartAt) }}
              </div>
            </div>

            <div
              v-else-if="entry.kind === 'action' || entry.kind === 'start'"
              class="storyline__event"
              :class="[
                revealClass(entry.id),
                {
                  'storyline__event--user': entry.side === 'user',
                  'storyline__event--clickable': Boolean(entry.target)
                }
              ]"
              :style="revealStyle(entry.id)"
              @click="entry.target && openActionTarget(entry)"
            >
              <template v-if="entry.side === 'user'">
                <span class="storyline__event-time">
                  {{ formatTime(entry.at) }}
                </span>
                <span class="storyline__event-text">{{ entry.text }}</span>
                <q-icon name="mdi-arrow-left" size="14px"/>
              </template>

              <template v-else>
                <q-icon
                  :name="entry.kind === 'start'
                    ? 'mdi-play-circle-outline'
                    : 'mdi-arrow-right'"
                  size="14px"
                />
                <span class="storyline__event-text">{{ entry.text }}</span>
                <span class="storyline__event-time">
                  {{ formatTime(entry.at) }}
                </span>
              </template>
            </div>

            <div
              v-else-if="entry.kind === 'rewards'"
              class="storyline__entry storyline__entry--rewards"
              :class="revealClass(entry.id)"
              :style="revealStyle(entry.id)"
            >
              <div class="storyline__reward-card">
                <!-- Level-Up: genaue Optik der Animation (Level X / Level Up!). -->
                <template v-if="entry.rewardsVariant === 'level'">
                  <div class="storyline__reward-levelup">
                    Level {{ entry.rewards.levelTo }}
                  </div>

                  <div class="storyline__reward-levelup-sub">
                    Level Up!
                  </div>
                </template>

                <div
                  v-else
                  class="storyline__reward-trip"
                >
                  <div class="storyline__reward-trip-title">
                    <q-icon
                      :name="rewardTitleIcon(entry)"
                      size="12px"
                    />
                    <span>{{ entry.rewardsTitle
                      || (entry.rewardsVariant === 'trip'
                        ? 'Unterwegs gesammelt'
                        : 'Diese Questline') }}</span>
                  </div>

                  <div class="storyline__reward-trip-values">
                    <RewardValue
                      v-if="entry.rewards?.xp > 0"
                      type="xp"
                      :amount="entry.rewards.xp"
                    />
                    <RewardValue
                      v-if="entry.rewards?.mastery > 0"
                      type="mastery"
                      :amount="entry.rewards.mastery"
                    />
                  </div>

                  <div
                    v-if="rewardExtraChips(entry).length"
                    class="storyline__reward-chips storyline__reward-chips--secondary"
                  >
                    <span
                      v-for="chip in rewardExtraChips(entry)"
                      :key="chip.key"
                      class="storyline__reward-chip"
                      :class="`storyline__reward-chip--${chip.tone}`"
                    >
                      <q-icon :name="chip.icon" size="14px"/>
                      {{ chip.text }}
                    </span>
                  </div>
                </div>

                <div
                  v-if="hasRewardDetails(entry)"
                  class="storyline__reward-more"
                >
                  <q-btn
                    class="toolbar-btn storyline__reward-more-btn"
                    flat
                    dense
                    icon-only
                    size="12px"
                    color="primary"
                    :icon="isRewardExpanded(entry.id)
                      ? 'mdi-chevron-up'
                      : 'mdi-chevron-down'"
                    :aria-label="isRewardExpanded(entry.id)
                      ? 'Aufschlüsselung schließen'
                      : 'Aufschlüsselung öffnen'"
                    @click.stop="toggleRewardDetails(entry.id)"
                  >
                    <q-tooltip>
                      {{ isRewardExpanded(entry.id)
                        ? 'Aufschlüsselung schließen'
                        : 'Aufschlüsselung öffnen' }}
                    </q-tooltip>
                  </q-btn>
                </div>

                <div
                  v-if="isRewardExpanded(entry.id)"
                  class="storyline__reward-details"
                >
                  <div
                    v-if="entry.rewardsSources?.length"
                    class="storyline__reward-sources"
                  >
                    <span
                      v-for="source in entry.rewardsSources.slice(0, 4)"
                      :key="source.label"
                      class="storyline__reward-source"
                    >
                      {{ source.label }}
                      <template v-if="source.xp"> · {{ source.xp }} XP</template>
                      <template v-if="source.mastery"> · {{ source.mastery }} MP</template>
                    </span>
                  </div>

                  <div
                    v-if="entry.rewards?.breakdown?.xp?.length"
                    class="storyline__reward-dev-line"
                  >
                    <span class="storyline__reward-dev-title">XP</span>
                    <span
                      v-for="line in entry.rewards.breakdown.xp"
                      :key="line"
                      class="storyline__reward-dev-line-text"
                    >{{ line }}</span>
                  </div>

                  <div
                    v-if="entry.rewards?.breakdown?.mastery?.length"
                    class="storyline__reward-dev-line"
                  >
                    <span class="storyline__reward-dev-title">Mastery</span>
                    <span
                      v-for="line in entry.rewards.breakdown.mastery"
                      :key="line"
                      class="storyline__reward-dev-line-text"
                    >{{ line }}</span>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-else-if="entry.kind === 'test-reward'"
              class="storyline__entry storyline__entry--rewards"
            >
              <div class="storyline__reward-card storyline__reward-card--test">
                <div class="storyline__reward-trip">
                  <div class="storyline__reward-heading storyline__reward-heading--quiet">
                    <q-icon
                      :name="testRewardIcon(entry)"
                      size="12px"
                    />
                    <span>{{ testRewardTitle(entry) }}</span>

                    <span class="storyline__reward-test-label">simuliert</span>

                    <q-btn
                      class="toolbar-btn storyline__reward-test-close"
                      flat
                      round
                      dense
                      size="10px"
                      icon="mdi-close"
                      aria-label="Test-Eintrag entfernen"
                      @click.stop="removeTestEntry(entry)"
                    >
                      <q-tooltip>Test-Eintrag entfernen</q-tooltip>
                    </q-btn>
                  </div>

                  <div class="storyline__reward-trip-values">
                    <RewardValue
                      v-if="entry.testKind === 'xp'"
                      type="xp"
                      :amount="entry.amount"
                    />
                    <RewardValue
                      v-else-if="entry.testKind === 'mastery'"
                      type="mastery"
                      :amount="entry.amount"
                    />
                    <div
                      v-else
                      class="storyline__reward-levelup"
                    >
                      Level {{ entry.level }}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div
              v-else-if="entry.kind === 'reward'"
              class="storyline__entry storyline__entry--rewards"
              :class="revealClass(entry.id)"
              :style="revealStyle(entry.id)"
            >
              <div class="storyline__reward-card storyline__reward-card--activity">
                <div class="storyline__reward-heading storyline__reward-heading--quiet">
                  <q-icon name="mdi-foot-print" size="12px"/>
                  <span>Aktivität</span>

                  <span class="storyline__reward-time">
                    {{ formatTime(entry.at) }}
                  </span>

                  <!--
                    Nativer Button statt q-btn: Quasars runde/dense Buttons
                    bringen eigene min-width/Innenabstände mit, die das
                    11-px-X sichtbar aus der 18-px-Scheibe schieben.
                  -->
                  <button
                    v-if="canDeleteEntry(entry)"
                    class="storyline__entry-delete"
                    type="button"
                    title="Chat-Eintrag löschen"
                    aria-label="Chat-Eintrag löschen"
                    @click.stop="requestDeleteEntry(entry)"
                  >
                    <q-icon name="mdi-close" size="11px"/>
                  </button>
                </div>

                <div class="storyline__reward-trip-values">
                  <RewardValue
                    v-if="entry.xp > 0"
                    type="xp"
                    :amount="entry.xp"
                  />
                  <RewardValue
                    v-if="entry.mastery > 0"
                    type="mastery"
                    :amount="entry.mastery"
                  />
                </div>

                <div class="storyline__reward-details-text">
                  {{ entry.details }}
                </div>
              </div>
            </div>

            <div
              v-else-if="entry.kind === 'today-review'"
              class="storyline__entry storyline__entry--rewards"
              :class="revealClass(entry.id)"
              :style="revealStyle(entry.id)"
            >
              <div class="storyline__review-card">
                <div class="storyline__review-head">
                  <q-icon name="mdi-weather-sunny" size="16px" color="primary"/>
                  <span>Heute geschafft</span>
                  <span class="storyline__review-time">
                    {{ formatTime(entry.at) }}
                  </span>
                </div>

                <div class="storyline__review-grid">
                  <div class="storyline__review-stat">
                    <span class="storyline__review-label">XP heute</span>
                    <span class="storyline__review-value">
                      +{{ formatReviewNumber(entry.review?.xp) }} XP
                    </span>
                  </div>

                  <div class="storyline__review-stat">
                    <span class="storyline__review-label">Tagesziele</span>
                    <span class="storyline__review-value">
                      {{ reviewGoalsLabel(entry.review) }}
                    </span>
                  </div>

                  <div class="storyline__review-stat">
                    <span class="storyline__review-label">Schlaf</span>
                    <span class="storyline__review-value">
                      {{ reviewSleepLabel(entry.review) }}
                    </span>
                  </div>
                </div>

                <div
                  v-if="reviewDetails(entry.review)"
                  class="storyline__review-details"
                >
                  {{ reviewDetails(entry.review) }}
                </div>

                <div class="storyline__review-summary">
                  {{ reviewSummary(entry.review) }}
                </div>
              </div>
            </div>

            <div
              v-else
              class="storyline__entry"
              :class="[
                entry.role === 'user'
                  ? 'storyline__entry--user'
                  : 'storyline__entry--narrator',
                revealClass(entry.id)
              ]"
              :style="revealStyle(entry.id)"
            >
              <div
                v-if="entry.role !== 'user'"
                class="storyline__narrator-avatar"
              >
                <q-img
                  v-if="entryNarratorImage(entry)"
                  :src="entryNarratorImage(entry)"
                  fit="cover"
                  class="storyline__avatar"
                >
                  <template #error>
                    <q-icon name="mdi-account-voice" size="18px"/>
                  </template>
                </q-img>

                <q-icon
                  v-else
                  name="mdi-account-voice"
                  size="20px"
                />
              </div>

              <div class="storyline__bubble">
                <div class="storyline__meta">
                  <template v-if="entry.role === 'user'">
                    <span class="storyline__narrator-name">
                      {{ userDisplayName }}
                    </span>
                  </template>

                  <template v-else>
                    <span class="storyline__narrator-name">
                      {{ entryNarratorName(entry) }}
                    </span>

                    <span
                      v-if="entry.questlineTitle"
                      class="storyline__questline-title"
                    >
                      · {{ entry.questlineTitle }}
                    </span>
                  </template>

                  <span
                    v-if="entry.visibility === 'dev'"
                    class="storyline__dev-chip"
                  >DEV</span>

                  <span
                    v-if="entry.at"
                    class="storyline__time"
                  >{{ formatTime(entry.at) }}</span>

                  <!--
                    Nativer Button statt q-btn: Quasars runde/dense Buttons
                    bringen eigene min-width/Innenabstände mit, die das
                    11-px-X sichtbar aus der 18-px-Scheibe schieben.
                  -->
                  <button
                    v-if="canDeleteEntry(entry)"
                    class="storyline__entry-delete"
                    type="button"
                    title="Chat-Eintrag löschen"
                    aria-label="Chat-Eintrag löschen"
                    @click.stop="requestDeleteEntry(entry)"
                  >
                    <q-icon name="mdi-close" size="11px"/>
                  </button>

                  <button
                    v-if="String(entry.id).startsWith('greeting-')"
                    class="storyline__welcome-close"
                    type="button"
                    title="Nicht mehr anzeigen"
                    aria-label="Hinweis schließen"
                    @click.stop="store.setWelcomeHidden(true)"
                  >
                    <q-icon name="mdi-close" size="11px"/>
                  </button>
                </div>

                <div
                  v-if="entry.kind === 'options'"
                  class="storyline__text"
                >
                  {{ entry.text }}
                </div>

                <div
                  v-else-if="entry.questlineTitle || entry.rich"
                  class="storyline__text storyline__text--rich"
                  :class="{'storyline__text--help': entry.rich}"
                >
                  <RichTextView :model-value="entry.text"/>
                </div>

                <div
                  v-else
                  class="storyline__text"
                >
                  {{ entry.text }}
                </div>

                <div
                  v-if="entry.options.length"
                  class="storyline__options"
                >
                  <div
                    v-for="(option, index) in entry.options"
                    :key="index"
                    class="storyline__option"
                  >
                    <q-icon name="mdi-arrow-right-thin" size="16px"/>

                    <span class="storyline__option-title">
                      {{ option.title }}
                    </span>

                    <span
                      v-if="option.detail"
                      class="storyline__option-detail"
                    >
                      {{ option.detail }}
                    </span>
                  </div>
                </div>

                <!-- Questline-Navigation an der aktuellen Narrator-Bubble. -->
                <div
                  v-if="entry.role !== 'user' && entry.id === currentDialogEntryId && questlineRunner.visible"
                  class="storyline__bubble-nav"
                >
                  <q-btn
                    class="toolbar-btn storyline__bubble-nav-btn"
                    flat
                    round
                    dense
                    size="11px"
                    icon="mdi-chevron-left"
                    :disable="questlineRunner.isFirstStep"
                    aria-label="Schritt zurück"
                    @click.stop="goLiveBack"
                  >
                    <q-tooltip>Schritt zurück</q-tooltip>
                  </q-btn>

                  <q-btn
                    class="toolbar-btn storyline__bubble-nav-btn"
                    flat
                    round
                    dense
                    size="11px"
                    icon="mdi-chevron-right"
                    :disable="questlineRunner.isLastStep"
                    aria-label="Schritt vor"
                    @click.stop="goLiveNext"
                  >
                    <q-tooltip>Schritt vor</q-tooltip>
                  </q-btn>
                </div>
              </div>

              <div
                v-if="entry.role === 'user'"
                class="storyline__user-avatar"
              >
                <q-img
                  v-if="userAvatar"
                  :src="userAvatar"
                  fit="cover"
                  class="storyline__avatar"
                >
                  <template #error>
                    <q-icon name="mdi-account" size="20px"/>
                  </template>
                </q-img>

                <q-icon
                  v-else
                  name="mdi-account"
                  size="20px"
                />
              </div>
            </div>
          </template>

          <div
            v-if="showLiveChat && (liveOrigin === 'input' || liveOrigin === 'auto')"
            :key="liveOptionsRevealId"
            class="storyline__entry storyline__entry--user"
            :class="revealClass(liveOptionsRevealId)"
            :style="revealStyle(liveOptionsRevealId)"
          >
            <div class="storyline__bubble storyline__bubble--options">
              <StorylineLiveOptions
                :name="userDisplayName"
                :label="liveOptionsLabel"
                :loading="liveSuggestionsLoading"
                :notice="liveSuggestionNotice"
                :suggestions="liveSuggestions"
                :responses="liveResponses"
                :show-back="!questlineRunner.isFirstStep || hasSurfaceBack"
                :show-next="!questlineRunner.isLastStep"
                @select-suggestion="handleLiveSuggestion"
                @select-response="handleLiveResponse"
                @back="goLiveBack"
                @close="questlineRunner.close()"
                @next="goLiveNext"
              />
            </div>

            <div class="storyline__user-avatar">
              <q-img
                v-if="userAvatar"
                :src="userAvatar"
                fit="cover"
                class="storyline__avatar"
              >
                <template #error>
                  <q-icon name="mdi-account" size="20px"/>
                </template>
              </q-img>

              <q-icon
                v-else
                name="mdi-account"
                size="20px"
              />
            </div>
          </div>

        </div>

        <!-- Zieh-Griff: verteilt die Höhe zwischen Verlauf und Eingabe. -->
        <div
          class="storyline__resize"
          :class="{'storyline__resize--dragging': resizing}"
          role="separator"
          aria-label="Chat-Höhe anpassen"
          @pointerdown.prevent="startComposerResize"
          @dblclick="resetComposerSize"
        >
          <span class="storyline__resize-line"/>

          <!--
            MDI benennt die Chevron-Paare nach ihrer Anordnung, nicht ihrer
            Blickrichtung: "unfold-more-horizontal" = ⌃ über ⌄ (zeigt nach
            oben/unten) – genau das gesuchte Griff-Icon; "vertical" = ‹ ›.
          -->
          <q-btn
            class="storyline__resize-btn"
            flat
            round
            dense
            icon="mdi-unfold-more-horizontal"
            aria-label="Chat-Höhe anpassen"
            @pointerdown.stop.prevent="startComposerResize"
          >
            <q-tooltip>Höhe ziehen, Doppelklick = zurücksetzen</q-tooltip>
          </q-btn>

          <span class="storyline__resize-line"/>
        </div>

        <div
          ref="composerRef"
          class="storyline__composer"
          :style="composerStyle"
        >
          <div ref="quickSectionRef" class="storyline__quick">
            <div class="storyline__quick-head">
              <glow-icon-button
                icon="mdi-notebook-outline"
                label="Journal öffnen"
                @click="openJournalFromToolbar"
              >
                <q-tooltip>Journal</q-tooltip>
              </glow-icon-button>

              <!-- Mittig: Audio-Player (links) und Video Library (rechts). -->
              <div class="storyline__quick-center">
                <q-btn
                  class="toolbar-btn storyline__glow-d"
                  flat
                  round
                  dense
                  color="primary"
                  icon="mdi-music-note"
                  aria-label="Audio-Player öffnen"
                  @click="openAudioPlayerFromToolbar"
                >
                  <q-tooltip>Musik</q-tooltip>
                </q-btn>

                <q-btn
                  class="toolbar-btn storyline__glow-d"
                  flat
                  round
                  dense
                  color="primary"
                  icon="mdi-video-outline"
                  aria-label="Video Library öffnen"
                  @click="openVideoLibraryFromToolbar"
                >
                  <q-tooltip>Videos</q-tooltip>
                </q-btn>
              </div>

              <span class="storyline__quick-label">
                Schnellstart
              </span>

              <q-btn
                class="toolbar-btn storyline__quick-settings"
                flat
                round
                dense
                icon="tune"
                aria-label="Schnellstart bearbeiten"
                @click="openQuickSettings"
              >
                <q-tooltip>Schnellstart bearbeiten</q-tooltip>
              </q-btn>

              <!-- Aktivitäten-Statistik (Tab rechts in /statistics). -->
              <q-btn
                class="toolbar-btn storyline__glow-d"
                flat
                round
                dense
                color="primary"
                icon="mdi-run-fast"
                aria-label="Aktivitäten-Statistik öffnen"
                @click="openActivityStatsFromToolbar"
              >
                <q-tooltip>Aktivitäten</q-tooltip>
              </q-btn>
            </div>

            <div class="storyline__quick-grid">
              <q-btn
                v-for="button in quickButtons"
                :key="button.id"
                class="toolbar-btn storyline__quick-button-btn"
                dense
                no-caps
                align="left"
                outline
                color="primary"
                :icon="button.icon"
                :ripple="true"
                @click="onQuickButtonClick(button)"
              >
                <span class="storyline__quick-button">
                  <span class="storyline__quick-button-title">
                    {{ quickButtonLabel(button) }}
                  </span>
                  <span
                    v-if="quickButtonSubtitle(button)"
                    class="storyline__quick-button-subtitle"
                  >
                    {{ quickButtonSubtitle(button) }}
                  </span>
                </span>

                <!--
                  Mehrere Aktionen ohne Dialog: Auswahl klappt über dem Button
                  auf. Startete der Button eine Questline, zeigt dasselbe Menü
                  deren Antworten (persistiert, bis reagiert wurde).
                -->
                <q-menu
                  v-if="quickMenuActionsFor(button).length || liveMenuButtonId === button.id"
                  :model-value="quickMenuOpenId === button.id || liveMenuButtonId === button.id"
                  anchor="top middle"
                  self="bottom middle"
                  :offset="[0, -8]"
                  :persistent="liveMenuButtonId === button.id"
                  class="storyline__quick-menu"
                  @update:model-value="value => !value && liveMenuButtonId !== button.id && closeQuickMenu()"
                >
                  <div
                    v-if="liveMenuButtonId === button.id"
                    class="storyline__live-menu"
                  >
                    <StorylineLiveOptions
                      :name="userDisplayName"
                      :label="liveOptionsLabel"
                      :loading="liveSuggestionsLoading"
                      :notice="liveSuggestionNotice"
                      :suggestions="liveSuggestions"
                      :responses="liveResponses"
                      :show-back="!questlineRunner.isFirstStep || hasSurfaceBack"
                      :show-next="!questlineRunner.isLastStep"
                      @select-suggestion="handleLiveSuggestion"
                      @select-response="handleLiveResponse"
                      @back="goLiveBack"
                      @close="questlineRunner.close()"
                      @next="goLiveNext"
                    />
                  </div>

                  <q-list v-else dense padding>
                    <q-item
                      v-for="action in quickMenuActionsFor(button)"
                      :key="action.id"
                      clickable
                      @click="runQuickMenuAction(action, button)"
                    >
                      <q-item-section avatar>
                        <q-icon
                          :name="resolveQuestlineResponseTrigger(
                            action.trigger
                          ).icon"
                          size="18px"
                        />
                      </q-item-section>

                      <q-item-section>
                        <q-item-label>
                          {{ responseTitle(action) }}
                        </q-item-label>
                        <q-item-label caption>
                          {{ responseOptionDetail(action) }}
                        </q-item-label>
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </div>

            <!--
              Auto-Menü: Questlines ohne Chat-/Schnellzugriff-Start zeigen
              ihre Antworten hier, über der Schnellzugriff-Zeile aufwachsend.
              persistent – schließen nur über die Steuer-Buttons.
            -->
            <q-menu
              v-if="liveMenuAutoVisible"
              :model-value="true"
              :target="quickSectionRef"
              anchor="top middle"
              self="bottom middle"
              :offset="[0, -8]"
              persistent
              class="storyline__quick-menu"
            >
              <div class="storyline__live-menu">
                <StorylineLiveOptions
                  :name="userDisplayName"
                  :label="liveOptionsLabel"
                  :loading="liveSuggestionsLoading"
                  :notice="liveSuggestionNotice"
                  :suggestions="liveSuggestions"
                  :responses="liveResponses"
                  :show-back="!questlineRunner.isFirstStep || hasSurfaceBack"
                  :show-next="!questlineRunner.isLastStep"
                  @select-suggestion="handleLiveSuggestion"
                  @select-response="handleLiveResponse"
                  @back="goLiveBack"
                  @close="questlineRunner.close()"
                  @next="goLiveNext"
                />
              </div>
            </q-menu>
          </div>

          <div class="storyline__input-wrap">
            <q-btn
              class="toolbar-btn storyline__glow-d"
              flat
              round
              dense
              color="primary"
              icon="mdi-chat-processing-outline"
              aria-label="Befehle anzeigen"
              @mousedown.stop.prevent
              @click.stop.prevent="openCommands"
            >
              <q-tooltip>Befehle</q-tooltip>
            </q-btn>

            <q-input
              ref="messageInputRef"
              :model-value="message"
              class="storyline__input"
              outlined
              dense
              hide-bottom-space
              :error="inputError"
              error-message="Bitte Dauer oder Distanz angeben."
              placeholder="z. B. wake, walk 30 min – oder freier Text"
              aria-label="Storyline-Eingabe"
              @update:model-value="handleComposerInput"
              @focus="openSuggestions"
              @click="handleInputClick"
              @blur="handleBlur"
              @keydown="handleComposerKeydown"
              @keydown.enter.exact.prevent="sendMessage"
              @keydown.tab.exact="handleTabSuggestions"
            />

            <q-btn
              ref="sendButtonRef"
              class="toolbar-btn storyline__send"
              round
              unelevated
              color="primary"
              icon="send"
              aria-label="Eingabe senden"
              :disable="!canSend"
              @click="sendMessage"
            />

            <q-menu
              v-model="suggestionsOpen"
              aria-label="Vorschläge"
              anchor="top left"
              self="bottom left"
              :offset="[0, 6]"
              no-focus
              no-refocus
              class="storyline__suggestions"
              @hide="menuMode = 'suggest'"
              :style="suggestionsWidth
                ? {width: `${suggestionsWidth}px`}
                : undefined"
            >
              <template v-if="menuMode === 'suggest'">
                <q-list
                  dense
                  class="storyline__commands-list"
                >
                  <q-item-label
                    v-if="tagDraft"
                    header
                    class="storyline__suggestions-tag"
                  >
                    <q-icon :name="tagDraft.tag.icon" size="14px"/>
                    {{ tagDraft.tag.label }} · {{ tagDraft.tag.description }}
                  </q-item-label>

                  <q-item
                    v-for="(row, index) in suggestions"
                    :key="row.key"
                    clickable
                    v-close-popup
                    class="storyline__command"
                    :class="{'storyline__suggestion--main': index === 0}"
                    @click="applySuggestion(row)"
                  >
                    <q-item-section avatar>
                      <q-icon :name="row.icon" size="16px"/>
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>
                        {{ row.label }}
                        <span
                          v-if="index === 0"
                          class="storyline__suggestion-tab"
                        >
                          <q-icon name="mdi-keyboard-tab" size="10px"/>
                          TAB
                        </span>
                      </q-item-label>
                      <q-item-label caption>
                        <template v-if="row.intent?.synonyms?.length">
                          alt.: {{ row.intent.synonyms.join(' · ') }}
                        </template>
                        <template v-else>{{ row.description }}</template>
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>
              </template>

                <q-list
                  v-else
                  dense
                  class="storyline__commands-list"
                >
                  <template
                    v-for="(tier, tierIndex) in COMMAND_TIERS"
                    :key="tier.label"
                  >
                    <q-separator
                      v-if="tierIndex > 0"
                      thin
                      class="storyline__commands-sep"
                    />

                    <q-item-label
                      header
                      class="storyline__commands-tier"
                    >
                      {{ tier.label }}
                    </q-item-label>

                    <q-item
                      v-for="entry in tier.entries"
                      :key="entry.command"
                      class="storyline__command"
                      clickable
                      v-ripple
                      @click="applyCommand(entry)"
                    >
                      <q-item-section avatar>
                        <q-icon
                          :name="entry.icon"
                          size="18px"
                          class="storyline__command-icon"
                        />
                      </q-item-section>

                      <q-item-section>
                        <q-item-label>
                          {{ entry.label }}
                        </q-item-label>

                        <q-item-label caption>
                          <code class="storyline__command-cmd">{{ entry.command }}</code>
                          <span
                            v-if="(entry.synonyms || []).length"
                            class="storyline__command-alt"
                          >alt.: {{ (entry.synonyms || []).join(' · ') }}</span>
                        </q-item-label>
                      </q-item-section>

                      <q-item-section side>
                        <q-btn
                          class="toolbar-btn storyline__pin-btn"
                          :class="{
                            'storyline__pin-btn--active': isCommandPinned(entry.command)
                          }"
                          flat
                          round
                          dense
                          size="10px"
                          icon="mdi-pin-outline"
                          :aria-label="isCommandPinned(entry.command)
                            ? 'Befehl lösen'
                            : 'Befehl anpinnen'"
                          @click.stop="toggleCommandPin(entry.command)"
                        >
                          <q-tooltip>
                            {{ isCommandPinned(entry.command)
                              ? 'Befehl lösen'
                              : 'Befehl anpinnen' }}
                          </q-tooltip>
                        </q-btn>
                      </q-item-section>
                    </q-item>
                  </template>
                </q-list>
            </q-menu>
          </div>
        </div>
      </q-card-section>
    </wrapper-card>

    <!-- SCHNELLSTART BEARBEITEN -->
    <q-dialog
      v-model="quickSettingsOpen"
      transition-show="scale"
      transition-hide="scale"
    >
      <q-card class="storyline-quick-dialog">
        <q-card-section class="storyline-quick-dialog__header">
          <div class="text-h6">
            Schnellstart
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Schnellstart schließen"
            @click="closeQuickSettings"
          />
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-section class="storyline-quick-dialog__body">
          <div class="text-caption text-grey-6">
            Reihenfolge per Griff ändern; der Stift öffnet die
            Button-Einstellungen.
          </div>

          <VueDraggable
            v-model="quickButtonDraft"
            class="storyline-quick-list"
            handle=".storyline-quick-list__drag"
            :animation="150"
            item-key="id"
          >
            <q-item
              v-for="button in quickButtonDraft"
              :key="button.id"
              class="storyline-quick-list__item"
              dense
            >
              <q-item-section side class="storyline-quick-list__drag">
                <q-icon name="mdi-drag-vertical" size="18px"/>
              </q-item-section>

              <q-item-section avatar>
                <q-icon :name="button.icon" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label lines="1">{{ quickButtonLabel(button) }}</q-item-label>
                <q-item-label v-if="quickButtonSubtitle(button)" caption lines="1">
                  {{ quickButtonSubtitle(button) }}
                </q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-btn
                  class="toolbar-btn"
                  flat
                  round
                  dense
                  icon="edit"
                  aria-label="Schnellstart-Button bearbeiten"
                  @click="openQuickButtonEditor(button)"
                >
                  <q-tooltip>Button bearbeiten</q-tooltip>
                </q-btn>
              </q-item-section>
            </q-item>
          </VueDraggable>
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="closeQuickSettings"
          />

          <q-btn
            class="toolbar-btn"
            unelevated
            no-caps
            color="primary"
            label="Fertig"
            @click="saveQuickSettings"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- SCHNELLSTART-BUTTON BEARBEITEN -->
    <q-dialog
      v-model="quickButtonEditorOpen"
      transition-show="scale"
      transition-hide="scale"
    >
      <q-card class="storyline-quick-editor">
        <q-card-section class="storyline-quick-editor__header">
          <div class="text-h6">
            Button bearbeiten
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Button-Editor schließen"
            @click="quickButtonEditorOpen = false"
          />
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-section
          v-if="editingQuickButton"
          class="storyline-quick-editor__body"
        >
          <div class="row items-start no-wrap q-gutter-sm">
            <q-input
              v-model="editingQuickButton.label"
              class="col"
              outlined
              dense
              hide-bottom-space
              label="Titel"
              maxlength="40"
            />

            <LanguageTextEditorButton
              context="quick-button"
              :entity-id="editingQuickButton.id"
              field="label"
              :fallback="editingQuickButton.label"
            />
          </div>

          <div class="row items-start no-wrap q-gutter-sm q-mt-sm">
            <q-input
              v-model="editingQuickButton.subtitle"
              class="col"
              outlined
              dense
              hide-bottom-space
              label="Untertitel"
              placeholder="Kurzer Hinweis (optional)"
              maxlength="60"
            />

            <LanguageTextEditorButton
              context="quick-button"
              :entity-id="editingQuickButton.id"
              field="subtitle"
              :fallback="editingQuickButton.subtitle"
            />
          </div>

          <q-select
            :model-value="editingQuickButton.icon"
            outlined
            dense
            label="Icon (MDI)"
            hint="MDI-Name eintragen (z. B. mdi-fire). Vorschläge sind Favoriten, zuletzt genutzt und Defaults – es gibt deutlich mehr Icons."
            :error="!iconAvailable"
            :error-message="!iconAvailable
              ? 'Dieses MDI-Icon wurde nicht gefunden. Prüfe den Namen.'
              : ''"
            :options="filteredIconOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            options-dense
            use-input
            fill-input
            input-debounce="0"
            new-value-mode="add-unique"
            @filter="filterIconOptions"
            @update:model-value="setQuickButtonIcon"
            @popup-hide="clearIconPreview"
          >
            <template #prepend>
              <q-icon :name="iconPreviewName" size="18px"/>
            </template>

            <template #append>
              <q-btn
                class="toolbar-btn"
                flat
                round
                dense
                :icon="isFavoriteIcon(iconPreviewName)
                  ? 'mdi-star'
                  : 'mdi-star-outline'"
                :color="isFavoriteIcon(iconPreviewName)
                  ? 'primary'
                  : undefined"
                :disable="!canFavoriteIcon(iconPreviewName)"
                :aria-label="isFavoriteIcon(iconPreviewName)
                  ? 'Icon aus Favoriten entfernen'
                  : canFavoriteIcon(iconPreviewName)
                    ? 'Icon als Favorit merken'
                    : 'Favoriten voll'"
                @mousedown.stop
                @click.stop="toggleFavoriteIcon(iconPreviewName)"
              >
                <q-tooltip>
                  {{ isFavoriteIcon(iconPreviewName)
                    ? 'Icon aus Favoriten entfernen'
                    : canFavoriteIcon(iconPreviewName)
                      ? 'Icon als Favorit merken'
                      : 'Favoriten voll – erst einen Stern entfernen' }}
                </q-tooltip>
              </q-btn>

              <q-btn
                class="toolbar-btn"
                flat
                round
                dense
                type="a"
                :href="MDI_LIBRARY_URL"
                target="_blank"
                rel="noopener noreferrer"
                icon="mdi-open-in-new"
                aria-label="MDI-Icon-Bibliothek öffnen"
                @mousedown.stop
                @click.stop
              >
                <q-tooltip>MDI-Icon-Bibliothek bei Pictogrammers öffnen</q-tooltip>
              </q-btn>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section avatar>
                  <q-icon :name="scope.opt.value" size="18px"/>
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                  <q-item-label caption>{{ scope.opt.value }}</q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    :icon="scope.opt.favorite
                      ? 'mdi-star'
                      : 'mdi-star-outline'"
                    :color="scope.opt.favorite ? 'primary' : undefined"
                    :disable="!canFavoriteIcon(scope.opt.value)"
                    :aria-label="scope.opt.favorite
                      ? 'Favorit entfernen'
                      : canFavoriteIcon(scope.opt.value)
                        ? 'Als Favorit merken'
                        : 'Favoriten voll'"
                    @mousedown.stop
                    @click.stop.prevent="toggleFavoriteIcon(scope.opt.value)"
                  >
                    <q-tooltip>
                      {{ scope.opt.favorite
                        ? 'Favorit entfernen'
                        : canFavoriteIcon(scope.opt.value)
                          ? 'Als Favorit merken'
                          : 'Favoriten voll – erst einen Stern entfernen' }}
                    </q-tooltip>
                  </q-btn>
                </q-item-section>
              </q-item>
            </template>

            <template #no-option>
              <q-item>
                <q-item-section class="text-grey-6">
                  Kein Vorschlag – mit Enter als eigenes Icon übernehmen.
                </q-item-section>
              </q-item>
            </template>
          </q-select>

          <div
            class="text-caption q-mt-xs"
            :class="iconLibrary.favoriteLimitReached
              ? 'text-warning'
              : 'text-grey-6'"
          >
            {{ iconLibrary.favoriteIcons.length }}/{{ iconLibrary.maxFavorites }}
            Favoriten
            <span v-if="iconLibrary.favoriteLimitReached">
              – entferne einen Stern für Platz.
            </span>
          </div>

          <q-select
            v-model="editingQuickButton.questlineId"
            outlined
            dense
            hide-bottom-space
            clearable
            label="Questline"
            :options="questlineOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            options-dense
          >
            <template #no-option>
              <q-item>
                <q-item-section class="text-grey-6">
                  Noch keine Questline angelegt
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="quickButtonEditorOpen = false"
          />

          <q-btn
            class="toolbar-btn"
            unelevated
            no-caps
            color="primary"
            label="Übernehmen"
            :disable="!editingQuickButton?.label?.trim() || !iconAvailable"
            @click="applyQuickButtonEdit"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Chat-Eintrag löschen: nur bei Einträgen mit Buchung (Statistik/XP) -->
    <q-dialog v-model="deleteEntryDialogOpen">
      <q-card class="storyline-delete-dialog">
        <q-card-section>
          <div class="text-subtitle1">Chat-Eintrag löschen?</div>

          <div class="text-caption text-grey-7">
            Dieser Eintrag gehört zu einer Buchung. Du kannst ihn nur im Chat
            entfernen – Statistik und XP bleiben dann erhalten.
          </div>
        </q-card-section>

        <q-card-actions
          align="right"
          class="storyline-delete-dialog__actions"
        >
          <q-btn
            class="toolbar-btn"
            flat
            dense
            no-caps
            label="Abbrechen"
            @click="closeDeleteDialog"
          />

          <q-btn
            class="toolbar-btn"
            flat
            dense
            no-caps
            color="negative"
            label="Weiter – inkl. Statistik & XP"
            @click="deleteEntryWithData"
          />

          <q-btn
            class="toolbar-btn"
            flat
            dense
            no-caps
            color="primary"
            label="Nur Chat-Eintrag löschen"
            @click="deleteEntryChatOnly"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Hilfe: Narrator-Dialog, rein session-only (kein Verlauf, kein Store). -->
    <q-dialog v-model="helpDialogOpen">
      <q-card class="storyline-help-dialog">
        <q-card-section class="row items-center no-wrap">
          <q-icon name="mdi-account-voice" size="20px" class="q-mr-sm"/>
          <div class="text-h6">Hilfe</div>
          <q-space/>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Hilfe schließen"
            v-close-popup
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="storyline-help-dialog__body">
          <rich-text-view :model-value="STORYLINE_HELP_HTML"/>
        </q-card-section>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {useRouter} from 'vue-router'
import {VueDraggable} from 'vue-draggable-plus'

import RichTextView from '@/components/general/RichTextView.vue'
import BarModule from '@/components/RLG/modules/BarModule.vue'
import TrackingPointsButton from '@/components/general/TrackingPointsButton.vue'
import LanguageTextEditorButton from '@/components/general/LanguageTextEditorButton.vue'
import StorylineLiveOptions from '@/components/storyline/StorylineLiveOptions.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {resolveQuestlineTrigger} from '@/data/questlines/questlineTriggers'
import {resolveQuestlineResponseTrigger} from '@/data/questlines/questlineResponseTriggers'
import {normalizeQuestlineSoundUrl} from '@/data/questlines/questlineSounds'
import {playNextSound} from '@/composables/useQuestlineAudio'
import {useQuestlineResponseActions} from '@/composables/useQuestlineResponseActions'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {
  getRewardOrigin,
  useFloatingRewards
} from '@/composables/useFloatingRewards'
import {
  ACTIVITY_MODELS,
  activityPaceMinPerKm,
  trackActivity
} from '@/services/activities/activityTracking'
import {resolveStorylineInput} from '@/services/input/storylineInput'
import {parseStorylineSubcommandDraft} from '@/services/input/storylineSubcommands'
import {rankStorylineCandidates} from '@/utils/storyline/storylineEstimate'
import {useToolSurfaceHistory} from '@/composables/useToolSurfaceHistory'
import {useQuestlineRewards} from '@/composables/useQuestlineRewards'
import {
  buildQuestlineRewardBreakdown,
  buildQuestlineRewardChips
} from '@/data/questlineRewardChips'
import {useQuestlineLabels} from '@/composables/useQuestlineLabels'
import {
  isValidNarratorImageUrl,
  normalizeNarratorImageUrl
} from '@/data/questlines/questlineNarratorModes'
import {
  STORYLINE_WELCOME_MESSAGES
} from '@/data/storyline/storylineGreeting'
import {STORYLINE_HELP_HTML} from '@/data/storyline/storylineHelp'
import {
  STORYLINE_VALUE_CATEGORIES,
  buildValuesHtml,
  valueCategoryList
} from '@/services/storyline/storylineValueReport'
import RewardValue from '@/components/rewards/RewardValue.vue'
import {
  STORYLINE_INTENTS,
  normalizeStorylineText,
  resolveStorylineIntentExact,
  storylineIntentTerms
} from '@/data/storyline/storylineIntents'
import {onStorylineEvent} from '@/data/storyline/storylineEvents'
import {
  parseStorylineTagPrefix,
  storylineTagsForCommand
} from '@/data/storyline/storylineTags'
import {useStoreIconLibrary} from '@/stores/icons/storeIconLibrary'
import {useStoreActivities} from '@/stores/activities/storeActivities'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'
import {useCharacterProfileStore} from '@/stores/profile/storeCharacterProfile'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {STORYLINE_KEEPER_QUESTLINE_SEED_ID} from '@/data/questlines/seedQuestlines'
import {
  useSkillTreeSettingsStore,
  normalizeEditorHistoryLimit
} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {buildSkillTreeCatalog, seedSkillTrees} from '@/data/skilltree/catalog'
import {useStoreConfig} from '@/stores/storeConfig'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'
import {useStoreStorylineSession} from '@/stores/storyline/storeStorylineSession'
import {useStoreStorylineKeeper} from '@/stores/storyline/storeStorylineKeeper'
import GlowIconButton from '@/components/general/GlowIconButton.vue'
import {
  MDI_LIBRARY_URL,
  isMdiIconAvailable,
  normalizeMdiIconName
} from '@/utils/iconUtils'
import {showNotification} from '@/utils/notificationHelper'
import {formatDuration} from '@/utils/timeUtils'
import {isRichTextEmpty} from '@/utils/richText'
import {readImageFileAsDataUrl} from '@/utils/imageUtils'

// Getippte Intents, die direkt eine Seite öffnen (die Schnellstart-Buttons
// starten weiterhin ihre Questline mit Antworten).
const INSTANT_INTENT_TARGETS = {
  task: {route: '/rlg', label: 'RLG'},
  workout: {route: '/builder', label: 'Workout Builder'},
  food: {route: '/nutrition', label: 'Ernährung'},
  journal: {route: '/journal', label: 'Journal'},
  stats: {route: '/statistics', label: 'Statistik'},
  focus: {route: '/focus', label: 'Focus'},
  release: {route: '/release', label: 'Release'},
  awareness: {route: '/open-awareness', label: 'Awareness'},
  questline: {route: '/questlines', label: 'Questlines'},
  profile: {route: '/profile', label: 'Profil'},
  skills: {route: '/skills', label: 'Skills'},
  skilltree: {route: '/skill-tree', label: 'Skilltree'},
  friends: {route: '/challenges?friends=1', label: 'Freunde'},
  challenges: {route: '/challenges', label: 'Challenges'},
  knowledge: {route: '/knowledge', label: 'Wissen'},
  shares: {route: '/shares', label: 'Share-Links'},
  wpm: {route: '/world-peace-map', label: 'World Peace Map'},
  home: {route: '/home', label: 'Home'},
  introduction: {route: '/introduction', label: 'Über uns'}
}

const INTENT_REPLIES = {
  wake: 'Tagesanfang erkannt. Hier könnte jetzt deine Aufwach-Routine starten: Aufwachzeit erfassen, eine erste Questline öffnen und dich in den Tag begleiten. Die Module dafür folgen.',
  sleep: 'Tagesende erkannt. Hier könnte jetzt dein Tagesabschluss starten: Schlafenszeit erfassen, den Tag reflektieren und eine Abschluss-Questline abspielen.',
  task: 'Task erkannt. Hier könnte die Storyline jetzt passende Todos oder Dailies aus dem RLG vorschlagen und auf Workout oder Ernährung verweisen. Die Anbindung folgt.',
  workout: 'Workout erkannt. Hier könnte die Storyline jetzt den Workout Builder oder den Skilltree öffnen. Die Anbindung folgt.',
  food: 'Food erkannt. Hier könnte die Storyline jetzt den Ernährungstracker öffnen. Die Anbindung folgt.',
  skills: 'Skills erkannt. Hier könnte die Storyline jetzt den Skilltree öffnen. Die Anbindung folgt.',
  help: STORYLINE_HELP_HTML
}

const ICON_OPTIONS = [
  {label: 'Erwachen', value: 'mdi-weather-sunset'},
  {label: 'Nacht / Schlaf', value: 'mdi-weather-night'},
  {label: 'Aufgabe', value: 'mdi-checkbox-marked-circle-auto-outline'},
  {label: 'Ziel', value: 'mdi-target'},
  {label: 'Training', value: 'mdi-dumbbell'},
  {label: 'Ernährung', value: 'mdi-food-apple'},
  {label: 'Skilltree', value: 'mdi-sitemap-outline'},
  {label: 'Timer', value: 'mdi-timer-outline'},
  {label: 'Notiz', value: 'mdi-note-text-outline'},
  {label: 'Herz', value: 'mdi-heart-outline'},
  {label: 'Stern', value: 'mdi-star-outline'}
]

// Autocomplete für das Icon-Feld: Favoriten, zuletzt genutzte und
// Default-Vorschläge; freie MDI-Namen bleiben erlaubt.
const filteredIconOptions = ref(ICON_OPTIONS)
const iconFilterValue = ref('')
const iconInputPreview = ref('')

const iconOptions = computed(() => {
  const favorites = iconLibrary.favoriteIcons
  const recent = iconLibrary.recentIcons
  const current = normalizeMdiIconName(editingQuickButton.value?.icon)
  const defaultsByValue = new Map(
    ICON_OPTIONS.map(option => [option.value, option])
  )
  const result = []
  const seen = new Set()

  const add = value => {
    const name = normalizeMdiIconName(value)

    if (!name || seen.has(name)) {
      return
    }

    seen.add(name)

    const known = defaultsByValue.get(name)

    result.push({
      label: known?.label ?? iconLabel(name),
      value: name,
      favorite: favorites.includes(name)
    })
  }

  favorites.forEach(add)
  recent.forEach(add)

  if (current) {
    add(current)
  }

  ICON_OPTIONS.forEach(option => add(option.value))

  return result
})

const iconPreviewName = computed(() => (
  iconInputPreview.value ||
  normalizeMdiIconName(editingQuickButton.value?.icon)
))

const iconAvailable = computed(() => (
  !iconPreviewName.value || isMdiIconAvailable(iconPreviewName.value)
))

function iconLabel(value) {
  return String(value ?? '')
    .replace(/^mdi-/, '')
    .split('-')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function resolveIconInput(value) {
  const raw = String(value ?? '').trim()

  if (!raw) {
    return ''
  }

  const byLabel = ICON_OPTIONS.find(
    option => option.label.toLowerCase() === raw.toLowerCase()
  )

  return byLabel?.value ?? normalizeMdiIconName(raw)
}

function applyIconFilter() {
  const needle = iconFilterValue.value.trim().toLowerCase()

  filteredIconOptions.value = needle
    ? iconOptions.value.filter(
      option =>
        option.label.toLowerCase().includes(needle) ||
        option.value.includes(needle)
    )
    : iconOptions.value
}

function filterIconOptions(value, update) {
  iconFilterValue.value = String(value ?? '')
  iconInputPreview.value = resolveIconInput(value)
  update(applyIconFilter)
}

function clearIconPreview() {
  iconInputPreview.value = ''
}

function setQuickButtonIcon(value) {
  if (!editingQuickButton.value) {
    return
  }

  editingQuickButton.value.icon = resolveIconInput(value)
  iconInputPreview.value = ''
  applyIconFilter()
}

function isFavoriteIcon(icon) {
  return iconLibrary.isFavorite(icon)
}

function canFavoriteIcon(icon) {
  const name = normalizeMdiIconName(icon)

  if (!name) {
    return false
  }

  return iconLibrary.isFavorite(name) || !iconLibrary.favoriteLimitReached
}

function toggleFavoriteIcon(icon) {
  const name = normalizeMdiIconName(icon)

  if (!name) {
    return
  }

  const result = iconLibrary.toggleFavorite(name)

  if (result !== 'limit') {
    applyIconFilter()
  }
}

function rememberQuickButtonIcon(icon) {
  const name = normalizeMdiIconName(icon)

  if (!name) {
    return
  }

  iconLibrary.markUsed(name)
}

const UNKNOWN_REPLY =
  'Das verstehe ich in dieser Demo noch nicht. Probiere „wake“ oder „sleep“ im Eingabefeld.'

const VIEW_MODE_OPTIONS = [
  {label: 'User (schlank)', value: 'user'},
  {label: 'Dev (detailliert)', value: 'dev'}
]

const HISTORY_MODE_OPTIONS = [
  {label: 'Seit Laden (bis Reload)', value: 'session'},
  {label: 'Behalten (auch ältere anzeigen)', value: 'persist'}
]

/*
 * Anzeigerichtung: Default 'bottom' = wie bisher, neue Nachrichten unten.
 * 'top' = neueste zuerst oben, der Verlauf schiebt sich nach unten.
 */
const HISTORY_ORDER_OPTIONS = [
  {label: 'Unten (neueste unten)', value: 'bottom'},
  {label: 'Oben (neueste zuerst)', value: 'top'}
]

const store = useStoreStoryline()
const storylineSession = useStoreStorylineSession()
const {history, quickButtons} = storeToRefs(store)
const activitiesStore = useStoreActivities()

// Persistierter Ansichtsmodus: User = nur Dialoge/Aktionen, Dev = Details.
const viewMode = computed({
  get: () => store.viewMode,
  set: value => store.setViewMode(value)
})

const historyMode = computed({
  get: () => store.historyMode,
  set: value => store.setHistoryMode(value)
})

const historyOrder = computed({
  get: () => store.historyOrder,
  set: value => store.setHistoryOrder(value)
})

// Ansicht-Select: gedimmt, solange es nicht fokussiert ist und die
// Optionsliste geschlossen ist.
const viewSelectActive = ref(false)

const showHint = computed({
  // Null/fehlend gilt bewusst als „an“.
  get: () => store.showHint !== false,
  set: value => store.setShowHint(value !== false)
})

// Settings-Akkordeon: Design offen, Narrator zugeklappt.
const designSettingsOpen = ref(true)

/*
 * Karten-Stil der Storyline-Karte: Ein Icon-Button im Zahnrad-Menü zykelt
 * durch die vorhandenen WrapperCard-Appearance-Varianten. Die Button-Farbe
 * zeigt den aktiven Stil.
 */
const CARD_STYLE_OPTIONS = [
  {label: 'Standard', appearance: 'auto', color: 'primary', icon: 'mdi-card-outline'},
  {label: 'Ohne Hintergrund', appearance: 'plain', color: 'grey-6', icon: 'mdi-card-text-outline'},
  {label: 'Rahmen', appearance: 'outline', color: 'blue-grey-5', icon: 'mdi-checkbox-blank-outline'},
  {label: 'Erhaben', appearance: 'elevated', color: 'deep-purple-4', icon: 'mdi-layers-outline'},
  {label: 'Pergament', appearance: 'parchment', color: 'brown-4', icon: 'mdi-script-text-outline'},
  {label: 'Pergament dunkel', appearance: 'parchment-dark', color: 'brown-9', icon: 'mdi-script-text-outline'}
]

const cardStyleIndex = ref(0)

const cardStyleOption = computed(
  () => CARD_STYLE_OPTIONS[cardStyleIndex.value] ?? CARD_STYLE_OPTIONS[0]
)

function cycleCardStyle() {
  cardStyleIndex.value =
    (cardStyleIndex.value + 1) % CARD_STYLE_OPTIONS.length
}
const narratorSettingsOpen = ref(false)
const narratorImageFile = ref(null)

/**
 * Lädt ein Narrator-Bild hoch: verkleinert als Data-URL (WebP) direkt in
 * `narratorImageUrl`, damit derselbe Wert wie bei einer URL gespeichert
 * wird. Fehler landen als Toast, das Feld bleibt unverändert.
 *
 * @param {File|null} file Auswahl aus dem q-file
 */
async function handleNarratorImageUpload(file) {
  if (!file) {
    return
  }

  try {
    narratorImageUrl.value = await readImageFileAsDataUrl(file, {
      maxDimension: 512,
      quality: 0.84
    })
  } catch (error) {
    showNotification(
      'negative',
      error?.message || 'Bild konnte nicht geladen werden.',
      3200
    )
  } finally {
    narratorImageFile.value = null
  }
}

const narratorName = computed({
  get: () => store.narratorName,
  set: value => store.setNarratorName(value)
})

const narratorImageUrl = computed({
  get: () => store.narratorImageUrl,
  set: value => store.setNarratorImageUrl(value)
})

const showNarratorImage = computed({
  get: () => store.showNarratorImage !== false,
  set: value => store.setShowNarratorImage(value !== false)
})

const narratorDisplayName = computed(
  () => String(narratorName.value || '').trim() || 'Narrator'
)

const narratorPreviewUrl = computed(
  () => normalizeNarratorImageUrl(narratorImageUrl.value)
)

const narratorImageError = computed(() => (
  Boolean(String(narratorImageUrl.value || '').trim()) &&
  !isValidNarratorImageUrl(narratorImageUrl.value)
))

function entryQuestline(entry) {
  const id = String(entry?.sourceQuestlineId || '').trim()

  return id ? questlinesStore.getQuestline(id) : null
}

function entryNarratorName(entry) {
  const questline = entryQuestline(entry)

  return String(questline?.narratorName || '').trim()
    || narratorDisplayName.value
}

function entryNarratorImage(entry) {
  if (!showNarratorImage.value) {
    return ''
  }

  const questline = entryQuestline(entry)
  const fallback = narratorPreviewUrl.value

  if (questline?.narratorMode === 'narrator') {
    return normalizeNarratorImageUrl(questline.narratorImageUrl) || fallback
  }

  return fallback
}

const visibleEntries = computed(
  () => history.value.filter(entry => (
    viewMode.value === 'dev' || entry.visibility !== 'dev'
  ))
)

const olderEntries = computed(
  () => visibleEntries.value.filter(
    entry => entry.sessionId !== currentSessionId
  )
)

const hasOlderEntries = computed(
  () => olderEntries.value.length > 0
)

/*
 * Ein Tag = eine Session. Die IDs der älteren Sessions in der Reihenfolge,
 * in der sie im Verlauf stehen (ältester zuerst).
 */
const olderSessionIds = computed(() => {
  const ids = []
  const seen = new Set([currentSessionId, '', null, undefined])

  for (const entry of visibleEntries.value) {
    if (seen.has(entry.sessionId)) {
      continue
    }

    seen.add(entry.sessionId)
    ids.push(entry.sessionId)
  }

  return ids
})

// 0 = nur die aktuelle Session; jeder Klick lädt genau einen weiteren Tag.
const olderDaysShown = ref(0)

const hasMoreOlderDays = computed(
  () => olderDaysShown.value < olderSessionIds.value.length
)

const visibleSessionIds = computed(() => {
  const ids = new Set([currentSessionId])

  for (const id of olderSessionIds.value.slice(-olderDaysShown.value)) {
    ids.add(id)
  }

  return ids
})

function loadOlderDay() {
  if (hasMoreOlderDays.value) {
    olderDaysShown.value += 1
  }
}

function resetOlderDays() {
  olderDaysShown.value = 0
}

const visibleHistory = computed(() => {
  const scoped = visibleEntries.value.filter(
    entry => visibleSessionIds.value.has(entry.sessionId)
  )

  // Tagesbeginn/Tagesende-Trenner für jede geladene Session.
  return withSessionSeparators(scoped)
})

const displayedHistory = computed(() => [
  ...(store.welcomeHidden
    ? []
    : STORYLINE_WELCOME_MESSAGES.map((text, index) => ({
      id: `greeting-${index}`,
      role: 'narrator',
      text,
      intent: '',
      questlineTitle: '',
      kind: 'message',
      visibility: 'user',
      options: [],
      at: null
    }))),
  ...visibleHistory.value,
  ...testEntries.value
])

/*
 * Neueste oben: Die Anzeige-Reihenfolge wird gedreht, damit neue Einträge
 * oben andocken (die Begrüßung rutscht dabei korrekt ans Ende).
 */
const displayedHistoryOrdered = computed(() => (
  historyOrder.value === 'top'
    ? [...displayedHistory.value].reverse()
    : displayedHistory.value
))

// Aktuelle Narrator-Bubble (letzter Eintrag des laufenden Questline-Runs).
const currentDialogEntryId = computed(() => {
  const runId = questlineRunner.runId
  const narrators = displayedHistory.value.filter(
    entry => (
      entry.role !== 'user' &&
      entry.kind === 'message' &&
      (!runId || entry.runId === runId)
    )
  )

  if (narrators.length) {
    return narrators[narrators.length - 1].id
  }

  const fallback = displayedHistory.value.filter(
    entry => entry.role !== 'user' && entry.kind === 'message'
  )

  return fallback.length ? fallback[fallback.length - 1].id : ''
})

/**
 * Aktionen ohne Dialog liegen an der Questline (Weg A). Sie werden in der
 * Storyline wie Block-Antworten angezeigt.
 */
const liveQuestlineActions = computed(
  () => (questlineRunner.currentQuestline?.actions ?? []).filter(
    action => String(action?.title || '').trim() !== ''
  )
)

const liveResponses = computed(() => {
  if (!questlineRunner.visible || liveOptionsHidden.value) {
    return []
  }

  return [
    ...(questlineRunner.currentBlock?.responses ?? []),
    ...liveQuestlineActions.value
  ].filter(
    response => String(response?.title || '').trim() !== ''
  )
})

const showLiveChat = computed(
  () => questlineRunner.visible
    && (
      Boolean(questlineRunner.currentBlock) ||
      liveResponses.value.length > 0
    )
)

const liveOptionsLabel = computed(() => (
  liveResponses.value.length > 0 ||
  liveSuggestions.value.length > 0 ||
  liveSuggestionsLoading.value
)
  ? 'Antwort wählen'
  : 'Fortfahren')

const questlinesStore = useStoreQuestlines()
const questlineRunner = useStoreQuestlineRunner()
const skillTreeSettings = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const workoutStore = useStoreWorkouts()
const workoutBuilder = useStoreWorkoutBuilder()
const profileStore = useCharacterProfileStore()
const sleepStore = useStoreSleep()
const storeConfig = useStoreConfig()
const rlgPagesStore = useRLGPagesStore()
const iconLibrary = useStoreIconLibrary()
const liveActions = useQuestlineResponseActions()
const keeperStore = useStoreStorylineKeeper()
const {spawn: spawnReward, spawnSkillReward, spawnLevelUp} = useFloatingRewards()
const router = useRouter()
const moduleDialog = useRLGModuleDialogStore()

// Header-Titel: Klick schaltet zwischen Storyline / Konsole / Console um
// (gerätespezifisch in hgc-config, kein Hover-Glow).
const STORYLINE_TITLE_LABELS = [
  {full: 'Storyline', short: 'Story'},
  {full: 'Konsole', short: 'Konsole'},
  {full: 'Console', short: 'Console'}
]

const storylineTitleIndex = computed(() => {
  const index = Number(storeConfig.settings.storylineTitleIndex)

  return STORYLINE_TITLE_LABELS[index] ? index : 0
})

const storylineTitle = computed(
  () => STORYLINE_TITLE_LABELS[storylineTitleIndex.value]
)

function cycleStorylineTitle() {
  storeConfig.settings.storylineTitleIndex =
    (storylineTitleIndex.value + 1) % STORYLINE_TITLE_LABELS.length
  void storeConfig.saveStore?.()
}

// Optional: RLG-Statusbalken als Karten über der Storyline (hgc-config).
const showStatusBars = computed(
  () => storeConfig.settings.showStorylineStatusBars === true
)

const statusBarModules = computed(() => (
  (rlgPagesStore.activeLayout ?? []).filter(module => module.type === 'bar')
))

// Angepinnte Befehle (hgc-config, gerätespezifisch): erscheinen oben.
const pinnedCommands = computed(() => (
  Array.isArray(storeConfig.settings.storylinePinnedCommands)
    ? storeConfig.settings.storylinePinnedCommands
    : []
))

function isCommandPinned(command) {
  return pinnedCommands.value.includes(command)
}

function toggleCommandPin(command) {
  const current = pinnedCommands.value

  storeConfig.settings.storylinePinnedCommands = current.includes(command)
    ? current.filter(item => item !== command)
    : [...current, command]

  void storeConfig.saveStore?.()
}

/**
 * Pin-Schlüssel einer Vorschlagszeile (Intent-Wert oder Subbefehl).
 *
 * @param {Object} row
 * @returns {string}
 */
function suggestionPinKey(row) {
  return String(row?.intent?.value || row?.command || row?.key || '')
}

// RLG-Button in der Titelzeile: reine Spielerei ohne Funktion.
// Pro Klick kommen 360° auf das Ziel; die Variable lebt nur in dieser
// Seiten-Instanz und startet nach einem Reload wieder bei 0.
const RLG_ROTATION_STEP = 360
const rlgRotation = ref(0)
const rlgSpinning = ref(false)
let rlgSpinTimer = null

function bumpRlgRotation() {
  rlgRotation.value += RLG_ROTATION_STEP
  rlgSpinning.value = true

  clearTimeout(rlgSpinTimer)
  rlgSpinTimer = setTimeout(() => {
    rlgSpinning.value = false
  }, 2500)
}

function spinRlg() {
  bumpRlgRotation()
}

/**
 * Hover erhöht denselben Zähler – kein Zurückdrehen beim Verlassen.
 */
function spinRlgHover() {
  bumpRlgRotation()
}

/*
 * Dialog geschlossen: Ein Keeper aus einem Seitenwechsel hat mit dem Dialog
 * nichts mehr zu tun – nur der Storyline-Route-Fall wird hier aufgeräumt.
 */
watch(
  () => moduleDialog.open,
  open => {
    if (open) {
      return
    }

    if (questlineRunner.currentQuestline?.trigger === 'storyline-route') {
      questlineRunner.close()
    }
  }
)
const {delta: liveRewardDelta} = useQuestlineRewards()
const {
  hasBack: hasSurfaceBack,
  closeLast: closeSurface
} = useToolSurfaceHistory()
const {
  quickButtonLabel,
  quickButtonSubtitle,
  questlineTitle,
  responseTitle
} = useQuestlineLabels()

// Antwortoptionen liegen als User-Nachricht im Chat (nicht im Narrator).
const liveOptionsHidden = ref(false)

/*
 * Ursprung des laufenden Questline-Satzes: 'input' = per Chat-Feld
 * gestartet (Antworten bleiben die User-Blase im Verlauf), 'quick' =
 * Schnellzugriff-Button (Antworten erscheinen im q-menu genau dieses
 * Buttons), 'auto' = alle anderen Starts (Antworten wachsen als q-menu
 * über der Schnellzugriff-Zeile hoch). pendingLiveOrigin wird vom
 * Startpfad gesetzt und im currentId-Watcher verbraucht.
 */
const liveOrigin = ref('auto')
const liveOriginButtonId = ref('')
const quickSectionRef = ref(null)
let pendingLiveOrigin = null

// Angepinnte Befehle zuerst, Reihenfolge darunter bleibt stabil.
const suggestions = computed(() => {
  const pinned = pinnedCommands.value

  return [...baseSuggestionRows.value].sort((a, b) => {
    const aPinned = pinned.includes(suggestionPinKey(a)) ? 0 : 1
    const bPinned = pinned.includes(suggestionPinKey(b)) ? 0 : 1

    return aPinned - bPinned
  })
})

const liveMenuButtonId = computed(() => (
  showLiveChat.value && liveOrigin.value === 'quick'
    ? liveOriginButtonId.value
    : ''
))

const liveMenuAutoVisible = computed(() => false)
const liveSuggestions = ref([])
const liveSuggestionsLoading = ref(false)
const liveSuggestionNotice = ref('')
let liveSuggestionToken = 0

const userDisplayName = computed(() => (
  String(profileStore.profile.name || '').trim() || 'Du'
))

const userAvatar = computed(
  () => String(profileStore.profile.avatar || '')
)

const historyRef = ref(null)
const composerRef = ref(null)

/*
 * Gezogene Höhe des Eingabe-Bereichs (null = natürliche Höhe). Der Composer
 * enthält die Toolzeile top-bündig (`justify-content: flex-start`): Sie
 * hängt am Griff und wandert mit ihm – runter bis auf die Naturhöhe
 * (Toolzeile berührt den Bildschirmrand), hoch bis der Verlauf 50 % der
 * Kartenhöhe erreicht. Der Verlauf selbst ist `flex: 1 1 auto`.
 */
const composerSize = ref(null)

const composerStyle = computed(() => (
  composerSize.value
    ? {height: `${composerSize.value}px`, flex: '0 0 auto'}
    : undefined
))

// Absolute Untergrenze, damit der Verlauf nie ganz verschwindet; die
// eigentliche Obergrenze beim Ziehen ist 50 % der Kartenhöhe.
const MIN_HISTORY_HEIGHT = 96

let composerResize = null
const resizing = ref(false)

/**
 * Natürliche (Inhalts-)Höhe des Eingabebereichs. `scrollHeight` ist dafür
 * unbrauchbar, sobald die Box per Style vergrößert wurde (sie ist nie
 * kleiner als die Box) – also Höhe kurz auf `auto` stellen, messen,
 * zurücksetzen. Läuft nur beim Start eines Zugs, nicht pro Pointermove.
 *
 * @returns {number}
 */
function naturalComposerHeight() {
  const element = composerRef.value

  if (!element) {
    return 170
  }

  const previous = element.style.height

  element.style.height = 'auto'

  const height = Math.round(element.getBoundingClientRect().height)

  element.style.height = previous

  return height || 170
}

/**
 * Natürliche Höhe des Eingabebereichs und obere Grenze, gemessen am DOM.
 * `parentElement` ist die Section – ein echtes Element, kein Komponenten-
 * Ref (dadurch funktioniert `clientHeight` hier zuverlässig).
 *
 * Unten = Inhaltshöhe: Der Griff stoppt erst, wenn die Toolzeile am
 * Bildschirmrand anstößt. Oben = 70 % Kartenhöhe: Der Eingabebereich darf
 * so weit hochgezogen werden, der Verlauf behält mindestens 30 %.
 *
 * @param {number|null} [minOverride] beim Ziehen die gemerkte Naturhöhe
 * @returns {{min: number, max: number}}
 */
function composerBounds(minOverride = null) {
  const element = composerRef.value
  const body = element?.parentElement
  const handle = body?.querySelector('.storyline__resize')
  const bodyHeight = body?.clientHeight ?? 0
  const min = minOverride ?? Math.round(element?.scrollHeight ?? 170)
  const minHistory = Math.max(MIN_HISTORY_HEIGHT, Math.round(bodyHeight * 0.3))

  return {
    min,
    max: Math.max(min, bodyHeight - minHistory - (handle?.offsetHeight ?? 24))
  }
}

/**
 * Begrenzt die gezogene Höhe: nie unter die eigenen Inhalte, nie so hoch,
 * dass der Verlauf unter 50 % der Kartenhöhe fällt.
 *
 * @param {number} value gewünschte Höhe in px
 * @param {number|null} [minOverride] beim Ziehen die gemerkte Naturhöhe
 * @returns {number}
 */
function clampComposerSize(value, minOverride = null) {
  const {min, max} = composerBounds(minOverride)

  return Math.min(Math.max(value, min), max)
}

function startComposerResize(event) {
  const element = composerRef.value

  if (!element) {
    return
  }

  composerResize = {
    startY: event.clientY,
    startHeight: element.getBoundingClientRect().height,
    // Naturhöhe JETZT messen – solange die Box noch nicht überhöht ist,
    // gibt sie die untere Grenze (Toolzeile am Bildschirmrand) her.
    min: naturalComposerHeight()
  }
  resizing.value = true

  // Während des Ziehens darf kein Text markiert werden.
  document.body.style.userSelect = 'none'

  window.addEventListener('pointermove', onComposerResize)
  window.addEventListener('pointerup', stopComposerResize)
  window.addEventListener('pointercancel', stopComposerResize)
}

function onComposerResize(event) {
  if (!composerResize) {
    return
  }

  // Griff nach unten => Eingabe wird kleiner (min = Naturhöhe, Toolzeile
  // berührt dann den Bildschirmrand). Griff nach oben => Eingabe wächst,
  // bis der Verlauf 50 % der Kartenhöhe erreicht.
  composerSize.value = clampComposerSize(
    composerResize.startHeight - (event.clientY - composerResize.startY),
    composerResize.min
  )
}

function stopComposerResize() {
  const didDrag = composerResize !== null && composerSize.value !== null

  composerResize = null
  resizing.value = false
  document.body.style.userSelect = ''

  window.removeEventListener('pointermove', onComposerResize)
  window.removeEventListener('pointerup', stopComposerResize)
  window.removeEventListener('pointercancel', stopComposerResize)

  if (didDrag) {
    commitComposerSize()
  }
}

/**
 * Speichert die gezogene Höhe in `hgc-config`. Der Config-Store ist bewusst
 * nicht im Sync – der Wert gilt dadurch pro Gerät. Geschrieben wird nur beim
 * Loslassen (wie der Musik-Trenner), nicht bei jedem Pointermove.
 */
function commitComposerSize() {
  const value = composerSize.value ?? 0

  if (storeConfig.settings.storylineComposerHeight !== value) {
    storeConfig.settings.storylineComposerHeight = value
    storeConfig.saveStore()
  }
}

/** Doppelklick: natürliche Höhe wiederherstellen. */
function resetComposerSize() {
  composerSize.value = null
  commitComposerSize()
}

/** Nach Fenster-/Rotationswechsel die gezogene Höhe neu begrenzen. */
function handleResizeClamp() {
  if (composerSize.value) {
    composerSize.value = clampComposerSize(composerSize.value)
  }
}

// Externe Änderungen (z. B. Reset über die Settings) live übernehmen.
watch(
  () => storeConfig.settings.storylineComposerHeight,
  (next) => {
    if (!composerRef.value) {
      return
    }

    const value = Number(next)
    const applied = value > 0 ? clampComposerSize(value) : null

    if (applied !== composerSize.value) {
      composerSize.value = applied
    }
  }
)
const messageInputRef = ref(null)
const sendButtonRef = ref(null)
const message = ref('')
// Undo/Redo fürs Chat-Eingabefeld: nur im Speicher, Schrittzahl aus den
// Settings (`editorHistoryLimit`, 1–100, im Sync). Tipp-Bursts werden
// 500 ms zusammengefasst.
const COMPOSER_HISTORY_GROUP_MS = 500
function composerHistoryLimit() {
  return normalizeEditorHistoryLimit(skillTreeSettings.editorHistoryLimit)
}
const composerUndoStack = []
const composerRedoStack = []
let composerGroupBase = null
let composerGroupTimer = null
const suggestionsOpen = ref(false)
// Löschen eines Chat-Eintrags mit Buchung (Drei-Wege-Dialog).
const deleteEntryDialogOpen = ref(false)
const entryToDelete = ref(null)
// Breite des Vorschlagsmenüs = Breite des Eingabefelds (nie breiter).
const suggestionsWidth = ref(0)

/**
 * Misst die aktuelle Breite des Chat-Eingabefelds für das Menü.
 */
function measureSuggestionsWidth() {
  const rect = messageInputRef.value?.$el?.getBoundingClientRect?.()

  if (rect?.width) {
    suggestionsWidth.value = Math.round(rect.width)
  }
}

watch(suggestionsOpen, open => {
  if (open) {
    measureSuggestionsWidth()
  }
})
const inputError = ref(false)

// Jede Öffnung der Storyline ist eine eigene Session. Ältere Einträge
// bleiben im Store, werden aber erst über den Archiv-Button eingeblendet.
const currentSessionId = store.sessionId

/*
 * Test-Befehle („test xp 120", „test mastery 80", „test level up"):
 * Diese Einträge leben NUR in dieser Seiten-Instanz. Kein Store, kein Sync,
 * kein Backup – mit Reload sind sie weg. Löschen über das X am Eintrag.
 */
const TEST_REWARD_PATTERN = /^test\s+(xp|mastery)\s+(\d{1,7})$/i
const TEST_LEVEL_PATTERN = /^test\s+level\s*up!?$/i

// Köpfe, die „Werte" meinen: allein = Übersicht, mit Wort dahinter = der
// jeweilige Abschnitt (wie `value: xxx`).
const VALUE_OVERVIEW_HEADS = new Set(['wert', 'werte', 'value', 'values'])

// Kurz-Synonyme, die direkt in einen Abschnitt springen.
const VALUE_DIRECT_SECTIONS = Object.freeze({
  xp: 'xp',
  mastery: 'mastery',
  'level up': 'level',
  levelup: 'level'
})

const testEntries = ref([])

function pushTestEntry({testKind, amount = 0, level = 0}) {
  testEntries.value = [
    ...testEntries.value,
    {
      id: `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'test-reward',
      testKind,
      amount,
      level,
      at: Date.now(),
      role: 'narrator'
    }
  ]
}

function removeTestEntry(entry) {
  testEntries.value = testEntries.value.filter(item => item.id !== entry.id)
}

function testRewardTitle(entry) {
  if (entry.testKind === 'xp') return 'XP (Test)'
  if (entry.testKind === 'mastery') return 'Mastery (Test)'

  return 'Level-Up (Test)'
}

function testRewardIcon(entry) {
  if (entry.testKind === 'xp') return 'mdi-star-four-points'
  if (entry.testKind === 'mastery') return 'mdi-dumbbell'

  return 'mdi-arrow-up-bold'
}

/**
 * Erkennt Test-Befehle und spielt nur die Animation ab.
 *
 * @param {string} raw Roheingabe
 * @returns {boolean} true, wenn der Befehl behandelt wurde
 */
function handleTestCommand(raw) {  const reward = raw.match(TEST_REWARD_PATTERN)

  if (reward) {
    const testKind = reward[1].toLowerCase()
    const amount = Math.max(1, Math.min(999999, Number(reward[2]) || 0))

    pushTestEntry({testKind, amount})
    spawnSkillReward({type: testKind, amount, track: false})

    return true
  }

  if (TEST_LEVEL_PATTERN.test(raw)) {
    const from = Math.floor(Math.random() * 14) + 1
    const to = from + Math.floor(Math.random() * 2) + 1

    pushTestEntry({testKind: 'level', level: to})
    spawnLevelUp({from, to, track: false})

    return true
  }

  return false
}

/**
 * „werte"/"values" und die Kurz-Synonyme „xp", „mastery", „level up".
 *
 * @param {string} raw Roheingabe
 * @returns {Promise<boolean>} true, wenn behandelt
 */
async function handleValuesAlias(raw) {
  const parts = raw.trim().split(/\s+/)
  const head = (parts[0] || '').toLowerCase()
  const rest = parts.slice(1).join(' ').trim()

  let category

  if (VALUE_OVERVIEW_HEADS.has(head)) {
    // „wert"/"values" allein = Übersicht; mit Wort dahinter = Abschnitt.
    category = rest
  } else {
    const direct = VALUE_DIRECT_SECTIONS[raw.toLowerCase().trim()]

    if (direct === undefined) {
      return false
    }

    category = direct
  }

  // Dieselben Stores wie beim `value:`-Subbefehl laden (idempotent).
  await skillTreeSettings.loadStore?.()
  await sleepStore.loadStore().catch(() => {})

  const html = buildValuesHtml(category)

  appendEntry('user', raw, 'values', '', {visibility: 'dev'})

  if (!html) {
    appendEntry(
      'narrator',
      `Kein Wert „${category}" gefunden. Verfügbar: ${valueCategoryList()}.`
    )

    return true
  }

  appendEntry('narrator', html, '', '', {rich: true})

  return true
}

// region REVEAL ANIMATION
// Nachrichten erscheinen nacheinander (von oben nach unten). Neue Einträge
// werden zunächst unsichtbar gerendert und bekommen dann gestaffelt ihre
// Fade-in-Animation; alte/Bestands-Einträge bleiben sofort sichtbar.
const REVEAL_STEP_MS = 90
const REVEAL_BATCH_MAX = 8

const revealStates = ref({})
let revealCursorAt = 0
let historyRevealReady = false

function markRevealedImmediately(ids) {
  if (!ids.length) {
    return
  }

  const next = {...revealStates.value}

  for (const id of ids) {
    next[id] = {mode: 'immediate'}
  }

  revealStates.value = next
}

function scheduleReveal(id) {
  if (!id || revealStates.value[id]) {
    return
  }

  const now = Date.now()
  const start = Math.max(now + 10, revealCursorAt)
  const delay = Math.max(0, start - now)

  revealCursorAt = start + REVEAL_STEP_MS
  revealStates.value = {
    ...revealStates.value,
    [id]: {mode: 'reveal', delay}
  }
}

function revealClass(id) {
  const state = revealStates.value[id]

  if (!state) {
    return 'storyline__reveal-pending'
  }

  return state.mode === 'reveal' ? 'storyline__reveal' : ''
}

function revealStyle(id) {
  const state = revealStates.value[id]

  return state?.mode === 'reveal'
    ? {'--storyline-reveal-delay': `${state.delay}ms`}
    : {}
}

const displayedIds = computed(
  () => displayedHistory.value.map(entry => entry.id)
)

const liveOptionsRevealId = computed(() => {
  if (!showLiveChat.value) {
    return ''
  }

  return `live-options:${questlineRunner.runId || ''}:` +
    `${questlineRunner.currentBlock?.id || ''}`
})

async function revealAllImmediately() {
  await nextTick()
  markRevealedImmediately(displayedIds.value)
}

async function scheduleLiveOptionsReveal() {
  await nextTick()

  if (!historyRevealReady || !showLiveChat.value) {
    return
  }

  scheduleReveal(liveOptionsRevealId.value)
}

// Begrüßung sofort zeigen; geladene Bestands-Nachrichten ebenfalls.
markRevealedImmediately(displayedIds.value)

watch(
  displayedIds,
  ids => {
    const unknown = ids.filter(id => !revealStates.value[id])

    if (!unknown.length) {
      return
    }

    if (!historyRevealReady || unknown.length > REVEAL_BATCH_MAX) {
      markRevealedImmediately(unknown)

      return
    }

    for (const id of unknown) {
      scheduleReveal(id)
    }
  },
  {flush: 'post'}
)

watch(
  liveOptionsRevealId,
  () => scheduleLiveOptionsReveal(),
  {flush: 'post'}
)

watch(olderDaysShown, revealAllImmediately)
watch(viewMode, revealAllImmediately)
// endregion REVEAL ANIMATION

const quickSettingsOpen = ref(false)
const quickButtonEditorOpen = ref(false)
const quickButtonDraft = ref([])
const editingQuickButton = ref(null)

const questlineOptions = computed(
  () => questlinesStore.questlines.map(questline => ({
    label: questlineTitle(questline),
    value: questline.id
  }))
)

/*
 * Vorschläge fürs Eingabefeld = dieselbe Befehlsliste wie das Menü:
 * Intents plus die Aktivitäts-Verben ohne eigenen Intent. Leeres Feld
 * zeigt alles; Tippen filtert über Wert, Label und Synonyme.
 */
const ACTIVITY_SUGGESTION_INTENTS = [
  {
    value: 'cycle',
    label: 'Rad',
    icon: 'mdi-bike',
    description: 'Rad tracken – z. B. „cycle 30 min“ oder „bike 10 km“.',
    synonyms: ['rad', 'fahrrad', 'bike']
  },
  {
    value: 'jog',
    label: 'Jog',
    icon: 'mdi-run-fast',
    description: 'Joggen tracken – z. B. „jog 40 min“.',
    synonyms: ['joggen', 'laufen', 'run']
  },
  {
    value: 'sprint',
    label: 'Sprint',
    icon: 'mdi-flash',
    description: 'Sprint tracken – z. B. „sprint 8 km“.',
    synonyms: ['sprinte', 'spurt']
  },
  {
    value: 'driving',
    label: 'Autofahren',
    icon: 'mdi-car',
    description: 'Autofahren tracken – z. B. „driving 45 min“ (low impact).',
    synonyms: ['auto', 'car', 'pkw', 'autofahrt']
  },
  {
    value: 'train',
    label: 'Zug',
    icon: 'mdi-train',
    description: 'Zugfahrt tracken – z. B. „train 90 min“ (low impact).',
    synonyms: ['zug', 'bahn', 'ice']
  }
]

const SUGGESTION_POOL = [...STORYLINE_INTENTS, ...ACTIVITY_SUGGESTION_INTENTS]

const ACTIVITY_COMMAND_VALUES = new Set([
  'walk', 'cycle', 'jog', 'sprint', 'driving', 'train'
])

// ---------------------------------------------------------------------------
// Vorschlagsdaten (Subbefehle)
// ---------------------------------------------------------------------------

const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettings.customSkillTrees,
  skillTreeTitles: skillTreeSettings.skillTreeTitles,
  skillTreeOrder: skillTreeSettings.skillTreeOrder,
  removedSeedTrees: skillTreeSettings.removedSeedTrees ?? [],
}))

const skillTreeChoices = computed(() => Object.entries(skillTreeCatalog.value).map(
  ([id, tree]) => ({id, label: String(tree?.title || id)})
))

/**
 * Skill-Knoten eines Trees: gespeicherte Fassung, sonst der Seed.
 *
 * @param {string} treeId
 * @returns {Array<Object>}
 */
function skillNodesForTree(treeId) {
  const saved = skillTreeStore.getSkillTree(treeId)
  const nodes = Array.isArray(saved?.nodes) && saved.nodes.length
    ? saved.nodes
    : (seedSkillTrees[treeId]?.skills ?? [])

  return Array.isArray(nodes) ? nodes : []
}

const storylineSkillChoices = computed(() => {
  const items = []

  for (const [treeId, tree] of Object.entries(skillTreeCatalog.value)) {
    for (const node of skillNodesForTree(treeId)) {
      const label = String(node?.title || '').trim()

      if (!label) {
        continue
      }

      items.push({
        id: node.id,
        treeId,
        label,
        treeLabel: String(tree?.title || treeId)
      })
    }
  }

  return items
})

const storylineWorkoutChoices = computed(() => workoutStore.workouts
  .map(workout => ({id: workout.id, label: String(workout.name || '').trim()}))
  .filter(item => item.label))

const storylineValueChoices = computed(() => STORYLINE_VALUE_CATEGORIES.map(
  category => ({
    value: category.value,
    label: category.label,
    icon: category.icon,
    description: category.synonyms.slice(0, 3).join(' · ')
  })
))

/** Subbefehl-Entwurf im Feld – auch bei noch leerem Argument. */
const subcommandDraft = computed(
  () => parseStorylineSubcommandDraft(message.value)
)

/** Tag-Entwurf im Feld (erster Wort = Tag-Filter). */
const tagDraft = computed(() => parseStorylineTagPrefix(message.value))

const SUBCOMMAND_SUGGESTION_META = {
  skilltree: {icon: 'mdi-file-tree', description: 'Skilltree'},
  skill: {icon: 'mdi-sitemap-outline', description: 'Skill'},
  workout: {icon: 'mdi-dumbbell', description: 'Workout-Template'},
  value: {icon: 'mdi-tune-variant', description: 'XP-/Mastery-Regeln'}
}

const INTENT_SUGGESTION_ROWS = SUGGESTION_POOL.map(intent => ({
  key: `intent:${intent.value}`,
  kind: 'intent',
  intent,
  icon: intent.icon,
  label: intent.label,
  description: intent.description,
  searchTerms: storylineIntentTerms(intent),
  // Exakte Befehle gewinnen Ties gegen Präfix-Zeilen (skill → skills, nicht
  // „skill: ").
  rankBoost: 1,
  insert: ACTIVITY_COMMAND_VALUES.has(intent.value)
    ? `${intent.value} `
    : intent.value
}))

/*
 * Subbefehle als eigene Befehle in der Eingabeliste. Auswahl setzt nur das
 * Präfix (z. B. `skilltree: `) ins Feld; danach erscheinen die passenden
 * Tree-/Skill-/Workout-Treffer als Vorschläge.
 */
const SUBCOMMAND_SUGGESTION_ROWS = [
  {
    key: 'prefix:skilltree',
    kind: 'prefix',
    icon: 'mdi-file-tree',
    label: 'Skilltree: <Name>',
    description: 'Tree direkt öffnen – z. B. „skilltree: strength" (auch skilltrees:).',
    searchTerms: ['skilltree', 'skill tree', 'skillbaum', 'tree', 'skilltree:'],
    insert: 'skilltree: '
  },
  {
    key: 'prefix:skill',
    kind: 'prefix',
    icon: 'mdi-sitemap-outline',
    label: 'Skill: <Name>',
    description: 'Skill im Fokus öffnen – z. B. „skill: push-ups" (auch skills:).',
    searchTerms: ['skill', 'skills', 'übung', 'uebung', 'skill:'],
    insert: 'skill: '
  },
  {
    key: 'prefix:value',
    kind: 'prefix',
    icon: 'mdi-tune-variant',
    label: 'Value: <Bereich>',
    description: 'Punkte-Regeln anzeigen – z. B. „value: xp" oder „value: level".',
    searchTerms: ['value', 'values', 'werte', 'regeln', 'value:'],
    insert: 'value: '
  }
]

// Tag-Filter: Befehlsschlüssel → vorhandene Vorschlagszeile.
const TAG_SUGGESTION_ROWS = new Map(
  [...INTENT_SUGGESTION_ROWS, ...SUBCOMMAND_SUGGESTION_ROWS]
    .map(row => [String(row.insert).trim(), row])
)

/**
 * Baut die Vorschlagszeilen eines Tags (inkl. fester Zusatzbefehle).
 *
 * @param {Object} tag Eintrag aus `STORYLINE_TAGS`
 * @returns {Array<Object>}
 */
function tagSuggestionRows(tag) {
  const rows = []

  for (const key of tag.commands ?? []) {
    const row = TAG_SUGGESTION_ROWS.get(key)

    if (row) {
      rows.push(row)
    }
  }

  for (const extra of tag.extras ?? []) {
    rows.push({
      key: `tag-extra:${extra.insert}`,
      kind: 'subcommand',
      icon: extra.icon ?? 'mdi-console-line',
      label: extra.label,
      description: extra.description,
      searchTerms: [extra.label, extra.insert, ...(extra.searchTerms ?? [])],
      insert: extra.insert
    })
  }

  return rows
}

function subcommandRowsFor(draft) {
  const meta = SUBCOMMAND_SUGGESTION_META[draft.type]
  const isValue = draft.type === 'value'
  const pool = draft.type === 'skilltree'
    ? skillTreeChoices.value
    : draft.type === 'skill'
      ? storylineSkillChoices.value
      : isValue
        ? storylineValueChoices.value
        : storylineWorkoutChoices.value

  const ranked = draft.query
    ? rankStorylineCandidates(
      pool,
      draft.query,
      item => [item.label, item.id, item.treeLabel, item.value],
      8
    )
    : pool.slice(0, 8)

  return ranked.map(item => ({
    key: `${draft.type}:${item.id ?? item.value ?? item.label}`,
    kind: 'subcommand',
    type: draft.type,
    icon: item.icon ?? meta.icon,
    label: item.label,
    description: item.treeLabel
      ? `${meta.description} · ${item.treeLabel}`
      : meta.description,
    searchTerms: [item.label, item.id, item.treeLabel, item.value].filter(Boolean),
    insert: isValue ? item.value : item.label
  }))
}

/*
 * Vorschläge: bei aktivem Subbefehl aus Tree-/Skill-/Workout-Daten, sonst
 * aus den Intents. Der erste Eintrag ist immer der beste Estimate und wird
 * per Tab übernommen.
 */
const baseSuggestionRows = computed(() => {
  const tag = tagDraft.value

  if (tag) {
    // Subbefehl hinter dem Tag (`movement skilltree: str`) hat Vorrang.
    const taggedSubcommand = parseStorylineSubcommandDraft(tag.rest)

    if (taggedSubcommand) {
      return subcommandRowsFor(taggedSubcommand)
    }

    const rows = tagSuggestionRows(tag.tag)

    return tag.rest
      ? rankStorylineCandidates(
        rows,
        tag.rest,
        row => row.searchTerms,
        12
      )
      : rows
  }

  const draft = subcommandDraft.value

  if (draft) {
    return subcommandRowsFor(draft)
  }

  const query = message.value.trim()

  if (!query) {
    return [...INTENT_SUGGESTION_ROWS, ...SUBCOMMAND_SUGGESTION_ROWS]
  }

  return rankStorylineCandidates(
    [...SUBCOMMAND_SUGGESTION_ROWS, ...INTENT_SUGGESTION_ROWS],
    query,
    row => row.searchTerms,
    12
  )
})

const canSend = computed(
  () => resolveStorylineInput(message.value)?.sendable === true
)

const expandedRewardIds = ref(new Set())

function hasRewardDetails(entry) {
  const breakdown = entry?.rewards?.breakdown

  return Boolean(
    entry?.rewardsSources?.length ||
    breakdown?.xp?.length ||
    breakdown?.mastery?.length
  )
}

/** Alle Chips außer XP/Mastery (die stehen groß als RewardValue) und Level
 *  (dafür gibt es die eigene Level-Up-Karte). */
function rewardExtraChips(entry) {
  return buildQuestlineRewardChips(entry?.rewards)
    .filter(chip => !['xp', 'mastery', 'level'].includes(chip.key))
}

/** Titel-Icon der Reward-Karte: Ausflug = Pfad, Questline = Trophy. */
function rewardTitleIcon(entry) {
  if (entry?.rewardsIcon) {
    return entry.rewardsIcon
  }

  return entry?.rewardsVariant === 'trip'
    ? 'mdi-map-marker-path'
    : 'mdi-trophy-outline'
}

function isRewardExpanded(id) {
  return expandedRewardIds.value.has(id)
}

function toggleRewardDetails(id) {
  const next = new Set(expandedRewardIds.value)

  if (next.has(id)) {
    next.delete(id)
  } else {
    next.add(id)
  }

  expandedRewardIds.value = next
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

/**
 * Storyline füllt exakt den sichtbaren Bereich unter dem App-Header.
 * Kein Seiten-Scrollbalken; gescrollt wird nur im Verlauf.
 */
function pageStyle(offset) {
  /*
   * Mobile (Android/iOS): `innerHeight` enthält je nach Zustand die
   * Browser-Leiste, dadurch wurde die Seite unten abgeschnitten. `dvh`
   * folgt dem sichtbaren Viewport.
   */
  return {
    height: `calc(100dvh - ${offset}px)`,
    minHeight: `calc(100dvh - ${offset}px)`
  }
}

function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatReviewNumber(value) {
  return Math.max(0, Math.round(Number(value) || 0)).toLocaleString('de-DE')
}

function reviewGoalsLabel(review) {
  const total = Math.max(0, Math.round(Number(review?.goalsTotal) || 0))

  if (total <= 0) {
    return 'Noch keine Ziele'
  }

  const done = Math.min(total, Math.max(0, Math.round(Number(review?.goalsDone) || 0)))

  return `${done} / ${total}`
}

function reviewSleepLabel(review) {
  const minutes = Math.max(0, Math.round(Number(review?.sleepMinutes) || 0))

  return minutes > 0 ? formatDuration(minutes * 60) : '—'
}

function reviewDetails(review) {
  const parts = []
  const dailiesTotal = Math.max(0, Math.round(Number(review?.dailiesTotal) || 0))
  const questsTotal = Math.max(0, Math.round(Number(review?.questsTotal) || 0))

  if (dailiesTotal > 0) {
    parts.push(`Dailies ${Math.min(dailiesTotal, Math.max(0, Math.round(Number(review?.dailiesDone) || 0)))} / ${dailiesTotal}`)
  }

  if (questsTotal > 0) {
    parts.push(`Quests ${Math.min(questsTotal, Math.max(0, Math.round(Number(review?.questsDone) || 0)))} / ${questsTotal}`)
  }

  return parts.join(' · ')
}

function reviewSummary(review) {
  const total = Math.max(0, Math.round(Number(review?.goalsTotal) || 0))
  const done = Math.min(total, Math.max(0, Math.round(Number(review?.goalsDone) || 0)))

  if (total > 0 && done === total) {
    return 'Alle Tagesziele erledigt – stark!'
  }

  if (total > 0) {
    return `Du hast heute ${done} von ${total} Tageszielen erledigt.`
  }

  return 'Heute sind noch keine Tagesziele erledigt.'
}

/**
 * Datum des Tages-Trenners (nur Datum, ohne Uhrzeit).
 *
 * @param {Object} entry Session-Eintrag
 * @returns {string} z. B. „29.11.2026" oder „Datum"
 */
function dayLabel(entry) {
  const stamp = entry?.sessionStartAt

  if (!stamp) {
    return 'Datum'
  }

  const date = new Date(stamp)

  if (Number.isNaN(date.getTime())) {
    return 'Datum'
  }

  return date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

/**
 * Dev-Modus: zwischen zwei Sessions eine gestrichelte Linie mit Ende/Anfang.
 * Die Einträge bleiben unverändert; der Trenner ist nur ein Render-Objekt.
 */
function withSessionSeparators(entries) {
  const result = []
  let previousSessionId = null
  let previousAt = null

  for (const entry of entries) {
    if (
      previousSessionId === null ||
      entry.sessionId !== previousSessionId
    ) {
      result.push({
        id: `session-${entry.id}`,
        kind: 'session',
        sessionEndAt: previousSessionId === null ? null : previousAt,
        sessionStartAt: entry.at,
        at: entry.at
      })
    }

    result.push(entry)
    previousSessionId = entry.sessionId
    previousAt = entry.at
  }

  return result
}

/**
 * Holt die Ausflug-Summary ab (leert den Store immer) und hängt sie einmalig
 * als Reward-Karte an den Verlauf.
 */
function consumeTripSummary() {
  const summary = storylineSession.consumeSummary()

  if (!summary?.hasAny) {
    return
  }

  appendEntry('narrator', '', '', '', {
    kind: 'rewards',
    rewards: {
      xp: summary.xp,
      mastery: summary.mastery
    },
    rewardsIcon: 'mdi-map-marker-path',
    rewardsTitle: 'Unterwegs gesammelt',
    rewardsVariant: 'trip',
    rewardsSources: (summary.sources ?? []).slice(0, 4)
  })
}

function appendEntry(
  role,
  text,
  intent = '',
  questlineTitle = '',
  extra = {}
) {
  return store.addEntry({
    role,
    text,
    intent,
    questlineTitle,
    sessionId: currentSessionId,
    ...extra
  })
}

function resetLiveSuggestions() {
  liveSuggestionToken += 1
  liveSuggestions.value = []
  liveSuggestionsLoading.value = false
  liveSuggestionNotice.value = ''
}

function resetLiveOptions() {
  resetLiveSuggestions()
  liveOptionsHidden.value = false
}

function playCurrentNextSound() {
  playNextSound(
    normalizeQuestlineSoundUrl(questlineRunner.currentQuestline?.nextSound),
    storeConfig.settings.questlineSoundVolume
  )
}

function goLiveNext() {
  playCurrentNextSound()
  questlineRunner.next()
}

function goLiveBack() {
  // Verlauf-artig: zuerst die zuletzt geöffnete Tool-Fläche schließen.
  if (closeSurface()) {
    return
  }

  questlineRunner.previous()
}

/**
 * Hängt die Mini-Zusammenfassung des laufenden Laufs einmalig an den
 * Verlauf (zentrierte Chat-Blase) – typischerweise beim Zurückkommen aus
 * einem Tool. Bereits vorhandene Einträge pro `runId` verhindern Duplikate.
 */
function maybeAppendQuestlineSummary() {
  if (questlineRunner.currentQuestline?.trigger === 'storyline-route') {
    return
  }

  const runId = questlineRunner.runId
  const value = liveRewardDelta.value

  if (!runId || !value?.hasAny) {
    return
  }

  const exists = history.value.some(entry => (
    entry.kind === 'rewards' &&
    entry.runId === runId
  ))

  if (exists) {
    return
  }

  appendEntry(
    'narrator',
    '',
    '',
    questlineTitle(questlineRunner.currentQuestline),
    {
      kind: 'rewards',
      runId,
      rewardsIcon: 'mdi-trophy-outline',
      rewards: {
        ...value,
        breakdown: buildQuestlineRewardBreakdown(value)
      }
    }
  )
}

async function handleLiveResponse(response) {
  const currentTitle = questlineTitle(questlineRunner.currentQuestline)
  const isSuggestion = response.trigger === 'suggest-skills'
    || response.trigger === 'suggest-workouts'

  liveOptionsHidden.value = true

  if (isSuggestion) {
    resetLiveSuggestions()

    const token = liveSuggestionToken

    liveSuggestionsLoading.value = true

    const result = await liveActions.runResponse(response, {
      questlineTitle: currentTitle
    })

    if (token !== liveSuggestionToken) {
      return
    }

    liveSuggestionsLoading.value = false
    liveSuggestions.value = result.suggestions ?? []
    liveSuggestionNotice.value = result.notice || ''

    return
  }

  const result = await liveActions.runResponse(response, {
    questlineTitle: currentTitle
  })

  if (result.action === 'none') {
    // Nicht ausführbar (z. B. falscher Schlaf-Zustand): Optionen bleiben
    // sichtbar, damit der User eine andere Antwort wählen kann.
    liveOptionsHidden.value = false

    return
  }

  if (result.action === 'next') {
    goLiveNext()

    return
  }

  if (result.action === 'close') {
    questlineRunner.close()

    return
  }

  // Reine Aktions-Questline: Nach einer ausgeführten Aktion bleiben die
  // Buttons stehen, damit man direkt die nächste Aktion wählen kann.
  if (!questlineRunner.currentBlock) {
    liveOptionsHidden.value = false
  }
}

function handleLiveSuggestion(suggestion) {
  const currentTitle = questlineTitle(questlineRunner.currentQuestline)
  const runId = questlineRunner.runId || ''
  const sourceQuestlineId = questlineRunner.currentId || ''

  questlineRunner.markRunUsed()
  resetLiveSuggestions()
  liveActions.handleSuggestion(suggestion, {
    questlineTitle: currentTitle,
    runId,
    sourceQuestlineId
  })
}

function responseTargetLabel(response) {
  return liveActions.responseTargetLabel(response)
}

function responseOptionDetail(response) {
  const trigger = resolveQuestlineResponseTrigger(response?.trigger)
  const target = responseTargetLabel(response)

  return target ? `${trigger.label} · ${target}` : trigger.label
}

// Verlauf aus dem Questline-Runner: Start (Dev), pro Block eine Nachricht
// (User) und die Antwortmöglichkeiten (Dev). Doppelte Block-IDs werden pro
// Lauf ignoriert; ein Neustart derselben Questline loggt wieder.
const loggedBlockKeys = new Set()
let loggedQuestlineId = ''
let unsubscribeStorylineEvents = null

function logQuestlineStart(questline) {
  if (!questline || questline.trigger === 'storyline-route') {
    return
  }

  const trigger = resolveQuestlineTrigger(questline.trigger)
  const title = questlineTitle(questline)

  appendEntry(
    'narrator',
    `Questline „${title}“ gestartet · Trigger: ${trigger.label}`,
    '',
    title,
    {
      kind: 'start',
      visibility: 'dev',
      sourceQuestlineId: questline.id,
      runId: questlineRunner.runId || ''
    }
  )
}

function logQuestlineBlock(questline, block) {
  if (!questline || !block || questline.trigger === 'storyline-route') {
    return
  }

  const title = questlineTitle(questline)
  const key = `${questline.id}:${block.id}`

  if (loggedBlockKeys.has(key)) {
    return
  }

  loggedBlockKeys.add(key)

  appendEntry('narrator', block.text, '', title, {
    sourceQuestlineId: questline.id,
    sourceBlockId: block.id,
    runId: questlineRunner.runId || ''
  })

  const responses = (block.responses ?? []).filter(
    response => String(response?.title || '').trim() !== ''
  )

  if (responses.length) {
    appendEntry(
      'narrator',
      'Antwortmöglichkeiten',
      '',
      title,
      {
        kind: 'options',
        visibility: 'dev',
        sourceQuestlineId: questline.id,
        sourceBlockId: block.id,
        runId: questlineRunner.runId || '',
        options: responses.map(response => ({
          title: responseTitle(response),
          detail: responseOptionDetail(response)
        }))
      }
    )
  }
}

function syncQuestlineHistory() {
  const questline = questlineRunner.currentQuestline
  const block = questlineRunner.currentBlock

  if (!questline || !block) {
    return
  }

  // Der Storyline Keeper ist ein Seiten-Fallback und gehört nicht in den Chat.
  if (questline.trigger === 'storyline-route') {
    return
  }

  if (loggedQuestlineId !== questline.id) {
    loggedQuestlineId = questline.id
    logQuestlineStart(questline)
  }

  logQuestlineBlock(questline, block)
}

/**
 * Klick auf eine Ereigniszeile: Sprung zum damals geöffneten Ziel
 * (Seite, RLG-Modul oder Questline).
 *
 * @param {Object} entry Storyline-Eintrag mit `target`
 */
function openActionTarget(entry) {
  const target = entry?.target

  if (!target) {
    return
  }

  if (target.route) {
    if (router.currentRoute.value.path !== target.route) {
      armKeeper(target.route)
    }

    router.push(target.route)

    return
  }

  if (target.moduleType) {
    moduleDialog.openModule({
      moduleType: target.moduleType,
      moduleId: target.moduleId || ''
    })

    // Bewusst KEIN Keeper: Der Dialog liegt über der Storyline, der Nutzer
    // ist weiterhin auf dieser Seite.
    return
  }

  if (target.questlineId) {
    questlineRunner.openQuestlineNow(target.questlineId)

    return
  }

  if (target.ui) {
    liveActions.openUiTarget(target.ui)
  }
}

function handleStorylineEvent(event) {
  if (event?.type !== 'response') {
    return
  }

  const questlineTitle = String(event.questlineTitle || '')
  const runId = String(event.runId || questlineRunner.runId || '')
  const sourceQuestlineId = String(
    event.sourceQuestlineId || questlineRunner.currentId || ''
  )

  // Keeper-Antworten/Blöcke nie in den Storyline-Verlauf spiegeln.
  if (
    sourceQuestlineId === STORYLINE_KEEPER_QUESTLINE_SEED_ID ||
    questlineRunner.currentQuestline?.trigger === 'storyline-route'
  ) {
    return
  }

  appendEntry('user', String(event.responseTitle || ''), '', questlineTitle, {
    visibility: 'dev',
    runId,
    sourceQuestlineId
  })

  if (event.actionLabel) {
    appendEntry(
      'narrator',
      String(event.actionLabel),
      '',
      questlineTitle,
      {
        kind: 'action',
        runId,
        sourceQuestlineId,
        target: event.actionTarget ?? null
      }
    )
  }
}

watch(
  () => questlineRunner.currentId,
  (id, previousId) => {
    if (id === previousId) {
      return
    }

    // Ursprung des Laufs verbrauchen (Menü vs. Chat-Blase für Antworten).
    liveOrigin.value = pendingLiveOrigin?.origin ?? 'auto'
    liveOriginButtonId.value = pendingLiveOrigin?.buttonId ?? ''
    pendingLiveOrigin = null

    // Neuer Lauf (auch beim direkten Wechsel über openQuestlineNow):
    // Block-Dedupe pro Lauf, nicht pro Seitensitzung.
    loggedQuestlineId = ''
    loggedBlockKeys.clear()
  }
)

watch(
  () => [questlineRunner.currentId, questlineRunner.currentBlock?.id, questlineRunner.visible],
  () => {
    resetLiveOptions()
  }
)

watch(
  () => questlineRunner.currentBlock?.id,
  () => {
    syncQuestlineHistory()
  },
  {flush: 'post'}
)

// Verlauf-Modus wechseln: 'session' blendet alle älteren Tage sofort aus,
// 'persist' lädt sie alle nach. Ohne das blieben geladene Tage sichtbar.
watch(historyMode, mode => {
  olderDaysShown.value = mode === 'persist'
    ? olderSessionIds.value.length
    : 0
})

onBeforeUnmount(() => {
  unsubscribeStorylineEvents?.()
  unsubscribeStorylineEvents = null

  stopComposerResize()
  stopScrollAnim()
  clearComposerGroupTimer()
  window.removeEventListener('resize', handleResizeClamp)
  window.removeEventListener('orientationchange', handleResizeClamp)
})

/*
 * History-Scroll: neue Inhalte scrollen sofort mit – kurz animiert
 * (600 ms, easeInOutCubic). Das Ziel wird pro Frame neu gemessen, damit
 * staffeltes Einblenden (Reveal) während der Animation mitwächst.
 */
const SCROLL_ANIM_MS = 600

let scrollAnim = null

function stopScrollAnim() {
  if (scrollAnim) {
    cancelAnimationFrame(scrollAnim)
    scrollAnim = null
  }
}

/**
 * Scrollt den Verlauf an die „neueste“ Kante: Default ans Ende,
 * bei Anzeigerichtung „Oben“ an den Anfang (scrollTop 0), damit die
 * Historie sichtbar nach unten rutscht.
 *
 * @param {{instant?: boolean}} options instant = ohne Animation (Mount)
 * @returns {Promise<void>}
 */
async function scrollToBottom({ instant = false } = {}) {
  await nextTick()

  const element = historyRef.value

  if (!element) {
    return
  }

  stopScrollAnim()

  const target = () => (
    historyOrder.value === 'top'
      ? 0
      : element.scrollHeight - element.clientHeight
  )

  if (instant) {
    element.scrollTop = target()
    return
  }

  const from = element.scrollTop

  if (Math.abs(target() - from) < 1) {
    return
  }

  const start = performance.now()

  const step = (now) => {
    const progress = Math.min(1, (now - start) / SCROLL_ANIM_MS)
    const eased = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2

    element.scrollTop = from + (target() - from) * eased

    if (progress < 1) {
      scrollAnim = requestAnimationFrame(step)
    } else {
      scrollAnim = null
    }
  }

  scrollAnim = requestAnimationFrame(step)
}

/*
 * Neue Nachricht oder neuer Inhalt (Eintrag, Options-Block, Session-Teiler):
 * die letzte angezeigte ID ändert sich -> sofort animiert ans Ende scrollen.
 * Beim Mount scrollt erst der initiale Aufruf (historyRevealReady-Fenster).
 */
watch(
  () => displayedIds.value[displayedIds.value.length - 1],
  (id, previousId) => {
    if (!id || id === previousId || !historyRevealReady) {
      return
    }

    scrollToBottom()
  }
)

// Richtungswechsel: die neueste Nachricht sofort an die neue Kante holen.
watch(historyOrder, () => {
  if (!historyRevealReady) {
    return
  }

  scrollToBottom()
})

/*
 * Befehle in drei Tiers – nur für das Menü, die Autocomplete-Liste bleibt
 * flach. Tier 1: Grundbefehle (Schlaf, Essen, Bewegung). Tier 2: Tools &
 * Bibliotheken (Music/Video voran). Tier 3: abstrakte Ebene. Icons nur für
 * die Aktivitäts-Verben nötig, die (noch) kein eigener Intent sind.
 * Neue Befehls-Ideen (journal, stats, settings, questline …) stehen in
 * `TODO.md` (Storyline, Chat-Intents).
 */
const ACTIVITY_MENU_ICONS = {
  cycle: 'mdi-bike',
  jog: 'mdi-run-fast',
  sprint: 'mdi-flash',
  driving: 'mdi-car',
  train: 'mdi-train'
}

/*
 * Subbefehle als eigene Einträge in der Befehlsliste. Ein Klick setzt nur
 * das Präfix ins Eingabefeld; danach erscheinen die passenden Treffer.
 */
const SUBCOMMAND_COMMAND_ENTRIES = [
  {
    command: 'skilltree: ',
    label: 'Skilltree: <Name>',
    icon: 'mdi-file-tree',
    description: 'Tree direkt öffnen – z. B. „skilltree: strength" (auch skilltrees:).',
    tags: storylineTagsForCommand('skilltree')
  },
  {
    command: 'skill: ',
    label: 'Skill: <Name>',
    icon: 'mdi-sitemap-outline',
    description: 'Skill im Fokus öffnen – z. B. „skill: push-ups" (auch skills:).',
    tags: storylineTagsForCommand('skill')
  }
]

/**
 * Ein Menü-Eintrag aus Intent- oder Aktivitäts-Quelle.
 *
 * @param {string} value Befehlswort
 * @returns {{command: string, label: string, icon: string, description: string}|null}
 */
function buildCommandEntry(value) {
  const intent = STORYLINE_INTENTS.find(entry => entry.value === value)

  if (intent) {
    return {
      command: intent.value,
      label: intent.label,
      icon: intent.icon,
      description: intent.description,
      synonyms: intent.synonyms ?? [],
      tags: storylineTagsForCommand(intent.value)
    }
  }

  const model = ACTIVITY_MODELS[value]

  if (!model) {
    return null
  }

  return {
    command: value,
    label: model.label,
    icon: ACTIVITY_MENU_ICONS[value] ?? 'mdi-run',
    description: `${model.label} tracken – z. B. „${value} 30 min“ oder „${value} 10 km“.`,
    synonyms: model.synonyms ?? [],
    tags: storylineTagsForCommand(value)
  }
}

/*
 * Reihenfolge je Tier. Neue Intents müssen NICHT hier eingetragen werden:
 * Was in keiner `order` steht, landet automatisch im letzten Tier – die
 * Befehlsliste bleibt so immer vollständig, ohne Pflege.
 */
const COMMAND_TIER_DEFS = [
  {
    label: 'Zeitlich',
    order: ['wake', 'sleep']
  },
  {
    label: 'Tagesstruktur',
    order: ['task', 'workout', 'food']
  },
  {
    label: 'Bewegung',
    order: ['walk', 'cycle', 'jog', 'sprint', 'driving', 'train']
  },
  {
    label: 'Wissen & Medien',
    order: ['knowledge', 'video', 'music', 'skills', 'skilltree', 'wpm', 'journal']
  },
  {
    label: 'Social',
    order: ['social', 'friends', 'challenges', 'profile']
  },
  {
    label: 'Auswertung & Fokus',
    order: ['stats', 'values', 'focus', 'release', 'awareness']
  },
  {
    label: 'System',
    order: ['settings', 'questline', 'offline', 'help', 'shares', 'introduction', 'home']
  }
]

const COMMAND_TIERS = (() => {
  const available = new Map(
    STORYLINE_INTENTS.map(intent => [intent.value, buildCommandEntry(intent.value)])
  )

  // Aktivitäts-Verben ohne eigenen Intent (walk steckt schon in den Intents).
  for (const kind of ['cycle', 'jog', 'sprint', 'driving', 'train']) {
    if (!available.has(kind)) {
      available.set(kind, buildCommandEntry(kind))
    }
  }

  const tiers = COMMAND_TIER_DEFS.map(def => {
    const entries = def.order
      .map(value => available.get(value))
      .filter(entry => Boolean(entry))

    for (const entry of entries) {
      available.delete(entry.command)
    }

    return {label: def.label, entries}
  })

  const leftovers = [...available.values()].filter(Boolean)

  if (leftovers.length) {
    tiers[tiers.length - 1].entries.push(...leftovers)
  }

  // Subbefehle direkt hinter „Skills"/„Skilltree" einsortieren.
  const toolsTier = tiers.find(tier => tier.label === 'Wissen & Medien')

  if (toolsTier) {
    const skillsIndex = toolsTier.entries.findIndex(
      entry => entry.command === 'skills'
    )
    const treeIndex = toolsTier.entries.findIndex(
      entry => entry.command === 'skilltree'
    )
    const anchorIndex = Math.max(skillsIndex, treeIndex)

    toolsTier.entries.splice(
      anchorIndex >= 0 ? anchorIndex + 1 : 0,
      0,
      ...SUBCOMMAND_COMMAND_ENTRIES
    )
  }

  return tiers.filter(tier => tier.entries.length > 0)
})()

const menuMode = ref('suggest')

/*
 * Nach der Menü-Auswahl soll nur der Fokus das Feld öffnen, nicht das
 * Autocomplete – der Fokus-Handler consume dieses eine Mal.
 */
let suppressFocusUntil = 0

// Zeitpunkt des letzten Fokus – unterscheidet „Klick fokussiert" von
// „Klick bei bereits fokussiertem Feld".
let lastFocusAt = 0

/**
 * Setzt einen Befehl ins Eingabefeld, ohne zu senden. Der Nutzer
 * ergänzt optional eine Menge und schickt mit Enter oder Send.
 *
 * @param {{command: string}} entry
 */
function applyCommand(entry) {
  menuMode.value = 'suggest'
  suggestionsOpen.value = false
  suppressFocusUntil = Date.now() + 300
  setComposerMessage(entry.command)
  messageInputRef.value?.focus?.()

  // Subbefehl-Präfix (`skilltree: `): direkt die passenden Ziele zeigen.
  if (String(entry.command).includes(':')) {
    void nextTick(() => {
      suggestionsOpen.value = true
    })
  }
}

/**
 * Nach einer Tab-Vervollständigung soll das Menü nicht sofort wieder
 * aufgehen (das model-value-Update würde die Vorschläge neu öffnen).
 */
let suppressSuggestionsOnce = false

function clearComposerGroupTimer() {
  if (composerGroupTimer !== null) {
    clearTimeout(composerGroupTimer)
    composerGroupTimer = null
  }
}

function pushComposerUndo(value) {
  composerUndoStack.push(value)

  const limit = composerHistoryLimit()

  if (composerUndoStack.length > limit) {
    composerUndoStack.splice(0, composerUndoStack.length - limit)
  }

  composerRedoStack.length = 0
}

function flushComposerGroup() {
  clearComposerGroupTimer()

  if (composerGroupBase === null) {
    return
  }

  const base = composerGroupBase
  composerGroupBase = null

  if (base !== message.value) {
    pushComposerUndo(base)
  }
}

function scheduleComposerGroup(previous) {
  if (composerGroupBase === null) {
    composerGroupBase = previous
  }

  clearComposerGroupTimer()
  composerGroupTimer = setTimeout(() => {
    flushComposerGroup()
  }, COMPOSER_HISTORY_GROUP_MS)
}

/**
 * Programmatische Änderung (Befehl, Vorschlag, Vervollständigung) als
 * eigener Undo-Schritt; ein laufender Tipp-Burst wird vorher abgeschlossen.
 */
function setComposerMessage(value) {
  const next = String(value ?? '')

  if (next === message.value) {
    return
  }

  flushComposerGroup()
  pushComposerUndo(message.value)
  message.value = next
}

/**
 * Eingabe im Chat-Feld: Wert setzen und Tipp-Änderungen gruppiert für
 * Undo/Redo vormerken.
 */
function handleComposerInput(value) {
  const next = String(value ?? '')
  const previous = message.value

  if (next === previous) {
    handleInput(next)

    return
  }

  message.value = next
  scheduleComposerGroup(previous)
  handleInput(next)
}

function applyComposerHistory(value) {
  message.value = value
  suggestionsOpen.value = false
  menuMode.value = 'suggest'
  inputError.value = false

  void nextTick(() => {
    const element = composerNativeInput()
    const end = message.value.length

    if (element) {
      element.focus?.()
      element.setSelectionRange?.(end, end)
    } else {
      messageInputRef.value?.focus?.()
    }
  })
}

function undoComposer() {
  flushComposerGroup()

  if (!composerUndoStack.length) {
    return
  }

  const previous = composerUndoStack.pop()
  composerRedoStack.push(message.value)

  const limit = composerHistoryLimit()

  if (composerRedoStack.length > limit) {
    composerRedoStack.splice(0, composerRedoStack.length - limit)
  }

  applyComposerHistory(previous)
}

function redoComposer() {
  flushComposerGroup()

  if (!composerRedoStack.length) {
    return
  }

  const next = composerRedoStack.pop()
  composerUndoStack.push(message.value)

  const limit = composerHistoryLimit()

  if (composerUndoStack.length > limit) {
    composerUndoStack.splice(0, composerUndoStack.length - limit)
  }

  applyComposerHistory(next)
}

// Wird die Verlaufslänge in den Settings gesenkt, schrumpfen die Stapel mit.
watch(
  () => skillTreeSettings.editorHistoryLimit,
  () => {
    const limit = composerHistoryLimit()

    if (composerUndoStack.length > limit) {
      composerUndoStack.splice(0, composerUndoStack.length - limit)
    }

    if (composerRedoStack.length > limit) {
      composerRedoStack.splice(0, composerRedoStack.length - limit)
    }
  }
)

/**
 * Strg+Z = Undo, Strg+Y / Strg+Umschalt+Z = Redo (Mac: Cmd). Das native
 * Input-Undo wird unterdrückt, damit es nicht am eigenen Verlauf vorbeiläuft.
 */
function handleComposerKeydown(event) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) {
    return
  }

  const key = String(event.key || '').toLowerCase()

  if (key === 'z') {
    event.preventDefault()
    event.stopPropagation()

    if (event.shiftKey) {
      redoComposer()
    } else {
      undoComposer()
    }
  } else if (key === 'y') {
    event.preventDefault()
    event.stopPropagation()
    redoComposer()
  }
}

function handleInput(value) {
  const hasText = Boolean(String(value || '').trim())
  const parsed = resolveStorylineInput(value)

  if (suppressSuggestionsOnce) {
    suppressSuggestionsOnce = false
    suggestionsOpen.value = false
  } else {
    // Subbefehle und Walk-Eingaben sind bewusst kein Intent-Vorschlag;
    // das Menü zeigt bei Subbefehlen eigene Treffer, bei Aktivitäten nichts.
    suggestionsOpen.value = hasText &&
      parsed?.kind !== 'activity' &&
      suggestions.value.length > 0
  }

  if (inputError.value && parsed) {
    inputError.value = false
  }
}

function handleBlur() {
  // Freitext bleibt stehen und wird als normale Nachricht gesendet; beim
  // Blur schließen wir nur das Vorschlagsmenü.
  suggestionsOpen.value = false
}

/**
 * Nach dem Ausführen eines Befehls: Feld leeren und Fokus abgeben. Sonst
 * öffnet der Fokus-Handler direkt wieder das Vorschlagsmenü.
 */
function resetComposer() {
  clearComposerGroupTimer()
  composerGroupBase = null
  composerUndoStack.length = 0
  composerRedoStack.length = 0
  message.value = ''
  suggestionsOpen.value = false
  menuMode.value = 'suggest'
  inputError.value = false
  messageInputRef.value?.blur?.()
}

function openSuggestions() {
  lastFocusAt = Date.now()

  if (Date.now() < suppressFocusUntil) {
    return
  }

  menuMode.value = 'suggest'

  suggestionsOpen.value =
    resolveStorylineInput(message.value)?.kind !== 'activity' &&
    suggestions.value.length > 0
}

/**
 * Klick ins Eingabefeld: Hat der Klick selbst fokussiert, bleibt das Menü
 * offen. Ist es schon offen, schließt der nächste Klick es.
 */
function handleInputClick() {
  // Der Klick, der den Fokus gesetzt hat, soll das Menü nicht sofort zumachen.
  if (Date.now() - lastFocusAt < 250) {
    return
  }

  if (suggestionsOpen.value && menuMode.value === 'suggest') {
    suggestionsOpen.value = false

    return
  }

  menuMode.value = 'suggest'
  suggestionsOpen.value = suggestions.value.length > 0
}

/**
 * „Befehle"-Button: öffnet dasselbe Menü wie das Eingabefeld, aber in der
 * gruppierten Befehlsansicht (mit Pins).
 */
function openCommands() {
  // Zweiter Klick schließt dasselbe Menü wieder.
  if (suggestionsOpen.value && menuMode.value === 'commands') {
    suggestionsOpen.value = false

    return
  }

  menuMode.value = 'commands'
  suggestionsOpen.value = true
}

/**
 * Vorschlag anklicken: setzt das KOMMANDO ins Eingabefeld (nicht das
 * Label) und sendet nichts. Aktivitäten bekommen ein Leerzeichen für die
 * Menge, der Fokus bleibt im Feld – das Vorschlagsmenü bleibt geschlossen.
 *
 * @param {{value: string}} intent
 */
function pickIntent(intent) {
  const command = String(intent?.value || '')

  setComposerMessage(
    ACTIVITY_COMMAND_VALUES.has(command) ? `${command} ` : command
  )
  suggestionsOpen.value = false
  inputError.value = false
  suppressFocusUntil = Date.now() + 300
  messageInputRef.value?.focus?.()
}

/**
 * Natives Eingabefeld des QInput (für Cursor-Position/Selektion).
 *
 * @returns {HTMLInputElement|HTMLTextAreaElement|null}
 */
function composerNativeInput() {
  const input = messageInputRef.value

  return input?.nativeEl
    ?? input?.$el?.querySelector?.('input, textarea')
    ?? null
}

/**
 * Bereich, den eine Vervollständigung ersetzt: bei `präfix: …` das
 * Argument, sonst das Wort unter dem Cursor.
 *
 * @param {string} raw
 * @param {number} caret
 * @returns {{start: number, end: number}}
 */
function completionRange(raw, caret) {
  const before = raw.slice(0, caret)
  const draft = parseStorylineSubcommandDraft(before)

  if (draft) {
    const colon = before.indexOf(':')
    const afterColon = before.slice(colon + 1)
    const leading = afterColon.match(/^\s*/)?.[0].length ?? 0

    return {start: colon + 1 + leading, end: caret}
  }

  const match = before.match(/\S*$/)

  return {start: match?.index ?? caret, end: caret}
}

/**
 * Schreibt eine Vervollständigung an die Stelle des halb getippten Wortes
 * und setzt den Cursor hinter den Einsatz.
 *
 * @param {string} text
 */
function insertCompletion(text) {
  const completion = String(text || '')
  const raw = message.value

  if (!completion) {
    return
  }

  const element = composerNativeInput()
  const caret = typeof element?.selectionStart === 'number'
    ? element.selectionStart
    : raw.length
  const {start, end} = completionRange(raw, caret)

  setComposerMessage(raw.slice(0, start) + completion + raw.slice(end))
  suppressSuggestionsOnce = true

  void nextTick(() => {
    suppressSuggestionsOnce = false
    suggestionsOpen.value = false

    const position = start + completion.length
    const target = composerNativeInput()

    target?.setSelectionRange?.(position, position)
    messageInputRef.value?.focus?.()
  })
}

/**
 * Übernimmt einen Vorschlag ins Feld. Präfixe (`skilltree: `) öffnen
 * anschließend direkt die passende Ziel-Liste.
 *
 * @param {Object} row
 */
function acceptSuggestion(row) {
  insertCompletion(row.insert)
  suggestionsOpen.value = false

  if (row.kind === 'prefix') {
    void nextTick(() => {
      suggestionsOpen.value = true
    })
  }
}

/**
 * Tab im Eingabefeld:
 * - Vorschläge vorhanden → besten Treffer ins Feld übernehmen.
 * - Kein Funktionsvorschlag → Fokus auf den Senden-Button, damit
 *   „Tab + Enter" direkt absendet.
 *
 * @param {KeyboardEvent} event
 */
function handleTabSuggestions(event) {
  const raw = message.value.trim()
  const parsed = resolveStorylineInput(raw)
  const [top] = raw && parsed?.kind !== 'activity'
    ? suggestions.value
    : []

  if (top) {
    event.preventDefault()
    acceptSuggestion(top)

    return
  }

  if (!canSend.value) {
    return
  }

  event.preventDefault()
  sendButtonRef.value?.focus?.()
}

/**
 * Klick auf einen Vorschlag: Intents setzen ihren Befehl, Subbefehle
 * vervollständigen das Argument.
 *
 * @param {Object} row
 */
function applySuggestion(row) {
  if (row?.kind === 'intent') {
    pickIntent(row.intent)
    return
  }

  if (row?.kind === 'subcommand' || row?.kind === 'prefix') {
    acceptSuggestion(row)
  }
}

function replyForIntent(intent) {
  return INTENT_REPLIES[intent.value] ?? UNKNOWN_REPLY
}

function appendIntentReply(intent) {
  if (!intent) {
    appendEntry('narrator', UNKNOWN_REPLY)

    return
  }

  if (intent.value === 'help') {
    openHelpDialog()

    return
  }

  appendEntry('narrator', replyForIntent(intent), '', '', {
    rich: intent.value === 'help'
  })
}

function intentForQuickButton(button) {
  const fromId = String(button?.id || '').replace(/^quick-/, '')

  return STORYLINE_INTENTS.find(intent => intent.value === fromId)
    ?? resolveStorylineIntentExact(button?.label)
    ?? null
}

function quickButtonForIntent(intent) {
  if (!intent) {
    return null
  }

  return quickButtons.value.find(
    button => button.id === `quick-${intent.value}`
  ) ?? quickButtons.value.find(
    button => intentForQuickButton(button)?.value === intent.value
  ) ?? null
}

// Diese Trigger brauchen eine Oberfläche (Auswahl, Weiterblättern) und
// werden deshalb nie direkt aus dem Schnellzugriff ausgeführt.
const DIRECT_ACTION_BLOCKED_TRIGGERS = new Set([
  'next',
  'stay',
  'close',
  'suggest-skills',
  'suggest-workouts'
])

// Mehrere Aktionen ohne Dialog: Auswahl-Menü am Schnellzugriff.
const quickMenuOpenId = ref('')

function quickMenuActionsFor(button) {
  const questline = questlinesStore.getQuestline(button?.questlineId)

  if (!questline || !questline.active) {
    return []
  }

  const hasDialog = (questline.blocks ?? []).some(
    block => !isRichTextEmpty(block.text)
  )

  if (hasDialog) {
    return []
  }

  const actions = (questline.actions ?? []).filter(
    action => String(action?.title || '').trim() !== '' &&
      !DIRECT_ACTION_BLOCKED_TRIGGERS.has(action.trigger)
  )

  return actions.length > 1 ? actions : []
}

function onQuickButtonClick(button) {
  if (quickMenuActionsFor(button).length) {
    quickMenuOpenId.value = quickMenuOpenId.value === button.id
      ? ''
      : button.id

    return
  }

  sendIntent(button, undefined, 'quick')
}

function closeQuickMenu() {
  quickMenuOpenId.value = ''
}

async function runQuickMenuAction(action, button) {
  const questline = questlinesStore.getQuestline(button?.questlineId)

  closeQuickMenu()

  if (!questline) {
    return
  }

  appendEntry('user', String(action?.title || ''), '', questlineTitle(questline), {
    visibility: 'dev',
    sourceQuestlineId: questline.id
  })

  await runDirectQuestlineAction(action, questline)
}

/**
 * Schnellzugriff mit genau einer Aktion und ohne Dialoge: Der Button führt
 * die Aktion direkt aus, statt eine Auswahlblase zu öffnen. Bei mehreren
 * Aktionen (oder vorhandenen Dialogen) bleibt die Auswahl.
 */
function directQuestlineAction(questline) {
  if (!questline || !questline.active) {
    return null
  }

  const hasDialog = (questline.blocks ?? []).some(
    block => !isRichTextEmpty(block.text)
  )

  if (hasDialog) {
    return null
  }

  const actions = (questline.actions ?? []).filter(
    action => String(action?.title || '').trim() !== ''
  )

  if (actions.length !== 1) {
    return null
  }

  const [action] = actions

  if (DIRECT_ACTION_BLOCKED_TRIGGERS.has(action.trigger)) {
    return null
  }

  return action
}

async function runDirectQuestlineAction(action, questline) {
  questlinesStore.markQuestlineRun(questline.id)

  /*
   * Direkte Aktionen starten keine Questline, sondern navigieren nur. Der
   * Storyline Keeper muss deshalb hier auf das Ziel geschärft werden –
   * sonst erscheint der Mini-Dialog auf der Zielseite nicht.
   */
  if (action?.trigger === 'open-route') {
    const targetPath = String(action.target || '').split('?')[0].trim()

    if (targetPath && router.currentRoute.value.path !== targetPath) {
      armKeeper(targetPath)
    }
  }

  const result = await liveActions.runResponse(action, {
    questlineTitle: questlineTitle(questline)
  })

  // Bewusst KEIN Keeper für Modul-Dialoge: Sie liegen über der Storyline,
  // der Nutzer bleibt auf dieser Seite.

  if (result.notice) {
    showNotification(
      result.tracked === false ? 'warning' : 'positive',
      result.notice,
      2600
    )
  }
}

// Hilfe: eigener Narrator-Dialog, session-only (nicht im Verlauf, kein Store).
const helpDialogOpen = ref(false)

function openHelpDialog() {
  helpDialogOpen.value = true
}

async function sendIntent(
  button,
  displayLabel = quickButtonLabel(button),
  origin = 'auto'
) {
  const intent = intentForQuickButton(button)

  // „Hilfe" (Button oder Befehl) öffnet immer denselben session-only Dialog.
  if (intent?.value === 'help') {
    openHelpDialog()
    resetComposer()

    return
  }

  if (button.questlineId) {
    const questline = questlinesStore.getQuestline(button.questlineId)
    const title = questlineTitle(questline) || quickButtonLabel(button)
    const directAction = directQuestlineAction(questline)

    // Nur eine Aktion, kein Dialog: direkt ausführen.
    if (directAction) {
      appendEntry('user', displayLabel, intent?.value, '', {
        visibility: 'dev',
        sourceQuestlineId: button.questlineId
      })
      await runDirectQuestlineAction(directAction, questline)

      resetComposer()

      return
    }

    const wasCurrent = questlineRunner.currentId === button.questlineId
    // Ursprung für die Antwort-Hosts vor dem Start vormerken.
    pendingLiveOrigin = {
      origin,
      buttonId: origin === 'quick' ? button.id : ''
    }
    // Ein anderer Schnellstart bricht die laufende Questline ab und startet
    // die neue sofort – auch wenn nur eine Warteschlange existiert.
    const started = wasCurrent
      ? questlineRunner.startQuestline(button.questlineId)
      : questlineRunner.openQuestlineNow(button.questlineId)

    if (started) {
      // Der Verlauf entsteht über die Runner-Watcher: Start (Dev) und pro
      // Block eine Nachricht; Antworten/Dev-Optionen kommen beim Anzeigen.
      // Die User-Nachricht gehört zum Lauf und verschwindet mit ihm, wenn
      // der Nutzer keine Modul-/Seiten-Interaktion auslöst.
      appendEntry('user', displayLabel, intent?.value, '', {
        visibility: 'dev',
        runId: questlineRunner.runId || '',
        sourceQuestlineId: button.questlineId
      })
    } else {
      const reminder = wasCurrent
        ? `Questline „${title}“ läuft bereits.`
        : `Die verknüpfte Questline „${title}“ ist noch leer oder inaktiv.`
      const lastEntry = history.value[history.value.length - 1]

      // Wiederholtes Drücken desselben Buttons soll nicht mehrere identische
      // Reminder-Zeilen hintereinander erzeugen – erst nach anderem Verlauf
      // erscheint der Hinweis wieder.
      const isRepeatedReminder =
        lastEntry?.role === 'narrator' && lastEntry?.text === reminder

      if (!isRepeatedReminder) {
        appendEntry('user', displayLabel, intent?.value, '', {
          visibility: 'dev'
        })
        appendEntry('narrator', reminder)
      }
    }
  } else {
    appendEntry('user', displayLabel, intent?.value, '', {visibility: 'dev'})
    appendIntentReply(intent)
  }

  resetComposer()
}

async function sendMessage() {
  const raw = message.value.trim()

  if (!raw) {
    return
  }
  /*
   * Beim Absenden (Enter oder Send-Button) sofort den Fokus vom Eingabefeld
   * nehmen und alle Eingabe-Menüs schließen: Sonst hält das Feld den Fokus,
   * der Fokus-Handler öffnet die Autocomplete erneut und das q-menu klappt
   * direkt nach dem Senden wieder auf.
   */
  suggestionsOpen.value = false
  menuMode.value = 'suggest'

  if (messageInputRef.value?.blur) {
    messageInputRef.value.blur()
  } else {
    document.activeElement?.blur?.()
  }

  // „test xp 120", „test mastery 80", „test level up": reine Anzeige.
  // Nichts wird gebucht, gespeichert oder synchronisiert.
  if (handleTestCommand(raw)) {
    resetComposer()

    return
  }

  // Synonyme für „values": „xp", „mastery", „level up" öffnen direkt den
  // passenden Abschnitt, „werte"/"values" die ganze Übersicht.
  if (await handleValuesAlias(raw)) {
    resetComposer()

    return
  }

  // „walk 30 min" / „gelaufen 5km": Walking wird direkt als Aktivität
  // gebucht, unabhängig vom Intent-Katalog.
  const input = resolveStorylineInput(raw)

  if (!input) {
    inputError.value = true

    return
  }

  if (input.kind === 'subcommand') {
    await handleSubcommand(input.subcommand)

    return
  }

  // Nur ein Tag (Filter) – nicht absendbar.
  if (input.kind === 'tag') {
    return
  }

  /*
   * Direkte Schlaf-/Wach-Buchung mit Uhrzeit:
   * „sleep 22:30", „wake: 07:15", „wake 07:15 gestern", „sleep in 30 min".
   */
  if (input.kind === 'sleep') {
    const command = input.sleepCommand

    await sleepStore.loadStore()

    const entry = sleepStore.addEntry(command.kind, command.at)

    if (!entry) {
      showNotification(
        'negative',
        'Schlaf-Eintrag konnte nicht gebucht werden.',
        3000
      )

      return
    }

    appendEntry('user', raw, '', '', {visibility: 'dev'})
    appendEntry(
      'narrator',
      `${
        command.kind === 'wake' ? 'Aufwachen' : 'Schlafen'
      } gebucht: ${formatDateTime(entry.at)}.`,
      '',
      '',
      {kind: 'action', side: 'user', target: {route: '/rlg'}}
    )

    resetComposer()

    return
  }

  if (input.kind === 'activity') {
    await handleActivityInput(
      parseStorylineTagPrefix(raw)?.rest || raw,
      input.activity
    )

    return
  }

  // Freitext: einfach als User-Nachricht in den Verlauf.
  if (input.kind === 'text') {
    appendEntry('user', input.text)
    resetComposer()

    return
  }

  const intent = input.intent

  // „hilfe" öffnet den session-only Dialog (wie der Schnellstart-Button).
  if (intent.value === 'help') {
    openHelpDialog()
    resetComposer()

    return
  }

  // „values": Übersicht aller Punkte-Regeln als Narrator-Nachricht.
  if (intent.value === 'values') {
    appendEntry('user', intent.label, intent.value, '', {visibility: 'dev'})
    appendEntry('narrator', buildValuesHtml(''), '', '', {rich: true})
    resetComposer()

    return
  }

  if (intent.value === 'music') {
    openMusicFromChat(intent)

    return
  }

  if (intent.value === 'video') {
    openVideoFromChat(intent)

    return
  }

  if (intent.value === 'settings') {
    openSettingsFromChat(intent)

    return
  }

  if (intent.value === 'offline') {
    openOfflineFromChat(intent)

    return
  }

  const instantTarget = INSTANT_INTENT_TARGETS[intent.value]

  if (instantTarget) {
    openPageFromChat(intent, instantTarget)

    return
  }

  const button = quickButtonForIntent(intent) ?? {
    id: `intent-${intent.value}`,
    label: intent.label,
    icon: intent.icon,
    questlineId: ''
  }

  sendIntent(button, intent.label, 'input')
}

/**
 * „Musik" aus dem Chat: öffnet Music Library und Player-Leiste in einem Zug.
 *
 * @param {Object} intent Eintrag aus `STORYLINE_INTENTS`
 */
function openMusicFromChat(intent) {
  const music = useMusicPlayer()

  music.openLibrary()
  music.openPlayer()

  appendEntry('user', intent.label, intent.value, '', {visibility: 'dev'})
  appendEntry(
    'narrator',
    'Musik: Bibliothek und Player geöffnet.',
    '',
    '',
    {kind: 'action', side: 'user', target: {route: '/music-library'}}
  )

  resetComposer()
}

/**
 * Toolbar-Mitte: Audio-Player öffnen (ohne Chat-Eintrag).
 */
function openAudioPlayerFromToolbar() {
  const music = useMusicPlayer()

  // Erster Klick: nur den Player öffnen.
  if (!music.isPlayerVisible.value) {
    music.openPlayer()

    return
  }

  // Zweiter Klick: aktuelle Playlist zeigen, sonst Bibliothek (Fallback).
  if (music.queue.value.length > 0) {
    music.openPlaylistMenu()

    return
  }

  music.openLibrary()
}

/**
 * Toolbar: Journal öffnen (mit Keeper-Armung).
 */
function openJournalFromToolbar() {
  navigateFromStoryline('/journal')
}

/**
 * Toolbar: Aktivitäten-Statistik (5. Tab) öffnen (mit Keeper-Armung).
 */
function openActivityStatsFromToolbar() {
  navigateFromStoryline('/statistics?tab=activities')
}

/**
 * Toolbar-Mitte: Video Library öffnen.
 */
function openVideoLibraryFromToolbar() {
  navigateFromStoryline('/video-library')
}

/**
 * „Einstellungen" aus dem Chat: Einstellungen sind keine eigene Route,
 * sondern das Header-Menü. Header ggf. einblenden, Menü öffnen und die
 * Aktion als klickbare Zeile (target `ui`) in den Verlauf legen.
 *
 * @param {Object} intent Eintrag aus `STORYLINE_INTENTS`
 */
function openSettingsFromChat(intent) {
  appendEntry('user', intent.label, intent.value, '', {visibility: 'dev'})
  appendEntry('narrator', 'Einstellungen geöffnet.', '', '', {
    kind: 'action',
    side: 'user',
    target: {ui: 'settings'}
  })

  resetComposer()
  liveActions.openUiTarget('settings')
}

/**
 * „Offline-Dateien" aus dem Chat: eigener Dialog (keine Route), Header
 * wird bei Bedarf eingeblendet. Kein Keeper – es erfolgt kein Seitenwechsel.
 *
 * @param {Object} intent Eintrag aus `STORYLINE_INTENTS`
 */
function openOfflineFromChat(intent) {
  appendEntry('user', intent.label, intent.value, '', {visibility: 'dev'})
  appendEntry('narrator', 'Offline-Dateien geöffnet.', '', '', {
    kind: 'action',
    side: 'user',
    target: {ui: 'offline'}
  })

  resetComposer()
  liveActions.openUiTarget('offline')
}

/**
 * Getippter Intent, der direkt eine Seite öffnet (z. B. „todo" → RLG,
 * „workout" → Builder, „food" → Ernährung). Die Schnellstart-Buttons
 * bleiben bei ihrer Questline mit Antworten.
 *
 * @param {Object} intent Eintrag aus `STORYLINE_INTENTS`
 * @param {{route: string, label: string}} target
 */
function openPageFromChat(intent, target) {
  appendEntry('user', intent.label, intent.value, '', {visibility: 'dev'})
  appendEntry('narrator', `${target.label} geöffnet.`, '', '', {
    kind: 'action',
    side: 'user',
    target: {route: target.route}
  })

  resetComposer()
  navigateFromStoryline(target.route)
}

/**
 * Öffnet eine Seite aus der Storyline und schärft den Keeper auf genau
 * diesen Pfad (Fallback „Storyline Keeper" in `MainLayout`).
 *
 * @param {string} route
 */
function navigateFromStoryline(route) {
  const targetPath = String(route).split('?')[0]

  if (router.currentRoute.value.path !== targetPath) {
    armKeeper(targetPath)
  }

  router.push(route)
}

/**
 * Schärft den Keeper nur, wenn keine echte Questline läuft (Fallback-Regel).
 *
 * @param {string} path
 */
function armKeeper(path) {
  const current = questlineRunner.currentQuestline

  if (current && current.trigger !== 'storyline-route') {
    return
  }

  keeperStore.arm(path)
}

// ---------------------------------------------------------------------------
// Subbefehle (`skilltree: strength`, `skill: push-ups`, `workout: push day`)
// ---------------------------------------------------------------------------

/**
 * Sucht den besten Treffer: exakt → Präfix → Teilstring → Gegenrichtung.
 * Groß-/Kleinschreibung und Umlaute sind egal.
 *
 * @param {Array<{label: string}>} items
 * @param {string} query
 * @returns {Object|null}
 */
function bestStorylineMatch(items, query) {
  const needle = normalizeStorylineText(query)

  if (!needle) {
    return null
  }

  const scored = items
    .map(item => ({item, term: normalizeStorylineText(item.label)}))
    .filter(entry => entry.term)

  const match = scored.find(entry => entry.term === needle)
    ?? scored.find(entry => entry.term.startsWith(needle))
    ?? scored.find(entry => entry.term.includes(needle))
    ?? scored.find(entry => needle.includes(entry.term))

  return match?.item ?? null
}

/**
 * Kurze Namensliste für Fehlermeldungen.
 *
 * @param {Array<{label: string}>} items
 * @returns {string}
 */
function storylineChoiceList(items) {
  const names = items.map(item => item.label).filter(Boolean)

  return names.length > 6
    ? `${names.slice(0, 6).join(', ')} …`
    : names.join(', ')
}

/**
 * Führt `skilltree: …`, `skill: …` und `workout: …` aus. Alle drei öffnen
 * eine Seite und setzen dort das Ziel (aktiver Tree, Skill-Fokus, Template).
 *
 * @param {{type: 'skilltree'|'skill'|'workout', query: string}} subcommand
 * @returns {Promise<void>}
 */
async function handleSubcommand(subcommand) {
  appendEntry(
    'user',
    `${subcommand.type}: ${subcommand.query}`,
    '',
    '',
    {visibility: 'dev'}
  )

  if (subcommand.type === 'skilltree' || subcommand.type === 'skill') {
    // Katalog/Skill-Knoten brauchen die geladenen Stores (auch eigene Trees).
    await skillTreeSettings.loadStore?.()
    await skillTreeStore.loadStore?.()
  }

  if (subcommand.type === 'value') {
    await skillTreeSettings.loadStore?.()
    // Sleep-System liest den Sleep-Store; Laden ist lokal und idempotent.
    await sleepStore.loadStore().catch(() => {})

    const html = buildValuesHtml(subcommand.query)

    if (!html) {
      appendEntry(
        'narrator',
        `Kein Wert „${subcommand.query}" gefunden. Verfügbar: ${valueCategoryList()}.`
      )

      resetComposer()
      return
    }

    appendEntry('narrator', html, '', '', {rich: true})
    resetComposer()
    return
  }

  if (subcommand.type === 'skilltree') {
    const normalized = normalizeStorylineText(subcommand.query)
    const threeTabAliases = [
      '3 tab view', '3 tab', '3 tabs', 'drei tab', 'drittes tab'
    ]

    if (threeTabAliases.includes(normalized)) {
      appendEntry('narrator', '3-Tab-Ansicht geöffnet.', '', '', {
        kind: 'action',
        side: 'user',
        target: {route: '/skill-tree/focus'}
      })

      resetComposer()
      navigateFromStoryline('/skill-tree/focus')
      return
    }

    const tree = bestStorylineMatch(skillTreeChoices.value, subcommand.query)

    if (!tree) {
      appendEntry(
        'narrator',
        `Kein Skilltree „${subcommand.query}" gefunden. ` +
          `Verfügbar: ${storylineChoiceList(skillTreeChoices.value)}.`
      )

      resetComposer()
      return
    }

    skillTreeSettings.activeSkillTreeId = tree.id
    appendEntry('narrator', `Skilltree „${tree.label}" geöffnet.`, '', '', {
      kind: 'action',
      side: 'user',
      target: {route: '/skill-tree'}
    })

    resetComposer()
    navigateFromStoryline('/skill-tree')
    return
  }

  if (subcommand.type === 'skill') {
    const skills = []

    for (const [treeId, tree] of Object.entries(skillTreeCatalog.value)) {
      for (const node of skillNodesForTree(treeId)) {
        const label = String(node?.title || '').trim()

        if (!label) {
          continue
        }

        skills.push({
          id: node.id,
          treeId,
          label,
          treeLabel: String(tree?.title || treeId)
        })
      }
    }

    const skill = bestStorylineMatch(skills, subcommand.query)

    if (!skill?.id) {
      appendEntry(
        'narrator',
        `Kein Skill „${subcommand.query}" gefunden. ` +
          'Schreibweise prüfen oder „skills" für die Skill-Liste öffnen.'
      )

      resetComposer()
      return
    }

    const route = `/skills?tree=${encodeURIComponent(skill.treeId)}` +
      `&skill=${encodeURIComponent(skill.id)}`

    appendEntry(
      'narrator',
      `Skill „${skill.label}" (${skill.treeLabel}) geöffnet.`,
      '',
      '',
      {kind: 'action', side: 'user', target: {route}}
    )

    resetComposer()
    navigateFromStoryline(route)
    return
  }

  await workoutStore.initializeSeedWorkouts()

  const templates = workoutStore.workouts.map(workout => ({
    id: workout.id,
    label: String(workout.name || '')
  }))

  const template = bestStorylineMatch(templates, subcommand.query)

  if (!template) {
    appendEntry(
      'narrator',
      `Kein Workout-Template „${subcommand.query}" gefunden. ` +
        `Verfügbar: ${storylineChoiceList(templates)}.`
    )

    resetComposer()
    return
  }

  workoutBuilder.requestTemplate(template.id)
  appendEntry(
    'narrator',
    `Workout „${template.label}" im Builder geöffnet.`,
    '',
    '',
    {kind: 'action', side: 'user', target: {route: '/builder'}}
  )

  resetComposer()
  navigateFromStoryline('/builder')
}

/**
 * Startpunkt für Belohnungen aus dem Chat: unten links, knapp über dem
 * Eingabefeld. Fallback ist der Standardpunkt unten mittig.
 *
 * @returns {{x: number, y: number}}
 */
function getComposerRewardOrigin() {
  const rect = messageInputRef.value?.$el?.getBoundingClientRect?.()

  if (!rect) {
    return getRewardOrigin()
  }

  return {
    x: Math.round(rect.left + 28),
    y: Math.round(rect.top - 10)
  }
}

/**
 * „Videos" aus dem Chat: öffnet die Video-Library-Seite und protokolliert
 * den Sprung als User-seitige Ereigniszeile.
 *
 * @param {Object} intent Eintrag aus `STORYLINE_INTENTS`
 */
function openVideoFromChat(intent) {
  appendEntry('user', intent.label, intent.value, '', {visibility: 'dev'})
  appendEntry(
    'narrator',
    'Video Library geöffnet.',
    '',
    '',
    {kind: 'action', side: 'user', target: {route: '/video-library'}}
  )

  resetComposer()

  if (router.currentRoute.value.path !== '/video-library') {
    armKeeper('/video-library')
  }

  router.push('/video-library')
}

/**
 * Bucht eine Walk-Eingabe aus dem Chat. Ohne Dauer UND ohne Distanz wird
 * nichts gebucht (nur Hinweis); der fehlende Wert wird geschätzt.
 *
 * @param {string} raw Roheingabe (für den Dev-Verlauf)
 * @param {{durationSeconds: number, distanceKm: number}} walk
 */
async function handleActivityInput(raw, activity) {
  if (!activity.durationSeconds && !activity.distanceKm) {
    inputError.value = true
    showNotification(
      'warning',
      'Bitte Dauer oder Distanz angeben – z. B. „walk 30 min“, „bike 20 km“ oder „jog 40 min“.',
      3200
    )

    return
  }

  const result = await trackActivity(activity)

  if (!result) {
    inputError.value = true
    showNotification(
      'negative',
      'Aktivität konnte nicht gespeichert werden. Bitte Eingabe prüfen (z. B. „walk 30 min“ oder „bike 20 km“).',
      3400
    )

    return
  }

  appendEntry('user', raw, '', '', {visibility: 'dev'})

  if (result.xp > 0) {
    const {x, y} = getComposerRewardOrigin()
    const minutes = Math.round(result.entry.durationSeconds / 60)
    const durationPrefix = result.entry.durationSource === 'estimated'
      ? '≈ '
      : ''

    spawnReward({
      type: 'xp',
      amount: result.xp,
      x,
      y,
      subtitle: `${durationPrefix}${minutes} min`
    })
  }

  appendEntry('user', '', '', '', {
    kind: 'reward',
    xp: result.xp,
    details: formatActivityDetails(result.entry),
    refId: result.entry.id
  })

  resetComposer()
}

/**
 * Erkannte Aktivitäts-Daten als kleine Detailzeile (Art, Dauer, Distanz,
 * Schätzhinweis mit dem Tempo der jeweiligen Aktivität).
 *
 * @param {Object} entry Aktivitäts-Eintrag
 * @returns {string}
 */
function formatActivityDetails(entry) {
  const model = ACTIVITY_MODELS[entry.kind] ?? ACTIVITY_MODELS.walk
  const pace = activityPaceMinPerKm(model)
  const paceLabel = Number(pace.toFixed(1)).toLocaleString('de-DE')
  const paceHint = model.speedKmh
    ? `${model.speedKmh} km/h`
    : `${paceLabel} min/km`
  const minutes = Math.round(entry.durationSeconds / 60)
  const durationPrefix = entry.durationSource === 'estimated' ? '≈ ' : ''
  const parts = [`${model.label} · ${durationPrefix}${minutes} min`]

  if (entry.distanceKm > 0) {
    parts.push(`${entry.distanceKm.toLocaleString('de-DE')} km`)
  }

  if (entry.durationSource === 'estimated') {
    parts.push(`Dauer geschätzt (${paceHint})`)
  } else if (entry.distanceSource === 'estimated') {
    parts.push(`Distanz geschätzt (${paceHint})`)
  }

  if (entry.note) {
    parts.push(String(entry.note))
  }

  return parts.join(' · ')
}

/**
 * Chat-Einträge, die der Nutzer löschen darf: eigene Text-/Antwort-Bubbles
 * und Belohnungs-Bubbles (mit Buchungs-Verweis `refId`).
 *
 * @param {Object} entry
 * @returns {boolean}
 */
function canDeleteEntry(entry) {
  return entry?.role === 'user' &&
    (entry.kind === 'message' || entry.kind === 'reward')
}

/**
 * Klick auf das X: Text ohne Funktion wird sofort entfernt, Einträge mit
 * Buchung öffnen den Drei-Wege-Dialog.
 *
 * @param {Object} entry
 */
function requestDeleteEntry(entry) {
  if (!canDeleteEntry(entry)) {
    return
  }

  if (!entry.refId) {
    store.removeEntry(entry.id)

    return
  }

  entryToDelete.value = entry
  deleteEntryDialogOpen.value = true
}

function closeDeleteDialog() {
  deleteEntryDialogOpen.value = false
  entryToDelete.value = null
}

/** Nur den Chat-Eintrag entfernen – Statistik/XP bleiben. */
function deleteEntryChatOnly() {
  const entry = entryToDelete.value

  closeDeleteDialog()

  if (entry) {
    store.removeEntry(entry.id)
  }
}

/**
 * Chat-Eintrag **und** die zugehörige Buchung entfernen (bei Aktivitäten
 * verschwindet damit auch das XP, weil es aus der Statistik abgeleitet ist).
 */
function deleteEntryWithData() {
  const entry = entryToDelete.value

  closeDeleteDialog()

  if (!entry) {
    return
  }

  if (entry.refId) {
    activitiesStore.removeEntry(entry.refId)
  }

  store.removeEntry(entry.id)
}

function openQuickSettings() {
  quickButtonDraft.value = quickButtons.value.map(button => ({...button}))
  quickSettingsOpen.value = true
}

function saveQuickSettings() {
  store.saveQuickButtons(quickButtonDraft.value)
  quickSettingsOpen.value = false
}

function openQuickButtonEditor(button) {
  editingQuickButton.value = {...button}
  iconFilterValue.value = ''
  clearIconPreview()
  quickButtonEditorOpen.value = true
}

function applyQuickButtonEdit() {
  const edited = editingQuickButton.value

  if (!edited) {
    return
  }

  const icon = resolveIconInput(edited.icon) || 'mdi-gesture-tap-button'

  edited.icon = icon
  rememberQuickButtonIcon(icon)

  const index = quickButtonDraft.value.findIndex(
    button => button.id === edited.id
  )

  if (index !== -1) {
    quickButtonDraft.value.splice(index, 1, {
      ...edited,
      icon,
      questlineId: edited.questlineId || ''
    })
  }

  quickButtonEditorOpen.value = false
  editingQuickButton.value = null
}

function closeQuickSettings() {
  quickButtonEditorOpen.value = false
  editingQuickButton.value = null
  quickSettingsOpen.value = false
}

onMounted(async () => {
  unsubscribeStorylineEvents = onStorylineEvent(handleStorylineEvent)

  await store.loadStore()
  consumeTripSummary()
  await questlinesStore.loadStore()
  await skillTreeSettings.loadStore()
  await iconLibrary.ready

  // Subbefehl-Vorschläge (`skill:`, `workout:`) brauchen die Daten; das
  // Laden läuft im Hintergrund, die Seeds decken die erste Eingabe ab.
  void skillTreeStore.loadStore?.()
  void workoutStore.initializeSeedWorkouts?.()

  // 'session' zeigt nur die aktuelle Sitzung, 'persist' blendet alle
  // vergangenen Tage sofort ein. Der Store bleibt in beiden Modi gefüllt:
  // Mit Sync würde ein Mount-Löschen über Delete-wins die Cloud-Historie
  // der anderen Geräte mit killen. Die Begrüßung ist reine UI und landet
  // in keinem Modus im Store.
  olderDaysShown.value = store.historyMode === 'persist'
    ? olderSessionIds.value.length
    : 0

  loggedQuestlineId = ''
  loggedBlockKeys.clear()

  // Bestandsverlauf sofort sichtbar; erst neue Nachrichten animieren.
  markRevealedImmediately(displayedIds.value)
  historyRevealReady = true

  // Persistierter Verlauf: bereits geloggte Blöcke und Starts des aktuellen
  // Laufs nicht doppeln. Frühere Läufe dürfen den neuen Lauf nicht blockieren.
  for (const entry of history.value) {
    if (
      entry.sourceQuestlineId &&
      entry.sourceBlockId &&
      entry.runId === questlineRunner.runId
    ) {
      loggedBlockKeys.add(`${entry.sourceQuestlineId}:${entry.sourceBlockId}`)
    }
  }

  if (
    questlineRunner.currentId &&
    history.value.some(entry => (
      entry.kind === 'start' &&
      entry.sourceQuestlineId === questlineRunner.currentId &&
      entry.runId === questlineRunner.runId
    ))
  ) {
    loggedQuestlineId = questlineRunner.currentId
  }

  syncQuestlineHistory()
  maybeAppendQuestlineSummary()

  await scheduleLiveOptionsReveal()
  await scrollToBottom({ instant: true })

  /*
   * Default = Toolbar-Größe (klein, unten). Sobald der Nutzer einmal zieht,
   * gilt die pro Gerät gespeicherte Höhe (`hgc-config`, nicht sync) auch
   * beim nächsten Öffnen. Doppelklick setzt auf Default zurück.
   */
  await storeConfig.ready
  const storedHeight = Number(storeConfig.settings.storylineComposerHeight)

  if (storedHeight > 0) {
    composerSize.value = clampComposerSize(storedHeight)
  }

  window.addEventListener('resize', handleResizeClamp)
  window.addEventListener('orientationchange', handleResizeClamp)
})
</script>

<style scoped>
.storyline-page {
  display: flex;
  flex-direction: column;
  gap: 8px;

  overflow: hidden;
}

/* Optionaler Streifen RLG-Statusbalken über der Storyline-Karte. */
.storyline-page__status {
  flex: 0 0 auto;

  overflow-y: auto;
}

.storyline-page__wrapper {
  flex: 1 1 auto;

  height: auto;
  min-height: 0;

  align-items: stretch;
}

/*
 * Titelzeile: Der RLG-Button sitzt exakt in der Zeilenmitte, der Titel
 * klebt direkt links daneben. Beide sind absolut im Header positioniert
 * (`.wrapper-header` ist `position: relative`), damit die Mitte der Zeile
 * zählt und nicht die Mitte der Gruppe.
 */
.storyline__title-text {
  position: absolute;
  top: 50%;
  right: calc(50% + 28px);
  left: calc(16px + var(--wrapper-header-left, 0px) + 8px);

  overflow: hidden;

  cursor: pointer;
  user-select: none;

  text-align: center;

  text-overflow: ellipsis;
  white-space: nowrap;

  transform: translateY(-50%);
}

.storyline__title-short {
  display: none;
}

@media (max-width: 599px) {
  .storyline__title-full {
    display: none;
  }

  .storyline__title-short {
    display: inline;
  }

  /* Mobil: Button läuft rechts neben dem Titel mit, keine Verankerung. */
  .storyline__title-text {
    position: static;

    margin-right: 8px;

    transform: none;
  }

  .storyline__rlg-btn {
    position: static;

    display: inline-flex;

    margin-left: 8px;

    transform: rotate(var(--rlg-rotate, 0deg));

    vertical-align: middle;
  }
}

/* RLG-Icon-Button: rund, ganz vom Icon gefüllt, mittig in der Zeile. */
.storyline__rlg-btn {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;
  padding: 0;

  overflow: hidden;

  border-radius: 50%;

  opacity: 0.5;

  transform: translate(-50%, -50%) rotate(var(--rlg-rotate, 0deg));

  transition:
    transform 2.5s cubic-bezier(0.22, 0.61, 0.36, 1),
    opacity 0.65s ease;
}

.storyline__rlg-btn:hover,
.storyline__rlg-btn:focus-visible,
.storyline__rlg-btn:active,
.storyline__rlg-btn--spinning {
  opacity: 1;
}

.storyline__rlg-img {
  display: block;

  width: 100%;
  height: 100%;

  border-radius: 50%;

  object-fit: cover;
}

.storyline-page__wrapper :deep(.wrapper-card__card) {
  display: flex;
  flex-direction: column;
  height: 100%;

  /* Chat hinter dem Header endet an der Card-Innenkante – nichts läuft
   * über die Außenkante/Border der Karte hinaus. */
  overflow: hidden;
}

/*
 * Header als Frostebene: Die Section ragt unter ihn; sein Hintergrund
 * filtert den durchlaufenden Chat ab.
 *
 * WICHTIG: `backdrop-filter` ist nicht überall verfügbar (Deploy-Builds,
 * ältere WebViews). Darum liegt IMMER ein halbtransparenter Grund darunter –
 * ohne Blur bleibt der Header lesbar, statt komplett transparent zu sein.
 */
.storyline-page__wrapper :deep(.wrapper-header) {
  position: relative;
  z-index: 6;

  background: rgba(17, 17, 17, 0.72);
}

body.body--light .storyline-page__wrapper :deep(.wrapper-header) {
  background: rgba(255, 255, 255, 0.78);
}

@supports (
  (backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))
) {
  .storyline-page__wrapper :deep(.wrapper-header) {
    background: rgba(17, 17, 17, 0.45);

    backdrop-filter: brightness(50%) blur(10px);
    -webkit-backdrop-filter: brightness(50%) blur(10px);
  }

  body.body--light .storyline-page__wrapper :deep(.wrapper-header) {
    background: rgba(255, 255, 255, 0.55);
  }
}

.storyline-page__wrapper :deep(.hgc-fade-separator) {
  z-index: 5;
}

/*
 * Reflektierte Einstellung: Die Schattenbox am oberen Rand der Chat-Section
 * spiegelt den 32-px-Auslauf der History (unten) – gleiche Tiefe, nur von
 * oben. Das Fenster (Separator) bleibt frei, die Box startet an seiner
 * Unterkante.
 */
.storyline-page__wrapper :deep(.hgc-fade-separator)::after {
  height: 32px;

  /* Verdoppelt: zwei identische Rampen übereinander – die obere
   * Schattenkante der Chat-Section wird dadurch knapp doppelt so dunkel
   * (Start ~0,7 statt 0,45), gleiche Tiefe und Laufrichtung. */
  background:
    linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.45),
      rgba(0, 0, 0, 0)
    ),
    linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.45),
      rgba(0, 0, 0, 0)
    );
}

.storyline {
  position: relative;

  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0;

  /*
   * Chat hinter dem Header: Die Section reicht 66 px (Header 64 + Separator
   * 2) nach oben unter den Header; Inhalte starten dank padding darunter.
   */
  margin-top: calc(-1 * var(--storyline-under-header, 66px));
  padding: var(--storyline-under-header, 66px) 0 0;
  min-height: 0;
  overflow: hidden;
}

/* Der Archiv-Schalter schwebt über dem Chat, statt ihn nach unten zu
   schieben: Die History beginnt an der Oberkante und endet an der
   Unterkante der Section. */
.storyline__archive {
  position: absolute;

  /* Section startet unter dem gezoomten Header – Knopf darunter halten. */
  top: var(--storyline-under-header, 66px);
  right: 0;
  left: 0;
  z-index: 5;

  display: flex;
  justify-content: center;

  padding: 0;

  /* Klicks daneben gehen an den Chat durch. */
  pointer-events: none;
}

/* Dichter, gedämpfter Archiv-Schalter (30 px, 20 % Deckkraft, primary).
   Hover hebt ihn auf 70 %, damit er auffindbar bleibt. */
.storyline__archive-btn {
  height: 30px;
  min-height: 30px;
  max-height: 30px;

  padding: 0 8px;

  font-size: 11px;
  opacity: 0.2;
  transition: opacity 0.15s ease;

  /* Nur der Button selbst nimmt Klicks an (Wrapper ist durchlässig). */
  pointer-events: auto;
}

.storyline__archive-btn:hover {
  opacity: 0.7;
}

/* Zieh-Griff zwischen Verlauf und Eingabe: volle Breite, kein Inset. */
.storyline__resize {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;

  width: 100%;
  height: 24px;

  cursor: row-resize;
  touch-action: none;
}

.storyline__resize-line {
  flex: 1 1 auto;

  border-top: 1px solid color-mix(
    in srgb,
    currentColor 22%,
    transparent
  );
}

/* Griff-Knopf: bei allen Größen sichtbar, dezent (20 % Deckkraft). */
.storyline__resize-btn {
  display: inline-flex;

  width: 22px;
  height: 22px;
  min-width: 22px;
  min-height: 22px;
  padding: 0;

  border: 1px solid color-mix(
    in srgb,
    currentColor 70%,
    transparent
  );
  border-radius: 50%;

  background: transparent;

  /* Deckkraft gilt für Rand UND Icon (vorher nur fürs Icon). */
  opacity: 0.2;

  transition:
    border-color 0.3s ease,
    opacity 0.3s ease;
}

.storyline__resize-btn :deep(.q-icon) {
  color: var(--q-primary);
  font-size: 16px;
}

.storyline__resize-btn:hover,
.storyline__resize--dragging .storyline__resize-btn {
  border-color: var(--q-primary);
  opacity: 1;
}

.storyline__session-divider {
  display: flex;
  flex-direction: column;
  gap: 4px;

  padding: 4px 0;
}

.storyline__session-label {
  text-align: center;

  font-size: 11px;
  opacity: 0.6;
}

/* Tages-Trenner: Linie mit Datum-Chip in der Mitte. */
.storyline__day-line {
  display: flex;
  align-items: center;
  gap: 10px;
}

.storyline__day-line::before,
.storyline__day-line::after {
  content: '';

  flex: 1 1 auto;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 30%,
    transparent
  );
}

.storyline__day-line-label {
  flex: 0 0 auto;

  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  opacity: 0.55;
}

.storyline__session-line {
  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 30%,
    transparent
  );
}

.storyline__intro {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;

  margin: 12px 16px 8px;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 24%,
    transparent
  );
  border-radius: 10px;

  background: color-mix(
    in srgb,
    var(--q-primary) 6%,
    transparent
  );
}

.storyline__intro-text {
  flex: 1 1 auto;
  min-width: 0;
}

.storyline__intro-close {
  flex: 0 0 auto;
  margin-top: -6px;
  margin-right: -6px;
  margin-left: auto;
}

.storyline__reveal-pending {
  opacity: 0;
}

.storyline__reveal {
  animation: storyline-reveal 220ms ease both;
  animation-delay: var(--storyline-reveal-delay, 0ms);
}

@keyframes storyline-reveal {
  from {
    opacity: 0;
    transform: translateY(6px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .storyline__reveal-pending {
    opacity: 1;
  }

  .storyline__reveal {
    animation: none;
  }
}

.storyline__history {
  --storyline-history-fade: 32px;

  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 10px;

  min-height: 0;
  overflow-y: auto;

  padding: 0 8px;

  scrollbar-width: thin;
  scrollbar-color: rgba(128, 128, 128, 0.22) transparent;

  /*
   * Kein Top-Fade: Der Chat läuft unter dem Header (10 px Blur) durch
   * und wird erst an der Karten-Oberkante beschnitten. Nur zur
   * Eingabe-Seite hin faded der Verlauf über 32 px aus.
   */
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 0,
    #000 calc(100% - var(--storyline-history-fade)),
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    #000 0,
    #000 calc(100% - var(--storyline-history-fade)),
    transparent 100%
  );
}

/*
 * Ohne Hinweis-Box: Die History reicht bis an die Karten-Oberkante unter
 * den Header; der Puffer hält die erste Nachricht darunter. Mit Hinweis
 * bleibt sie in normaler Flow-Position (überdeckt die Box nicht).
 */
/*
 * Neueste oben: etwas Luft zum Separator, kein Scroll-Anchoring (sonst
 * springt der Verlauf beim Einfügen oben, statt sichtbar nach unten zu
 * rutschen).
 */
.storyline__history--top {
  overflow-anchor: none;

  padding-top: 8px;
}

.storyline:not(:has(.storyline__intro)) .storyline__history {
  position: relative;
  z-index: 1;

  margin-top: calc(-1 * var(--storyline-under-header, 66px));
  padding-top: calc(var(--storyline-under-header, 66px) + 10px);
}

.storyline:not(:has(.storyline__intro)) .storyline__history.storyline__history--top {
  padding-top: calc(var(--storyline-under-header, 66px) + 16px);
}

/*
 * Scrollbarer Puffer oben und unten: 22px + 10px Gap = 32px, damit
 * Nachrichten nicht im 32-px-Fade hängen.
 */
.storyline__history::before,
.storyline__history::after {
  content: '';

  flex: 0 0 calc(var(--storyline-history-fade) - 10px);
}

.storyline__history::-webkit-scrollbar {
  width: 6px;
}

.storyline__history::-webkit-scrollbar-track {
  background: transparent;
}

.storyline__history::-webkit-scrollbar-thumb {
  border-radius: 999px;

  background: rgba(128, 128, 128, 0.22);
}

.storyline__history::-webkit-scrollbar-thumb:hover {
  background: rgba(128, 128, 128, 0.36);
}

.storyline__entry {
  display: flex;
}

.storyline__entry--user {
  justify-content: flex-end;
  align-items: flex-start;
  gap: 10px;

  width: 100%;
}

.storyline__entry--narrator {
  justify-content: flex-start;
  align-items: flex-start;
  gap: 10px;

  width: 100%;
}

/* Kompakte Ansicht-Auswahl (User/Dev) im Kopf, links vom Zahnrad.
   Der Abstand nach rechts entspricht dem 4-px-Abstand des Wrappers
   zwischen Aktions-Cluster und Hilfe-Button. */
.storyline__view-select {
  flex: 0 0 auto;

  width: clamp(84px, 10vw, 140px);

  opacity: 0.5;
  transition: opacity 0.15s ease;
}

/* Gleicher 4-px-Abstand wie zwischen den übrigen Header-Buttons. */
.storyline__tracking-btn {
  margin: 0 4px;
}

.storyline__view-select--active {
  opacity: 1;
}

.storyline__view-select :deep(.q-field__control) {
  background: color-mix(
    in srgb,
    var(--q-primary) 6%,
    rgba(255, 255, 255, 0.06)
  );
}

/* Kein Rahmen; Hover bleibt wie der Ruhezustand. Der Fokusring liegt auf
   `:after` und bleibt primary. */
.storyline__view-select :deep(.q-field__control:before) {
  border-color: transparent;
}

.storyline__view-select :deep(.q-field__native),
.storyline__view-select :deep(.q-field__input) {
  font-size: 12px;
}

/* Ausgewählter Wert in Primary. */
.storyline__view-select :deep(.q-field__native) {
  color: var(--q-primary);
}

@media (max-width: 599px) {
  .storyline__view-select {
    width: clamp(96px, 26vw, 120px);
  }
}

/* Questline-Zusammenfassung: mittig, wie eine eigene Chat-Blase. */
.storyline__entry--rewards {
  justify-content: center;
  align-items: center;

  width: 100%;
}

.storyline__reward-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;

  max-width: min(84%, calc(100% - 68px));
  padding: 10px 14px;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 28%,
    transparent
  );
  border-radius: 12px;
  background: color-mix(
    in srgb,
    var(--q-primary) 9%,
    transparent
  );

  text-align: center;
}

.storyline__reward-heading {
  display: flex;
  align-items: center;
  gap: 5px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

/* Aktivitäts-Karte: gleiche leise Titel-Optik wie die Summary-Karten. */
.storyline__reward-heading--quiet {
  font-size: 9px;
  font-weight: 400;
  letter-spacing: 0.12em;
  opacity: 0.5;
}

.storyline__reward-details-text {
  margin-top: 6px;

  font-size: 11px;
  line-height: 1.35;

  color: color-mix(in srgb, currentColor 60%, transparent);
}

.storyline__reward-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
}

.storyline__reward-chips--secondary {
  margin-top: 6px;
}

/* Ausflug-Summary: kleiner, leiser Titel + große Reward-Zahlen. */
.storyline__reward-trip {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.storyline__reward-trip-title {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  font-size: 9px;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;

  color: currentColor;
  opacity: 0.5;
}

.storyline__reward-trip-values {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 24px;

  margin-top: 8px;
}

/* Level-Up-Karte: Farben der Level-Up-Animation, ohne Titel. */
.storyline__reward-levelup {
  --level-color: #ffb01c;
  --level-dark: #8c610f;

  font-size: 3.4rem;
  font-weight: 800;
  line-height: 1;
  white-space: nowrap;

  background: linear-gradient(
    180deg,
    #ffffff 0%,
    var(--level-color) 58%,
    var(--level-dark) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;

  filter:
    drop-shadow(0 0 4px var(--level-color))
    drop-shadow(0 0 10px color-mix(in srgb, var(--level-color) 70%, transparent));

  animation: levelup-breathe 2.8s ease-in-out infinite;
  will-change: transform, filter;
}

/* „Atmen": Größe und Glow pulsieren gemeinsam. */
@keyframes levelup-breathe {
  0%,
  100% {
    transform: scale(0.96);

    filter:
      drop-shadow(0 0 3px var(--level-color))
      drop-shadow(0 0 8px color-mix(in srgb, var(--level-color) 45%, transparent));
  }

  50% {
    transform: scale(1.06);

    filter:
      drop-shadow(0 0 7px var(--level-color))
      drop-shadow(0 0 20px color-mix(in srgb, var(--level-color) 85%, transparent));
  }
}

@media (prefers-reduced-motion: reduce) {
  .storyline__reward-levelup,
  .storyline__reward-levelup-sub {
    animation: none;
  }
}

/* Untertitel wie `.floating-reward__sub` der Animation. */
/* Zweite Zeile im „Mastered"-Gold: Gold-Wash ohne Rahmen,
   dazu der pulsierende Gold-Glow (Shimmer). */
.storyline__reward-levelup-sub {
  margin-top: -2px;
  padding: 4px 14px;

  border-radius: 12px;

  background:
    radial-gradient(
      68% 130% at 24% -12%,
      rgba(255, 252, 232, 0.35) 0%,
      rgba(255, 240, 190, 0.12) 42%,
      transparent 70%
    ),
    linear-gradient(
      118deg,
      rgba(88, 64, 14, 0.55) 0%,
      rgba(150, 112, 26, 0.42) 24%,
      rgba(255, 244, 200, 0.32) 39%,
      rgba(190, 144, 16, 0.4) 51%,
      rgba(104, 78, 18, 0.5) 70%,
      rgba(214, 172, 66, 0.35) 86%,
      rgba(96, 72, 16, 0.55) 100%
    );

  font-size: 1.7rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;

  color: #ffb01c;
  text-shadow: 0 1px 2px rgba(88, 64, 14, 0.55);

  box-shadow: 0 0 16px rgba(246, 196, 83, 0.8);
  animation: levelup-badge-shimmer 5.5s ease-in-out infinite;
}

@keyframes levelup-badge-shimmer {
  0%,
  100% {
    box-shadow: 0 0 16px rgba(246, 196, 83, 0.8);
  }

  50% {
    box-shadow: 0 0 20px rgba(255, 216, 115, 0.9);
  }
}

/* Quellen-Zeile unter den Chips (Ausflug-Summary). */
.storyline__reward-sources {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 2px;

  margin-top: 6px;

  font-size: 10px;
  opacity: 0.7;
}

.storyline__reward-source {
  display: block;

  white-space: normal;
  overflow-wrap: anywhere;
}

.storyline__reward-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;

  padding: 2px 8px;

  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  border-radius: 999px;

  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.storyline__reward-chip--xp {
  color: var(--q-primary);
}

.storyline__reward-chip--mastery {
  color: #f0a33c;
}

.storyline__reward-chip--skill {
  color: #4cc7e8;
}

.storyline__reward-chip--level {
  color: var(--q-positive);
}

.storyline__reward-chip--mastered {
  color: #e6c14b;
}

.storyline__reward-chip--points {
  color: #ab8df0;
}

.storyline__reward-chip--quests {
  color: color-mix(in srgb, currentColor 78%, transparent);
}

.storyline__reward-chip--minutes {
  color: #6fb1ff;
}

.storyline__reward-chip--trigger {
  color: color-mix(in srgb, currentColor 82%, transparent);
}

.storyline__reward-chip--reps {
  color: #8fd6a0;
}

.storyline__reward-chip--sessions {
  color: #7fd4c6;
}

.storyline__reward-chip--food {
  color: #e88f6b;
}

/* Dev-Modus: Rechnung/Basis unter den Chips. */
/* Test-Karte: gestrichelte Kante + „simuliert"-Label. */
.storyline__reward-card--test {
  border-style: dashed;
}

.storyline__reward-test-label {
  margin-left: auto;

  font-size: 9px;
  font-weight: 400;
  letter-spacing: 0.14em;
  text-transform: uppercase;

  color: currentColor;
  opacity: 0.45;
}

.storyline__reward-test-close {
  opacity: 0.55;
}

/* „Mehr anzeigen" unter den Werten/Chips + aufklappbare Details. */
/* Aufklapp-Chevron: volle Breite am unteren Rand, etwas Padding. */
.storyline__reward-more {
  display: flex;
  justify-content: stretch;

  width: 100%;
  margin-top: 6px;
  padding: 0 6px 2px;
}

.storyline__reward-more-btn {
  width: 100%;
}

.storyline__reward-details {
  width: 100%;
  margin-top: 6px;
  padding-top: 6px;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 18%,
    transparent
  );

  font-size: 10px;
  line-height: 1.4;
  text-align: left;
  opacity: 0.72;
}

.storyline__reward-dev-line-text {
  display: block;
}

.storyline__reward-dev {
  display: flex;
  flex-direction: column;
  gap: 4px;

  width: 100%;
  margin-top: 4px;
  padding-top: 6px;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 18%,
    transparent
  );

  font-size: 10px;
  line-height: 1.4;
  text-align: left;
  opacity: 0.72;
}

.storyline__reward-dev-title {
  display: block;

  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.storyline__reward-dev-line {
  display: block;
}

.storyline__narrator-avatar,
.storyline__user-avatar {
  display: flex;
  flex: 0 0 58px;
  align-items: center;
  justify-content: center;

  width: 58px;
  height: 58px;
  overflow: hidden;

  border-radius: 50%;

  background: color-mix(
    in srgb,
    var(--q-primary) 14%,
    transparent
  );
  color: var(--q-primary);
}

.storyline__user-avatar {
  background: color-mix(
    in srgb,
    var(--q-secondary) 16%,
    transparent
  );
  color: var(--q-secondary);
}

.storyline__bubble {
  position: relative;

  max-width: 84%;

  padding: 8px 12px;

  border: 1px solid color-mix(
    in srgb,
    currentColor 16%,
    transparent
  );
  border-radius: 12px;

  background: color-mix(
    in srgb,
    var(--q-primary) 8%,
    transparent
  );
}

.storyline__entry--narrator .storyline__bubble {
  flex: 0 1 auto;
  max-width: min(84%, calc(100% - 68px));
}

.storyline__entry--user .storyline__bubble {
  flex: 0 1 auto;
  max-width: min(84%, calc(100% - 68px));
}

.storyline__entry--narrator .storyline__meta,
.storyline__entry--user .storyline__meta {
  font-size: 13px;
}

.storyline__entry--user .storyline__meta {
  justify-content: flex-end;
}

/* Antwortfenster: Hinweis links, Profilname rechts am Profilbild. */
.storyline__bubble--options .storyline__meta {
  justify-content: space-between;
}

.storyline__bubble--options .storyline__response-label {
  order: -1;
  margin-right: 6px;
  margin-left: 0;
}

.storyline__response-label {
  margin-left: 6px;

  font-size: 10px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.55;
}

.storyline__response-options {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;

  margin-top: 4px;
}

.storyline__response-controls {
  display: grid;
  align-items: center;
  gap: 6px;

  margin-top: 6px;
  padding-top: 6px;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 16%,
    transparent
  );
}

.storyline__response-controls--both {
  grid-template-columns:
    minmax(0, 4fr)
    minmax(0, 2fr)
    minmax(0, 4fr);
}

.storyline__response-controls--forward,
.storyline__response-controls--back {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}

.storyline__response-controls--close {
  grid-template-columns: minmax(0, 1fr);
}

.storyline__control-btn {
  width: 100%;
  min-width: 0;
}

.storyline__control-btn--icon {
  justify-self: center;

  width: auto;
}

/* Eigener Profilname bleibt vollständig sichtbar (kein Ellipsis). */
.storyline__entry--user .storyline__narrator-name {
  flex: 0 1 auto;
  min-width: 0;
  max-width: none;
  overflow: visible;

  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}

.storyline__entry--user .storyline__bubble {
  background: color-mix(
    in srgb,
    var(--q-primary) 18%,
    transparent
  );
}

/*
 * Aktivitäts-Belohnung als zentrierte Karte: XP groß in der Reward-Farbe,
 * darunter klein und grau die erkannten Daten, rechts oben Zeit + Löschen.
 */
.storyline__reward-card--activity {
  position: relative;

  max-width: min(60%, 320px);
  padding: 8px 12px;

  border-color: color-mix(in srgb, #21daeb 35%, transparent);
  background: color-mix(in srgb, #21daeb 10%, transparent);
}

.storyline__reward-time {
  margin-left: auto;

  font-size: 10px;
  font-weight: 400;
  opacity: 0.6;
}

.storyline__meta {
  display: flex;
  align-items: center;
  gap: 6px;

  margin-bottom: 3px;

  font-size: 11px;
  opacity: 0.72;
}

.storyline__time {
  margin-left: auto;

  font-size: 10px;
  opacity: 0.6;
}

/*
 * Kleine runde X-Buttons in der History (native <button>: Quasars runde
 * Buttons bringen min-width/Innenabstände mit, die das Icon verschieben).
 * Größe exakt 18 px (Touch 26 px), keine Border (überschreibt auch den
 * globalen Dark-Mode-Button-Rahmen), Icon per inset + auto-Margin mittig.
 */
.storyline__entry-delete,
.storyline__welcome-close {
  position: relative;

  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;

  width: 18px;
  height: 18px;
  min-width: 18px;
  min-height: 18px;
  max-width: 18px;
  max-height: 18px;

  margin: 0;
  padding: 0;

  border: 0 !important;
  border-radius: 50%;

  background: transparent;

  line-height: 1;
  vertical-align: middle;

  cursor: pointer;
  -webkit-tap-highlight-color: transparent;

  transition: opacity 0.15s ease;
}

.storyline__entry-delete {
  color: var(--q-negative);
  opacity: 0;

  /* Kein Rahmen, keine Kapsel: nur das nackte X. */
  border: 0 !important;
  background: transparent;
  box-shadow: none;
}

.storyline__welcome-close {
  color: var(--q-primary);
  opacity: 0.6;
}

/* Icon exakt mittig: feste Kanten + automatische Ränder zentrieren exakt. */
.storyline__entry-delete :deep(.q-icon),
.storyline__welcome-close :deep(.q-icon) {
  position: absolute;
  inset: 0;

  margin: auto;
}

.storyline__entry:hover .storyline__entry-delete,
.storyline__entry-delete:focus-visible,
.storyline__welcome-close:hover,
.storyline__welcome-close:focus-visible {
  opacity: 1;

  /* Ganz leichter Primary-Schein, nur bei Hover/Fokus. */
  box-shadow: 0 0 4px color-mix(
    in srgb,
    var(--q-primary) 30%,
    transparent
  );
}

/*
 * Touch-Geräte haben keinen Hover – der X-Button wäre unsichtbar und
 * zu klein. Dort dauerhaft sichtbar (leicht gedämpft) und antipp-freundlich.
 */
@media (hover: none) {
  .storyline__entry-delete {
    width: 26px;
    height: 26px;
    min-width: 26px;
    min-height: 26px;
    max-width: 26px;
    max-height: 26px;

    opacity: 0.65;
  }

  .storyline__entry-delete:active {
    opacity: 1;
  }
}

.storyline-delete-dialog {
  width: 440px;
  max-width: 92vw;
}

.storyline-delete-dialog__actions {
  flex-wrap: wrap;
  gap: 4px;
}

.storyline__questline-title {
  max-width: 38%;
  overflow: hidden;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.storyline__avatar {
  width: 100%;
  height: 100%;

  border-radius: 50%;
}

.storyline__narrator-name {
  /* Bis ~20 Zeichen voll sichtbar, danach Ellipsis (Narrator-Name). */
  flex: 0 0 auto;
  max-width: 20ch;
  overflow: hidden;

  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.storyline__text {
  font-size: 14px;
  line-height: 1.5;

  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.storyline__text--rich {
  white-space: normal;
}

/* Vor/Zurück-Pfeile unter dem Text der aktuellen Narrator-Bubble. */
.storyline__bubble-nav {
  display: flex;
  justify-content: space-between;

  margin-top: 6px;
  padding: 0 2px;
}

.storyline__bubble-nav-btn {
  opacity: 0.55;
}

.storyline__bubble-nav-btn:hover {
  opacity: 1;
}

.storyline__text--help :deep(p) {
  margin: 0 0 6px;
}
.storyline__text--help :deep(p:last-child) {
  margin-bottom: 0;
}

.storyline__text--help :deep(ul) {
  margin: 4px 0 8px;
  padding-left: 20px;
}

.storyline__text--help :deep(li) {
  margin-bottom: 6px;
}

.storyline__text--help :deep(li:last-child) {
  margin-bottom: 0;
}

/* Hilfe-Dialog (session-only): scrollbarer Inhalt, ruhige Breite. */
.storyline-help-dialog {
  width: 560px;
  max-width: 92vw;
}

.storyline-help-dialog__body {
  max-height: 60vh;

  overflow-y: auto;
}

.storyline__event {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 2px 8px;

  font-size: 12px;
  opacity: 0.72;
}

/* User-Seite: gespiegelt, rechts verankert, Pfeil zeigt nach links. */
.storyline__event--user {
  justify-content: flex-end;
}

.storyline__event--clickable {
  cursor: pointer;
}

.storyline__event--clickable:hover {
  opacity: 1;
}

.storyline__event-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* Uhrzeit direkt am Label, klein, grau, auf der Zeile zentriert. */
.storyline__event-time {
  flex: 0 0 auto;

  padding-left: 6px;

  font-size: 10px;
  color: color-mix(in srgb, currentColor 80%, transparent);
}

.storyline__event--user .storyline__event-time {
  padding: 0 6px 0 0;
}

.storyline__dev-chip {
  padding: 0 4px;

  border-radius: 4px;

  background: color-mix(
    in srgb,
    var(--q-primary) 22%,
    transparent
  );

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.storyline__options {
  display: flex;
  flex-direction: column;
  gap: 4px;

  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 20%,
    transparent
  );
}

.storyline__option {
  display: flex;
  align-items: baseline;
  gap: 6px;

  font-size: 13px;
}

.storyline__option-title {
  font-weight: 500;
}

.storyline__option-detail {
  font-size: 11px;
  opacity: 0.65;
}

.storyline-view-menu {
  width: min(400px, 92vw);
}

/* Schmale Stil-Leiste über dem Design-Abschnitt (Karten-Stil-Zyklus). */
.storyline-view-menu__stylebar {
  display: flex;
  justify-content: flex-end;
  align-items: center;

  min-height: 30px;
  padding: 2px 10px;

  border-bottom: 1px solid rgba(128, 128, 128, 0.18);
}

.storyline-view-menu__section {
  display: flex;
  flex-direction: column;
  gap: 8px;

  padding: 4px 16px 14px;
}

/* Zurückgeholte Begrüßung: unaufdringlicher Text-Button im Design-Menü. */
.storyline-view-menu__restore-greeting {
  justify-content: flex-start;

  margin-top: 2px;
  padding-right: 0;
  padding-left: 0;

  font-size: 12px;
  color: var(--q-primary);
}

.storyline-narrator-settings {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.storyline-narrator-settings__fields {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 6px;

  min-width: 0;
}

.storyline-narrator-settings__preview {
  flex: 0 0 auto;

  width: 88px;
  min-height: 88px;

  border-radius: 10px;
}

.storyline-narrator-settings__preview-error {
  display: flex;
  align-items: center;
  justify-content: center;

  height: 100%;
  padding: 4px;

  text-align: center;
  opacity: 0.65;
}

.storyline__composer {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;

  /*
   * Oben ausgerichtet: Die Toolzeile hängt direkt unter dem Zieh-Griff und
   * wandert mit ihm – nach unten bis der Inhalt den Kartenrand berührt,
   * nach oben bis der Verlauf 50 % der Höhe erreicht.
   */
  justify-content: flex-start;
  gap: 8px;

  /*
   * Kein Extra-Padding oben: Die Toolbar-Section startet exakt in der Höhe,
   * die die Toolbar braucht, und sitzt unten. Nur die Android-Gestenleiste
   * bekommt ihren Mindestabstand.
   */
  padding: 0 16px max(16px, env(safe-area-inset-bottom));
}

.storyline__quick {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.storyline__quick-head {
  position: relative;

  display: flex;
  align-items: center;
  gap: 6px;
}

/*
 * Mitte der ersten Toolbar-Zeile: zwei Icon-Buttons, um die 50-%-Linie
 * zentriert (Musik links, Videos rechts).
 */
.storyline__quick-center {
  position: absolute;
  top: 50%;
  left: 50%;

  z-index: 1;

  display: flex;
  align-items: center;
  gap: 6px;

  transform: translate(-50%, -50%);
}

/*
 * Design D (aus der Design-Test-Seite, Kopie D): breiter, heller Glow nur
 * im Hover – Musik, Videos, Aktivitäten und der Befehls-Button im Input.
 * Der Journal-Button bleibt bei Design J (GlowIconButton).
 */
.storyline__glow-d {
  padding: 0;

  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    transform 0.3s ease,
    filter 0.3s ease;
}

.storyline__glow-d:hover {
  background: color-mix(in srgb, var(--q-primary) 22%, transparent);
  box-shadow:
    0 0 10px color-mix(in srgb, var(--q-primary) 50%, white),
    0 0 26px color-mix(in srgb, var(--q-primary) 70%, transparent),
    0 0 52px color-mix(in srgb, var(--q-primary) 45%, transparent) !important;
  transform: scale(1.15);
  filter: brightness(1.15) saturate(1.1);
}

/*
 * „Schnellstart"-Label vertikal mittig auf der Kopfleiste – gleiche
 * Zeilenhöhe wie die Buttons, ohne Text-Caption-Versatz.
 */
.storyline__quick-label {
  display: inline-flex;
  align-items: center;

  font-size: 12px;
  line-height: 1;

  color: rgba(128, 128, 128, 0.9);
}

.storyline__quick-settings {
  margin-left: auto;
}

.storyline__quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.storyline__quick-button-btn {
  min-width: 0;
  min-height: 0;
  padding: 4px 8px;
}

/* Auswahl-Menü bei mehreren Aktionen: klappt über dem Schnellzugriff auf. */
.storyline__quick-menu {
  min-width: 240px;
  max-width: 320px;
}

/* Antwort-Fläche innerhalb eines q-menus (Menü-Optik, kein Bubble-Rand). */
.storyline__live-menu {
  min-width: 240px;
  max-width: min(340px, 88vw);

  padding: 10px 12px;
}

/* Inhalt linksbündig: Icon immer links, Titel direkt daneben. */
.storyline__quick-button-btn :deep(.q-btn__content) {
  justify-content: flex-start;
  align-items: flex-start;
  gap: 5px;
}

.storyline__quick-button-btn :deep(.q-btn__content > .q-icon) {
  margin: 0;
}

.storyline__quick-button {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;

  line-height: 1.05;
  text-align: left;
}

.storyline__quick-button-title {
  max-width: 100%;
  overflow: hidden;

  font-size: 0.75rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.storyline__quick-button-subtitle {
  max-width: 100%;
  overflow: hidden;

  margin-top: 1px;

  font-size: 0.6rem;
  font-weight: 400;
  opacity: 0.55;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.storyline__input-wrap {
  position: relative;

  display: flex;
  align-items: center;
  gap: 6px;
}

.storyline__input {
  flex: 1 1 auto;
  min-width: 0;
}

/* Pin-Button im Befehlsmenü: ruhig grau, aktiv primary. */
.storyline__pin-btn {
  color: currentColor;
  opacity: 0.3;
}

.storyline__pin-btn--active {
  color: var(--q-primary);
  opacity: 1;
}

/*
 * Befehls-Menü: dichte flache Liste, etwas Abstand zum Bildschirmrand
 * (offset am Anker + max-width).
 */
.storyline__commands {
  max-width: calc(100vw - 32px);
  border-radius: 14px;
}

.storyline__commands-list {
  max-height: 62vh;
  padding: 2px;
  overflow-y: auto;
}

.storyline__command {
  min-height: 0;
  padding: 2px 6px;

  border-radius: 8px;

  line-height: 1.15;
}

/* Synonym-Zeile: klein, grau, kompakt. */
.storyline__command :deep(.q-item__label--caption) {
  margin-top: 0;

  font-size: 9px;
  line-height: 1.2;
  opacity: 0.55;
}

/* Avatar/Icon kompakt halten, damit viele Zeilen passen. */
.storyline__commands-list :deep(.q-item__section--avatar) {
  min-width: 22px;
  padding-right: 4px;
}

.storyline__commands-list :deep(.q-item__section) {
  min-height: 0;
}

/* Tier-Überschriften im Befehls-Menü (nur dort, nicht in der Autocomplete). */
.storyline__commands-tier {
  padding: 4px 8px 1px;

  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  color: color-mix(in srgb, var(--q-primary) 70%, currentColor);
}

.storyline__commands-sep {
  margin: 2px 8px;
  opacity: 0.4;
}

.storyline__command-icon {
  color: inherit;
  opacity: 0.75;
}

.storyline__command-cmd {
  margin-left: 0;
  padding: 0 4px;
  border-radius: 5px;
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  color: var(--q-primary);
  font-size: 9px;
  letter-spacing: 0.02em;
}

.storyline__command-alt {
  margin-left: 6px;
}

/* Tag-Badges in der Befehlsliste. */
.storyline__command-tag {
  margin-left: 4px;
  padding: 1px 5px;

  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  vertical-align: middle;
  opacity: 0.85;
}

.storyline__send {
  flex: 0 0 auto;
}

.storyline__suggestions {
  min-width: 0;
  max-width: 100%;
}

.storyline__synonyms {
  font-size: 10px;
  opacity: 0.65;
}

/* Bester Estimate: leicht hervorgehoben, mit TAB-Hinweis. */
.storyline__suggestion--main {
  background: color-mix(
    in srgb,
    var(--q-primary) 10%,
    transparent
  );

  box-shadow: inset 2px 0 0 var(--q-primary);
}

.storyline__suggestion-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;

  height: 14px;
  margin-left: 6px;
  padding: 0 4px;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 55%,
    transparent
  );
  border-radius: 3px;

  font-size: 9px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: 0.06em;

  color: var(--q-primary);
  vertical-align: 1px;
}

.storyline__suggestion-tab :deep(.q-icon) {
  display: block;

  margin: 0;

  font-size: 10px;
  line-height: 1;
}

/* Aktiver Tag-Filter über der Vorschlagsliste. */
.storyline__suggestions-tag {
  display: flex;
  align-items: center;
  gap: 5px;

  padding: 6px 12px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;

  color: var(--q-primary);
  opacity: 0.85;
}

.storyline-quick-dialog {
  width: min(520px, 95vw);
}

.storyline-quick-dialog__header,
.storyline-quick-editor__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.storyline-quick-dialog__body,
.storyline-quick-editor__body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.storyline-quick-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.storyline-quick-list__item {
  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;

  padding: 2px 4px;
}

.storyline-quick-list__drag {
  cursor: grab;
  opacity: 0.6;
}

.storyline-quick-list__drag:active {
  cursor: grabbing;
}

.storyline-quick-editor {
  width: min(420px, 95vw);
}

@media (max-width: 599px) {
  .storyline__history {
    max-height: 42vh;
  }

  .storyline__bubble {
    max-width: 92%;
  }

  .storyline__suggestions {
    min-width: 0;
  }

  /* Mobil: 2×4 ohne Untertitel; Icon bleibt links vom Titel. */
  .storyline__quick-grid {
    gap: 4px;
  }

  .storyline__quick-button-btn {
    padding: 4px 3px;
  }

  .storyline__quick-button-btn :deep(.q-btn__content) {
    align-items: center;
    gap: 3px;
  }

  .storyline__quick-button-btn :deep(.q-btn__content > .q-icon) {
    font-size: 16px;
  }

  .storyline__quick-button {
    align-items: flex-start;
    text-align: left;
  }

  .storyline__quick-button-title {
    font-size: 0.68rem;
    white-space: normal;
  }

  .storyline__quick-button-subtitle {
    display: none;
  }
}

/* Kompakter, read-only Tagesrückblick („Heute geschafft“). */
.storyline__review-card {
  display: flex;
  flex-direction: column;
  gap: 8px;

  width: min(100%, 420px);
  padding: 12px 14px;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 28%,
    transparent
  );
  border-radius: 12px;
  background: color-mix(
    in srgb,
    var(--q-primary) 8%,
    transparent
  );
}

.storyline__review-head {
  display: flex;
  align-items: center;
  gap: 6px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.storyline__review-time {
  margin-left: auto;
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0;
  opacity: 0.55;
}

.storyline__review-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.storyline__review-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: 7px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 5%, transparent);
}

.storyline__review-label {
  font-size: 10px;
  opacity: 0.6;
}

.storyline__review-value {
  overflow: hidden;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.storyline__review-details {
  font-size: 10px;
  opacity: 0.62;
}

.storyline__review-summary {
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.8;
}

@media (max-width: 599px) {
  .storyline__review-grid {
    gap: 5px;
  }

  .storyline__review-stat {
    padding: 6px 5px;
  }

  .storyline__review-value {
    font-size: 11px;
  }
}
</style>
