<template>
  <q-page
    :style-fn="pageStyle"
    class="storyline-page"
  >
    <wrapper-card class="storyline-page__wrapper">
      <wrapper-header
        title="Storyline"
        enable-back-button
      >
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
            dense
            no-caps
            color="primary"
            :icon="showOlder
              ? 'mdi-archive-arrow-down-outline'
              : 'mdi-archive-arrow-up-outline'"
            :label="showOlder
              ? 'Nur Session anzeigen'
              : 'Ältere Nachrichten laden'"
            @click="showOlder = !showOlder"
          >
            <q-tooltip>
              {{ showOlder
                ? 'Vergangene Sessions ausblenden'
                : 'Vergangene Sessions aus der Historie anzeigen' }}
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
          aria-live="polite"
        >
          <template
            v-for="entry in displayedHistory"
            :key="entry.id"
          >
            <div
              v-if="entry.kind === 'session'"
              class="storyline__session-divider"
              :class="revealClass(entry.id)"
              :style="revealStyle(entry.id)"
            >
              <div class="storyline__session-label">
                Ende der Session · {{ formatDateTime(entry.sessionEndAt) }}
              </div>

              <div class="storyline__session-line"/>

              <div class="storyline__session-label">
                Anfang der Session · {{ formatDateTime(entry.sessionStartAt) }}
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
                <div class="storyline__reward-heading">
                  <q-icon name="mdi-trophy-outline" size="16px"/>
                  <span>Diese Questline</span>
                </div>

                <div class="storyline__reward-chips">
                  <span
                    v-for="chip in buildQuestlineRewardChips(entry.rewards)"
                    :key="chip.key"
                    class="storyline__reward-chip"
                    :class="`storyline__reward-chip--${chip.tone}`"
                  >
                    <q-icon :name="chip.icon" size="14px"/>
                    {{ chip.text }}
                  </span>
                </div>

                <div
                  v-if="viewMode === 'dev' && entry.rewards?.breakdown
                    && (entry.rewards.breakdown.xp?.length
                      || entry.rewards.breakdown.mastery?.length)"
                  class="storyline__reward-dev"
                >
                  <div v-if="entry.rewards.breakdown.xp?.length">
                    <span class="storyline__reward-dev-title">XP</span>
                    <span
                      v-for="line in entry.rewards.breakdown.xp"
                      :key="line"
                      class="storyline__reward-dev-line"
                    >{{ line }}</span>
                  </div>

                  <div v-if="entry.rewards.breakdown.mastery?.length">
                    <span class="storyline__reward-dev-title">Mastery</span>
                    <span
                      v-for="line in entry.rewards.breakdown.mastery"
                      :key="line"
                      class="storyline__reward-dev-line"
                    >{{ line }}</span>
                  </div>
                </div>

                <div
                  v-if="entry.rewards?.levelTo > entry.rewards?.levelFrom"
                  class="storyline__reward-level"
                >
                  Level {{ entry.rewards.levelFrom }} → {{ entry.rewards.levelTo }}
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
            v-if="showLiveChat"
            :key="liveOptionsRevealId"
            class="storyline__entry storyline__entry--user"
            :class="revealClass(liveOptionsRevealId)"
            :style="revealStyle(liveOptionsRevealId)"
          >
            <div class="storyline__bubble storyline__bubble--options">
              <div class="storyline__meta">
                <span class="storyline__narrator-name">
                  {{ userDisplayName }}
                </span>

                <span class="storyline__response-label">
                  {{ liveOptionsLabel }}
                </span>
              </div>

              <div
                v-if="liveSuggestionsLoading"
                class="row items-center q-gutter-xs"
              >
                <q-spinner-dots size="16px"/>
                <span class="text-caption">Wird berechnet …</span>
              </div>

              <div
                v-else-if="liveSuggestions.length"
                class="storyline__response-options"
              >
                <QuestlineResponseButton
                  v-for="suggestion in liveSuggestions"
                  :key="suggestion.id"
                  :title="suggestion.title"
                  :meta="suggestionMeta(suggestion)"
                  dense
                  @select="handleLiveSuggestion(suggestion)"
                />
              </div>

              <div
                v-else-if="liveResponses.length"
                class="storyline__response-options"
              >
                <QuestlineResponseButton
                  v-for="response in liveResponses"
                  :key="response.id"
                  :title="responseTitle(response)"
                  :meta="responseMeta(response, {surface: 'inline'})"
                  :disable="!liveActions.isResponseActionable(response)"
                  :tooltip="liveActions.responseTooltip(response)"
                  dense
                  @select="handleLiveResponse(response)"
                />
              </div>

              <div
                v-else-if="liveSuggestionNotice"
                class="text-caption text-grey-6"
              >
                {{ liveSuggestionNotice }}
              </div>

              <div
                class="storyline__response-controls"
                :class="`storyline__response-controls--${liveControlLayout}`"
              >
                <q-btn
                  v-if="!questlineRunner.isFirstStep || hasSurfaceBack"
                  class="toolbar-btn storyline__control-btn"
                  flat
                  dense
                  no-caps
                  color="primary"
                  icon="mdi-arrow-left"
                  label="Zurück"
                  @click.stop="goLiveBack"
                />

                <q-btn
                  class="toolbar-btn storyline__control-btn"
                  :class="{
                    'storyline__control-btn--icon':
                      liveControlLayout === 'both'
                  }"
                  flat
                  dense
                  no-caps
                  color="primary"
                  :round="liveControlLayout === 'both'"
                  icon="mdi-close"
                  :label="liveControlLayout === 'both' ? '' : 'Schließen'"
                  aria-label="Schließen"
                  @click.stop="questlineRunner.close()"
                >
                  <q-tooltip v-if="liveControlLayout === 'both'">
                    Schließen
                  </q-tooltip>
                </q-btn>

                <q-btn
                  v-if="!questlineRunner.isLastStep"
                  class="toolbar-btn storyline__control-btn"
                  flat
                  dense
                  no-caps
                  color="primary"
                  icon-right="mdi-arrow-right"
                  label="Weiter"
                  @click.stop="goLiveNext"
                />
              </div>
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

        <div class="storyline__composer">
          <div class="storyline__quick">
            <div class="storyline__quick-head">
              <q-btn
                class="toolbar-btn storyline__journal-btn"
                flat
                round
                dense
                color="primary"
                icon="mdi-notebook-outline"
                aria-label="Journal öffnen"
                to="/journal"
              >
                <q-tooltip>Journal</q-tooltip>
              </q-btn>

              <span class="text-caption text-grey-6">Schnellstart</span>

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

                <!-- Mehrere Aktionen ohne Dialog: Auswahl klappt über dem Button auf. -->
                <q-menu
                  v-if="quickMenuActionsFor(button).length"
                  :model-value="quickMenuOpenId === button.id"
                  anchor="top middle"
                  self="bottom middle"
                  :offset="[0, -8]"
                  class="storyline__quick-menu"
                  @update:model-value="value => !value && closeQuickMenu()"
                >
                  <q-list dense padding>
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
          </div>

          <div class="storyline__input-wrap">
            <q-input
              ref="messageInputRef"
              v-model="message"
              class="storyline__input"
              outlined
              dense
              hide-bottom-space
              :error="inputError"
              error-message="Bitte einen Vorschlag auswählen."
              placeholder="Schreibe z. B. wake, sleep oder task …"
              aria-label="Storyline-Eingabe"
              @update:model-value="handleInput"
              @focus="openSuggestions"
              @blur="handleBlur"
              @keydown.enter.exact.prevent="sendMessage"
            >
              <template #prepend>
                <q-icon name="mdi-chat-processing-outline" size="18px"/>
              </template>
            </q-input>

            <q-btn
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
              anchor="top left"
              self="bottom left"
              :offset="[0, 6]"
              no-focus
              no-refocus
              class="storyline__suggestions"
            >
              <q-list dense>
                <q-item
                  v-for="intent in suggestions"
                  :key="intent.value"
                  clickable
                  v-close-popup
                  @click="pickIntent(intent)"
                >
                  <q-item-section avatar>
                    <q-icon :name="intent.icon" size="18px"/>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>{{ intent.label }}</q-item-label>
                    <q-item-label caption>
                      {{ intent.description }}
                    </q-item-label>
                    <q-item-label caption class="storyline__synonyms">
                      {{ intent.synonyms.join(' · ') }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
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
  </q-page>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {useRouter} from 'vue-router'
import {VueDraggable} from 'vue-draggable-plus'

import RichTextView from '@/components/general/RichTextView.vue'
import TrackingPointsButton from '@/components/general/TrackingPointsButton.vue'
import LanguageTextEditorButton from '@/components/general/LanguageTextEditorButton.vue'
import QuestlineResponseButton from '@/components/questlines/QuestlineResponseButton.vue'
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
  parseWalkInput,
  trackWalkActivity
} from '@/services/activities/walkTracking'
import {useToolSurfaceHistory} from '@/composables/useToolSurfaceHistory'
import {useQuestlineRewards} from '@/composables/useQuestlineRewards'
import {
  buildQuestlineRewardBreakdown,
  buildQuestlineRewardChips
} from '@/data/questlineRewardChips'
import {useQuestlineResponsePresentation} from '@/composables/useQuestlineResponsePresentation'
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
  STORYLINE_INTENTS,
  filterStorylineIntents,
  resolveStorylineIntentExact
} from '@/data/storyline/storylineIntents'
import {onStorylineEvent} from '@/data/storyline/storylineEvents'
import {useStoreIconLibrary} from '@/stores/icons/storeIconLibrary'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'
import {useCharacterProfileStore} from '@/stores/profile/storeCharacterProfile'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'
import {
  MDI_LIBRARY_URL,
  isMdiIconAvailable,
  normalizeMdiIconName
} from '@/utils/iconUtils'
import {showNotification} from '@/utils/notificationHelper'
import {isRichTextEmpty} from '@/utils/richText'
import {readImageFileAsDataUrl} from '@/utils/imageUtils'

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
  {label: 'Pro Öffnung leeren', value: 'session'},
  {label: 'Verlauf behalten', value: 'persist'}
]

const store = useStoreStoryline()
const {history, quickButtons} = storeToRefs(store)

// Persistierter Ansichtsmodus: User = nur Dialoge/Aktionen, Dev = Details.
const viewMode = computed({
  get: () => store.viewMode,
  set: value => store.setViewMode(value)
})

const historyMode = computed({
  get: () => store.historyMode,
  set: value => store.setHistoryMode(value)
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

const visibleHistory = computed(() => {
  const scoped = showOlder.value
    ? visibleEntries.value
    : visibleEntries.value.filter(
      entry => entry.sessionId === currentSessionId
    )

  return viewMode.value === 'dev'
    ? withSessionSeparators(scoped)
    : scoped
})

const displayedHistory = computed(() => [
  ...STORYLINE_WELCOME_MESSAGES.map((text, index) => ({
    id: `greeting-${index}`,
    role: 'narrator',
    text,
    intent: '',
    questlineTitle: '',
    kind: 'message',
    visibility: 'user',
    options: [],
    at: null
  })),
  ...visibleHistory.value
])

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

const liveControlLayout = computed(() => {
  const hasBack = !questlineRunner.isFirstStep || hasSurfaceBack.value
  const hasForward = !questlineRunner.isLastStep

  if (hasBack && hasForward) {
    return 'both'
  }

  if (hasForward) {
    return 'forward'
  }

  if (hasBack) {
    return 'back'
  }

  return 'close'
})

const questlinesStore = useStoreQuestlines()
const questlineRunner = useStoreQuestlineRunner()
const skillTreeSettings = useSkillTreeSettingsStore()
const profileStore = useCharacterProfileStore()
const storeConfig = useStoreConfig()
const iconLibrary = useStoreIconLibrary()
const liveActions = useQuestlineResponseActions()
const {spawn: spawnReward} = useFloatingRewards()
const router = useRouter()
const moduleDialog = useRLGModuleDialogStore()
const {delta: liveRewardDelta} = useQuestlineRewards()
const {
  hasBack: hasSurfaceBack,
  closeLast: closeSurface
} = useToolSurfaceHistory()
const {responseMeta, suggestionMeta} = useQuestlineResponsePresentation()
const {
  quickButtonLabel,
  quickButtonSubtitle,
  questlineTitle,
  responseTitle
} = useQuestlineLabels()

// Antwortoptionen liegen als User-Nachricht im Chat (nicht im Narrator).
const liveOptionsHidden = ref(false)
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
const messageInputRef = ref(null)
const message = ref('')
const suggestionsOpen = ref(false)
const inputError = ref(false)

// Jede Öffnung der Storyline ist eine eigene Session. Ältere Einträge
// bleiben im Store, werden aber erst über den Archiv-Button eingeblendet.
const currentSessionId = crypto.randomUUID()
const showOlder = ref(false)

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

watch(showOlder, revealAllImmediately)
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

const suggestions = computed(
  () => filterStorylineIntents(message.value)
)

const canSend = computed(
  () => Boolean(resolveStorylineIntentExact(message.value))
)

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
function pageStyle(offset, height) {
  const available = Math.max(0, height - offset)

  return {
    height: `${available}px`,
    minHeight: `${available}px`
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
      previousSessionId !== null &&
      entry.sessionId !== previousSessionId
    ) {
      result.push({
        id: `session-${entry.id}`,
        kind: 'session',
        sessionEndAt: previousAt,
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
  if (!questline) {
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
  if (!questline || !block) {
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
    router.push(target.route)

    return
  }

  if (target.moduleType) {
    moduleDialog.openModule({
      moduleType: target.moduleType,
      moduleId: target.moduleId || ''
    })

    return
  }

  if (target.questlineId) {
    questlineRunner.openQuestlineNow(target.questlineId)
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

onBeforeUnmount(() => {
  unsubscribeStorylineEvents?.()
  unsubscribeStorylineEvents = null
})

async function scrollToBottom() {
  await nextTick()

  if (historyRef.value) {
    historyRef.value.scrollTop = historyRef.value.scrollHeight
  }
}

function handleInput(value) {
  const hasText = Boolean(String(value || '').trim())

  suggestionsOpen.value = hasText && suggestions.value.length > 0

  if (inputError.value && resolveStorylineIntentExact(value)) {
    inputError.value = false
  }
}

function handleBlur() {
  // Freitext wird nicht übernommen: nur exakte Intents bleiben stehen.
  if (
    message.value.trim() &&
    !resolveStorylineIntentExact(message.value)
  ) {
    message.value = ''
    inputError.value = false
    suggestionsOpen.value = false
  }
}

function openSuggestions() {
  suggestionsOpen.value = suggestions.value.length > 0
}

function pickIntent(intent) {
  // Walk braucht eine Menge hinter dem Wort – Leerzeichen vorbereiten.
  message.value = intent.value === 'walk'
    ? `${intent.label} `
    : intent.label
  suggestionsOpen.value = false
  inputError.value = false
  messageInputRef.value?.focus?.()
}

function replyForIntent(intent) {
  return INTENT_REPLIES[intent.value] ?? UNKNOWN_REPLY
}

function appendIntentReply(intent) {
  if (!intent) {
    appendEntry('narrator', UNKNOWN_REPLY)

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

  sendIntent(button)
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

  const result = await liveActions.runResponse(action, {
    questlineTitle: questlineTitle(questline)
  })

  if (result.notice) {
    showNotification(
      result.tracked === false ? 'warning' : 'positive',
      result.notice,
      2600
    )
  }
}

async function sendIntent(button, displayLabel = quickButtonLabel(button)) {
  const intent = intentForQuickButton(button)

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

      message.value = ''
      suggestionsOpen.value = false
      inputError.value = false

      return
    }

    const wasCurrent = questlineRunner.currentId === button.questlineId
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

  message.value = ''
  suggestionsOpen.value = false
  inputError.value = false
}

async function sendMessage() {
  const raw = message.value.trim()

  if (!raw) {
    return
  }

  // „walk 30 min" / „gelaufen 5km": Walking wird direkt als Aktivität
  // gebucht, unabhängig vom Intent-Katalog.
  const walk = parseWalkInput(raw)

  if (walk) {
    await handleWalkInput(raw, walk)

    return
  }

  const intent = resolveStorylineIntentExact(raw)

  if (!intent) {
    inputError.value = true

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

  const button = quickButtonForIntent(intent) ?? {
    id: `intent-${intent.value}`,
    label: intent.label,
    icon: intent.icon,
    questlineId: ''
  }

  sendIntent(button, intent.label)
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

  message.value = ''
  suggestionsOpen.value = false
  inputError.value = false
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

  message.value = ''
  suggestionsOpen.value = false
  inputError.value = false

  router.push('/video-library')
}

/**
 * Bucht eine Walk-Eingabe aus dem Chat. Ohne Dauer UND ohne Distanz wird
 * nichts gebucht (nur Hinweis); der fehlende Wert wird geschätzt.
 *
 * @param {string} raw Roheingabe (für den Dev-Verlauf)
 * @param {{durationSeconds: number, distanceKm: number}} walk
 */
async function handleWalkInput(raw, walk) {
  if (!walk.durationSeconds && !walk.distanceKm) {
    inputError.value = true
    showNotification(
      'warning',
      'Bitte Dauer oder Distanz angeben – z. B. „walk 30 min“ oder „gelaufen 5 km“.',
      3200
    )

    return
  }

  const result = await trackWalkActivity(walk)

  if (!result) {
    inputError.value = true
    showNotification(
      'negative',
      'Walk konnte nicht gespeichert werden. Bitte Eingabe prüfen (z. B. „walk 30 min“ oder „walk 5 km“).',
      3400
    )

    return
  }

  appendEntry('user', raw, '', '', {visibility: 'dev'})

  if (result.xp > 0) {
    const {x, y} = getRewardOrigin()

    spawnReward({type: 'xp', amount: result.xp, x, y})
  }

  appendEntry('narrator', formatWalkResult(result), '', '', {
    kind: 'action',
    side: 'user'
  })

  message.value = ''
  suggestionsOpen.value = false
  inputError.value = false
}

/**
 * Bestätigungszeile im Verlauf (sichtbar, nicht dev-only).
 *
 * @param {{entry: Object, xp: number}} result
 * @returns {string}
 */
function formatWalkResult({entry, xp}) {
  const minutes = Math.round(entry.durationSeconds / 60)
  const durationLabel = entry.durationSource === 'estimated'
    ? `≈ ${minutes} min`
    : `${minutes} min`
  const parts = [`Walk · ${durationLabel}`]

  if (entry.distanceKm > 0) {
    parts.push(`${entry.distanceKm.toLocaleString('de-DE')} km`)
  }

  if (entry.durationSource === 'estimated') {
    parts.push('Dauer geschätzt (12 min/km)')
  } else if (entry.distanceSource === 'estimated') {
    parts.push('Distanz geschätzt (12 min/km)')
  }

  parts.push(`+${xp} XP`)

  return parts.join(' · ')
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
  await questlinesStore.loadStore()
  await skillTreeSettings.loadStore()
  await iconLibrary.ready

  // 'session' leert bei jedem Öffnen; 'persist' behält den Verlauf.
  // Die Begrüßung ist reine UI und landet in keinem Modus im Store.
  if (store.historyMode === 'session') {
    await store.replaceHistory([])
  }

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
  await scrollToBottom()
})
</script>

<style scoped>
.storyline-page {
  overflow: hidden;
}

.storyline-page__wrapper {
  height: 100%;
  align-items: stretch;
}

.storyline-page__wrapper :deep(.wrapper-card__card) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.storyline {
  position: relative;

  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 0;

  min-height: 0;
  padding: 0;
  overflow: hidden;
}

/* Der Archiv-Schalter schwebt über dem Chat, statt ihn nach unten zu
   schieben: Die History beginnt an der Oberkante und endet an der
   Unterkante der Section. */
.storyline__archive {
  position: absolute;
  top: 0;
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

  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--storyline-history-fade),
    #000 calc(100% - var(--storyline-history-fade)),
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--storyline-history-fade),
    #000 calc(100% - var(--storyline-history-fade)),
    transparent 100%
  );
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

.storyline__reward-chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 5px;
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

.storyline__reward-level {
  font-size: 10px;
  opacity: 0.6;
}

/* Dev-Modus: Rechnung/Basis unter den Chips. */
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

.storyline-view-menu__section {
  display: flex;
  flex-direction: column;
  gap: 8px;

  padding: 4px 16px 14px;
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
  flex-direction: column;
  gap: 8px;

  padding: 10px 16px 16px;

  border-top: 1px solid color-mix(
    in srgb,
    currentColor 16%,
    transparent
  );
}

.storyline__quick {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.storyline__quick-head {
  display: flex;
  align-items: center;
  gap: 6px;
}

/* Kleiner runder Journal-Zugang links vom „Schnellstart“-Label. */
.storyline__journal-btn {
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;

  padding: 0;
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

.storyline__send {
  flex: 0 0 auto;
}

.storyline__suggestions {
  min-width: 300px;
  max-width: min(420px, 90vw);
}

.storyline__synonyms {
  font-size: 10px;
  opacity: 0.65;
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
    min-width: min(300px, 88vw);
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
</style>
