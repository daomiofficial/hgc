<template>
  <q-dialog
    :model-value="modelValue"
    transition-show="scale"
    transition-hide="scale"
    @update:model-value="updateVisible"
  >
    <q-card class="questline-editor">
      <!-- HEADER -->
      <q-card-section class="questline-editor__header">
        <div class="text-h6">
          {{ questline ? 'Questline bearbeiten' : 'Neue Questline' }}
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Dialog schließen"
          @click="updateVisible(false)"
        />
      </q-card-section>

      <q-separator color="grey-7"/>

      <!-- TITEL + TRIGGER: immer sichtbar, kein Akkordeon -->
      <q-card-section class="questline-editor__top">
        <div class="questline-editor__row">
          <q-input
            v-model="draft.title"
            class="questline-editor__half"
            outlined
            dense
            hide-bottom-space
            label="Titel"
            placeholder="z. B. Morgen-Routine"
            :error="titleError"
            error-message="Bitte einen Titel eingeben."
            @update:model-value="titleError = false"
          />

          <q-select
            v-model="draft.trigger"
            class="questline-editor__half"
            :options="QUESTLINE_TRIGGERS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            label="Trigger"
            options-dense
          >
            <template #prepend>
              <q-icon :name="triggerIcon" size="18px">
                <q-tooltip>{{ triggerHint }}</q-tooltip>
              </q-icon>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section avatar>
                  <q-icon :name="scope.opt.icon" size="18px"/>
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                  <q-item-label caption>{{ scope.opt.description }}</q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </div>
      </q-card-section>

      <q-separator color="grey-7"/>

      <!-- BODY: Akkordeon-Sections -->
      <q-card-section class="questline-editor__body">
        <!-- NARRATOR -->
        <q-expansion-item
          v-model="narratorOpen"
          group="questline-editor"
          class="questline-editor__section-item"
          header-class="questline-editor__section-header"
          dense
          icon="mdi-account-voice"
          label="Narrator"
        >
          <q-separator color="grey-7"/>

          <div class="questline-editor__section q-pa-md">
            <q-checkbox
              v-model="narratorEnabled"
              dense
              color="primary"
              label="Charakterbild anzeigen"
            />

            <div class="questline-editor__narrator-layout">
              <div class="questline-editor__narrator-fields">
                <div class="questline-editor__narrator-name-row">
                  <q-input
                    v-model="draft.narratorName"
                    class="col"
                    outlined
                    dense
                    hide-bottom-space
                    label="Narrator-Name"
                    placeholder="z. B. Momo, Guide oder Stimme"
                    maxlength="40"
                  >
                    <template #prepend>
                      <q-icon name="mdi-account-voice" size="18px"/>
                    </template>
                  </q-input>

                  <ButtonInfoDialog
                    mini
                    title="Narrator-Name"
                    tooltip="Info zum Narrator-Namen"
                    aria-label="Info zum Narrator-Namen"
                  >
                    Narrator-Name ist kein Muss, aber empfohlen für
                    Personifizierung & Identifizierung (mehr Bezug,
                    Verbindungsgefühl).
                  </ButtonInfoDialog>
                </div>

                <q-input
                  v-show="narratorEnabled"
                  v-model="draft.narratorImageUrl"
                  outlined
                  dense
                  hide-bottom-space
                  type="url"
                  label="Bild-URL"
                  placeholder="https://… oder /images/…"
                  :error="narratorImageError"
                  error-message="Bitte eine gültige http(s)-Bild-URL eingeben."
                  @update:model-value="narratorImageError = false"
                >
                  <template #prepend>
                    <q-icon name="mdi-image-outline" size="18px"/>
                  </template>
                </q-input>
              </div>

              <div
                v-if="narratorEnabled"
                class="questline-editor__narrator-preview"
              >
                <q-img
                  v-if="narratorPreviewUrl"
                  :src="narratorPreviewUrl"
                  fit="cover"
                  class="questline-editor__narrator-preview-img"
                >
                  <template #error>
                    <div class="questline-editor__narrator-preview-error">
                      <q-icon name="mdi-image-off-outline" size="20px"/>
                      <span>Kein Bild</span>
                    </div>
                  </template>
                </q-img>

                <div
                  v-else
                  class="questline-editor__narrator-preview-empty"
                >
                  <q-icon name="mdi-image-outline" size="22px"/>
                </div>
              </div>
            </div>
          </div>
        </q-expansion-item>

        <q-separator
          class="questline-editor__separator"
          color="grey-7"
        />

        <!-- SOUND -->
        <q-expansion-item
          v-model="soundOpen"
          group="questline-editor"
          class="questline-editor__section-item"
          header-class="questline-editor__section-header"
          dense
          icon="mdi-music-note"
          label="Sound"
        >
          <q-separator color="grey-7"/>

          <div class="questline-editor__section q-pa-md">
            <div class="questline-editor__row">
              <q-select
                v-model="draft.nextSound"
                class="questline-editor__half"
                :options="QUESTLINE_NEXT_SOUND_OPTIONS"
                option-label="label"
                option-value="value"
                emit-value
                map-options
                outlined
                dense
                label="Next Dialog Sound"
                options-dense
              >
                <template #prepend>
                  <q-icon name="mdi-gesture-tap-button" size="18px"/>
                </template>

                <template #append>
                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="mdi-play"
                    aria-label="Next Dialog Sound anspielen"
                    :disable="!draft.nextSound"
                    @click.stop="previewNextDialogSound"
                  >
                    <q-tooltip>Anspielen</q-tooltip>
                  </q-btn>
                </template>

                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section avatar>
                      <q-icon :name="scope.opt.icon" size="18px"/>
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>{{ scope.opt.label }}</q-item-label>
                      <q-item-label caption>{{ scope.opt.description }}</q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>

              <q-select
                v-model="draft.backgroundMusic"
                class="questline-editor__half"
                :options="QUESTLINE_BACKGROUND_MUSIC_OPTIONS"
                option-label="label"
                option-value="value"
                emit-value
                map-options
                outlined
                dense
                label="Questline Background Music"
                options-dense
              >
                <template #prepend>
                  <q-icon name="mdi-music-note" size="18px"/>
                </template>

                <template #append>
                  <q-btn
                    class="toolbar-btn"
                    flat
                    round
                    dense
                    icon="mdi-play"
                    aria-label="Questline Background Music anspielen"
                    :disable="!draft.backgroundMusic"
                    @click.stop="previewBackgroundMusic"
                  >
                    <q-tooltip>Anspielen</q-tooltip>
                  </q-btn>
                </template>

                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section avatar>
                      <q-icon :name="scope.opt.icon" size="18px"/>
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>{{ scope.opt.label }}</q-item-label>
                      <q-item-label caption>{{ scope.opt.description }}</q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>
          </div>
        </q-expansion-item>

        <q-separator
          class="questline-editor__separator"
          color="grey-7"
        />

        <!-- INHALTE -->
        <q-expansion-item
          v-model="contentOpen"
          group="questline-editor"
          class="questline-editor__section-item"
          header-class="questline-editor__section-header"
          dense
          icon="mdi-format-list-bulleted"
          label="Inhalte"
          :caption="blockCaption"
        >
          <q-separator color="grey-7"/>

          <div class="questline-editor__section q-pa-md">
            <div class="questline-editor__section-head">
              <div class="text-caption text-grey-6">
                Inhalte in Reihenfolge – bearbeiten über den Stift.
              </div>

              <SortableLockButton v-model="blockDragEnabled"/>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                no-caps
                color="primary"
                icon="add"
                label="Text"
                aria-label="Text-Block hinzufügen"
                @click="addBlock"
              />
            </div>

            <SortableList
              :model-value="draft.blocks"
              :unlocked="blockDragEnabled"
              :show-lock="false"
              :confirm-delete="false"
              bordered
              dense
              edit-tooltip="Inhalt bearbeiten"
              delete-tooltip="Block löschen"
              @update:model-value="draft.blocks = $event"
              @edit="openBlockEditor"
              @delete="requestDeleteBlock"
            >
              <template #item="{ item: block }">
                <q-item-section>
                  <q-item-label lines="1">
                    {{ blockListItemTitle(block) }}
                  </q-item-label>
                </q-item-section>
              </template>

              <template #empty>
                <div class="questline-editor__empty text-caption">
                  Noch keine Inhalte – mit „+ Text“ den ersten Block anlegen.
                </div>
              </template>
            </SortableList>
          </div>
        </q-expansion-item>
      </q-card-section>

      <q-separator color="grey-7"/>

      <!-- ACTIONS -->
      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Abbrechen"
          @click="updateVisible(false)"
        />

        <q-btn
          class="toolbar-btn"
          unelevated
          no-caps
          color="primary"
          :label="questline ? 'Speichern' : 'Anlegen'"
          :disable="!draft.title.trim()"
          @click="save"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- INHALT EINES BLOCKS BEARBEITEN -->
  <q-dialog
    v-model="blockEditorOpen"
    transition-show="scale"
    transition-hide="scale"
    @hide="handleBlockEditorHide"
  >
    <q-card class="questline-block-editor">
      <q-card-section class="questline-block-editor__header">
        <div class="text-h6">
          Inhalt
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Inhalt schließen"
          @click="blockEditorOpen = false"
        />
      </q-card-section>

      <q-separator color="grey-7"/>

      <q-card-section class="questline-block-editor__body">
        <template v-if="editingBlock">
          <div class="questline-block-editor__text-head">
            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              color="primary"
              icon="mdi-image-outline"
              label="Icon"
              aria-label="Alternatives Cover bearbeiten"
              @click="coverDialogOpen = true"
            >
              <q-tooltip>Alternatives Cover</q-tooltip>
            </q-btn>
          </div>

          <RichTextInput
            ref="blockEditorRef"
            v-model="editingBlock.text"
            min-height="2.25rem"
            placeholder="Text eingeben… (Enter für neue Zeile)"
            @update:model-value="touchBlock(editingBlock)"
          />

          <div class="questline-block-responses">
            <div class="questline-block-responses__head">
              <div class="text-subtitle2">
                Antwortmöglichkeiten
              </div>

              <q-space/>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                no-caps
                color="primary"
                icon="add"
                label="Antwort"
                aria-label="Antwortmöglichkeit hinzufügen"
                @click="addResponse"
              />

              <SortableLockButton
                v-model="responseDragEnabled"
                lock-label="Antworten sperren"
                unlock-label="Antworten entsperren"
              />
            </div>

            <SortableList
              :model-value="editingBlock.responses"
              :unlocked="responseDragEnabled"
              :show-lock="false"
              :confirm-delete="false"
              bordered
              dense
              max-height="30vh"
              highlight-delete
              edit-tooltip="Antwort bearbeiten"
              delete-tooltip="Antwort löschen"
              @update:model-value="editingBlock.responses = $event"
              @edit="openResponseEditor"
              @delete="requestDeleteResponse"
            >
              <template #item="{ item: response }">
                <q-item-section>
                  <q-item-label lines="1">
                    {{ response.title || 'Unbenannte Antwort' }}
                  </q-item-label>
                  <q-item-label caption lines="1">
                    {{ responseTriggerLabel(response) }}
                  </q-item-label>
                </q-item-section>
              </template>

              <template #empty>
                <div class="text-caption text-grey-6">
                  Noch keine Antwortmöglichkeiten – mit „+ Antwort“ anlegen.
                </div>
              </template>
            </SortableList>
          </div>
        </template>
      </q-card-section>

      <q-separator color="grey-7"/>

      <q-card-actions class="questline-block-editor__actions">
        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          color="negative"
          icon="delete"
          label="Block löschen"
          :disable="!editingBlock"
          @click="deleteEditingBlock"
        />

        <q-space/>

        <q-btn
          class="toolbar-btn"
          unelevated
          no-caps
          color="primary"
          label="Fertig"
          @click="blockEditorOpen = false"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- ALTERNATIVES COVER EINES BLOCKS -->
  <q-dialog
    v-model="coverDialogOpen"
    transition-show="scale"
    transition-hide="scale"
  >
    <q-card class="questline-block-cover">
      <q-card-section class="questline-block-cover__header">
        <div class="text-h6">
          Alternatives Cover
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Cover-Dialog schließen"
          @click="coverDialogOpen = false"
        />
      </q-card-section>

      <q-separator color="grey-7"/>

      <q-card-section
        v-if="editingBlock"
        class="questline-block-cover__body"
      >
        <div class="text-caption text-grey-6">
          Optional: überschreibt das Questline-Bild für diesen Inhalt.
        </div>

        <q-input
          v-model="editingBlock.imageUrl"
          outlined
          dense
          clearable
          type="url"
          label="Bild-URL"
          placeholder="https://… oder /images/…"
          @update:model-value="touchBlock(editingBlock)"
        >
          <template #prepend>
            <q-icon name="mdi-image-outline" size="18px"/>
          </template>
        </q-input>

        <div
          v-if="editingBlock.imageUrl"
          class="questline-block-cover__preview"
        >
          <q-img
            :src="editingBlock.imageUrl"
            fit="cover"
            class="questline-block-cover__img"
          >
            <template #error>
              <div class="questline-block-cover__error text-caption">
                Bild nicht erreichbar
              </div>
            </template>
          </q-img>
        </div>
      </q-card-section>

      <q-separator color="grey-7"/>

      <q-card-actions align="right">
        <q-btn
          class="toolbar-btn"
          unelevated
          no-caps
          color="primary"
          label="Fertig"
          @click="coverDialogOpen = false"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- ANTWORTMÖGLICHKEIT BEARBEITEN -->
  <q-dialog
    v-model="responseEditorOpen"
    transition-show="scale"
    transition-hide="scale"
    @hide="editingResponse = null; editingResponseId = null"
  >
    <q-card class="questline-response-editor">
      <q-card-section class="questline-response-editor__header">
        <div class="text-h6">
          Antwortmöglichkeit
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Antwort-Editor schließen"
          @click="responseEditorOpen = false"
        />
      </q-card-section>

      <q-separator color="grey-7"/>

      <q-card-section
        v-if="editingResponse"
        class="questline-response-editor__body"
      >
        <q-input
          v-model="editingResponse.title"
          outlined
          dense
          hide-bottom-space
          label="Titel"
          placeholder="z. B. Weiter, Zum RLG, Später"
          maxlength="60"
        />

        <q-select
          v-model="responseTrigger"
          outlined
          dense
          hide-bottom-space
          label="Trigger"
          :options="QUESTLINE_RESPONSE_TRIGGERS"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon
              :name="resolveQuestlineResponseTrigger(editingResponse.trigger).icon"
              size="18px"
            />
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section avatar>
                <q-icon :name="scope.opt.icon" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label caption>
                  {{ scope.opt.description }}
                </q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <q-select
          v-if="editingResponse.trigger === 'open-route'"
          v-model="responseRouteTarget"
          outlined
          dense
          hide-bottom-space
          label="App-Seite"
          :options="APP_ROUTES"
          option-label="label"
          option-value="path"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-routes" size="18px"/>
          </template>

          <template #option="scope">
            <q-item v-bind="scope.itemProps">
              <q-item-section>
                <q-item-label>{{ scope.opt.label }}</q-item-label>
                <q-item-label caption>{{ scope.opt.path }}</q-item-label>
              </q-item-section>
            </q-item>
          </template>
        </q-select>

        <q-input
          v-else-if="editingResponse.trigger === 'open-url'"
          v-model="editingResponse.target"
          outlined
          dense
          hide-bottom-space
          type="url"
          label="Externe URL"
          placeholder="https://…"
        >
          <template #prepend>
            <q-icon name="mdi-open-in-new" size="18px"/>
          </template>
        </q-input>

        <q-select
          v-else-if="editingResponse.trigger === 'open-skilltree'"
          v-model="editingResponse.target"
          outlined
          dense
          hide-bottom-space
          label="Skilltree"
          :options="skillTreeOptions"
          option-label="label"
          option-value="id"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-file-tree" size="18px"/>
          </template>
        </q-select>

        <q-select
          v-if="editingResponse.trigger === 'open-route'
            && (editingResponse.target === '/skill-tree'
              || editingResponse.target === '/builder')"
          v-model="editingResponse.subsection"
          outlined
          dense
          hide-bottom-space
          label="Subsection"
          :options="responseSubsectionOptions"
          option-label="label"
          option-value="id"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon
              :name="editingResponse.target === '/builder'
                ? 'mdi-dumbbell'
                : 'mdi-file-tree'"
              size="18px"
            />
          </template>
        </q-select>

        <template v-if="editingResponse.trigger === 'suggest-skills'">
          <q-select
            v-model="editingResponse.target"
            outlined
            dense
            hide-bottom-space
            label="Auswahl"
            :options="SUGGEST_SKILL_MODE_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            options-dense
          >
            <template #prepend>
              <q-icon name="mdi-lightbulb-on-outline" size="18px"/>
            </template>
          </q-select>

          <q-select
            v-model="editingResponse.subsection"
            outlined
            dense
            hide-bottom-space
            label="Tree (optional)"
            :options="suggestionSkillTreeOptions"
            option-label="label"
            option-value="id"
            emit-value
            map-options
            options-dense
          >
            <template #prepend>
              <q-icon name="mdi-file-tree" size="18px"/>
            </template>
          </q-select>
        </template>

        <q-select
          v-if="editingResponse.trigger === 'suggest-workouts'"
          v-model="editingResponse.target"
          outlined
          dense
          hide-bottom-space
          label="Auswahl"
          :options="SUGGEST_WORKOUT_MODE_OPTIONS"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-dumbbell" size="18px"/>
          </template>
        </q-select>

        <q-select
          v-if="editingResponse.trigger === 'open-rlg-module'"
          v-model="editingResponse.target"
          outlined
          dense
          hide-bottom-space
          label="RLG-Modul"
          :options="RLG_MODULE_TYPE_OPTIONS"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-view-dashboard-outline" size="18px"/>
          </template>
        </q-select>

        <q-select
          v-if="editingResponse.trigger === 'open-questline'"
          v-model="editingResponse.target"
          outlined
          dense
          hide-bottom-space
          label="Questline"
          :options="questlineTargetOptions"
          option-label="label"
          option-value="id"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-book-play-outline" size="18px"/>
          </template>
        </q-select>

        <q-select
          v-if="editingResponse.trigger === 'track-sleep'"
          v-model="editingResponse.target"
          outlined
          dense
          hide-bottom-space
          label="Ereignis"
          :options="SLEEP_TRACK_TARGETS"
          option-label="label"
          option-value="value"
          emit-value
          map-options
          options-dense
        >
          <template #prepend>
            <q-icon name="mdi-power-sleep" size="18px"/>
          </template>
        </q-select>

        <q-toggle
          v-if="editingResponse.trigger === 'track-sleep'"
          v-model="editingResponse.openModule"
          dense
          label="Sleep-Modul danach öffnen"
        />

        <q-checkbox
          v-if="editingResponse.trigger === 'open-route'
            || editingResponse.trigger === 'open-skilltree'
            || editingResponse.trigger === 'track-sleep'"
          v-model="editingResponse.closeNarrator"
          dense
          :label="editingResponse.trigger === 'track-sleep'
            ? 'Narrator nach dem Erfassen schließen'
            : 'Narrator nach dem Öffnen schließen'"
        />

        <div class="text-caption text-grey-6">
          <template v-if="editingResponse.trigger === 'open-route'">
            Die App-Seite wird im selben Tab geöffnet.
          </template>
          <template v-else-if="editingResponse.trigger === 'open-url'">
            Die externe URL wird in einem neuen Tab geöffnet.
          </template>
          <template v-else-if="editingResponse.trigger === 'open-skilltree'">
            Der gewählte Skilltree wird direkt im Skilltree-View geöffnet.
          </template>
          <template v-else-if="editingResponse.trigger === 'suggest-skills'">
            Der Narrator zeigt bis zu drei passende Skills als Buttons.
          </template>
          <template v-else-if="editingResponse.trigger === 'suggest-workouts'">
            Der Narrator zeigt bis zu drei passende Templates als Buttons.
          </template>
          <template v-else-if="editingResponse.trigger === 'open-rlg-module'">
            Der Narrator schließt sich und öffnet das gewählte RLG-Modul als Dialog.
          </template>
          <template v-else-if="editingResponse.trigger === 'open-questline'">
            Beendet die aktuelle Questline und startet die gewählte Questline.
          </template>
          <template v-else-if="editingResponse.trigger === 'track-sleep'">
            Erfasst „Aufwachen“ oder „Schlafen“ direkt im Sleep-Modul. Passt
            der Eintrag nicht zum aktuellen Zustand, wird nichts gespeichert.
          </template>
          <template v-else>
            Diese Antwort führt innerhalb der Questline weiter.
          </template>
        </div>
      </q-card-section>

      <q-separator color="grey-7"/>

      <q-card-actions class="questline-response-editor__actions">
        <q-btn
          v-if="editingResponseId"
          class="toolbar-btn"
          flat
          no-caps
          color="negative"
          icon="delete"
          label="Antwort löschen"
          @click="deleteEditingResponse"
        />

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          no-caps
          label="Abbrechen"
          @click="responseEditorOpen = false"
        />

        <q-btn
          class="toolbar-btn"
          unelevated
          no-caps
          color="primary"
          label="Übernehmen"
          :disable="!canSaveResponse"
          @click="applyResponseEdit"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- LÖSCH-BESTÄTIGUNGEN: je Liste/Dialog-Session eigener „Nicht mehr fragen“-Zustand -->
  <ConfirmDeleteDialog
    v-model="showBlockDelete"
    title="Inhalt löschen"
    message="Soll dieser Inhalt wirklich gelöscht werden?"
    @confirm="confirmDeleteBlock"
  />

  <ConfirmDeleteDialog
    v-model="showResponseDelete"
    title="Antwort löschen"
    :message="`Soll die Antwort „${responseToDelete?.title || 'Unbenannte Antwort'}“ wirklich gelöscht werden?`"
    @confirm="confirmDeleteResponse"
  />
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import ButtonInfoDialog from '@/components/button/ButtonInfoDialog.vue'
import ConfirmDeleteDialog from '@/components/general/ConfirmDeleteDialog.vue'
import RichTextInput from '@/components/general/RichTextInput.vue'
import SortableList from '@/components/general/SortableList.vue'
import SortableLockButton from '@/components/general/SortableLockButton.vue'
import {APP_ROUTES, resolveAppRouteLabel} from '@/data/appRoutes'
import {
  RLG_MODULE_TYPE_OPTIONS,
  resolveRlgModuleType
} from '@/data/rlg/rlgModuleTypes'
import {
  QUESTLINE_TRIGGERS,
  resolveQuestlineTrigger
} from '@/data/questlines/questlineTriggers'
import {
  DEFAULT_QUESTLINE_NARRATOR_MODE,
  isValidNarratorImageUrl,
  normalizeNarratorImageUrl
} from '@/data/questlines/questlineNarratorModes'
import {SLEEP_TRACK_TARGETS} from '@/data/questlines/questlineResponseTriggers'
import {
  QUESTLINE_BACKGROUND_MUSIC_OPTIONS,
  QUESTLINE_NEXT_SOUND_OPTIONS,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'
import {
  QUESTLINE_RESPONSE_TRIGGERS,
  resolveQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {previewSound, stopPreviewSound} from '@/composables/useQuestlineAudio'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {
  createResponse,
  createTextBlock,
  useStoreQuestlines
} from '@/stores/questlines/storeQuestlines'
import {isRichTextEmpty} from '@/utils/richText'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  // null = neue Questline, sonst der zu bearbeitende Eintrag.
  questline: {
    type: Object,
    default: null
  }
})

const emit = defineEmits([
  'update:modelValue',
  'save'
])

// region VARIABLES

const storeConfig = useStoreConfig()
const skillTreeSettings = useSkillTreeSettingsStore()
const workoutStore = useStoreWorkouts()
const questlineAdminStore = useStoreQuestlines()

const draft = ref(createDraft())
const titleError = ref(false)
const narratorImageError = ref(false)

// Sections: standardmäßig alle zugeklappt; `group` macht daraus ein Akkordeon.
const narratorOpen = ref(false)
const soundOpen = ref(false)
const contentOpen = ref(false)

// Bild-Vorschau: bewusst verzögert, damit beim Tippen einer URL nicht pro
// Zeichen ein Bild-Request ausgelöst wird.
const narratorPreviewUrl = ref(
  normalizeNarratorImageUrl(draft.value.narratorImageUrl)
)

let narratorPreviewTimer = null

// Block-Liste: Drag ist standardmäßig gesperrt; der Inhalt wird in einem
// eigenen Dialog bearbeitet.
const blockDragEnabled = ref(false)
const blockEditorOpen = ref(false)
const coverDialogOpen = ref(false)
const editingBlockId = ref(null)
const blockEditorRef = ref(null)

// Antwortmöglichkeiten im Inhalt-Dialog
const responseDragEnabled = ref(false)
const responseEditorOpen = ref(false)
const editingResponse = ref(null)
const editingResponseId = ref(null)

// Lösch-Bestätigungen: „Nicht mehr fragen“ gilt nur für die jeweilige
// Liste und nur, solange der umgebende Dialog offen bleibt.
const showBlockDelete = ref(false)
const blockToDelete = ref(null)
const skipBlockDeleteConfirm = ref(false)

const showResponseDelete = ref(false)
const responseToDelete = ref(null)
const skipResponseDeleteConfirm = ref(false)

// endregion VARIABLES


// region COMPUTED

const triggerHint = computed(
  () => resolveQuestlineTrigger(draft.value.trigger)?.description ?? ''
)

const triggerIcon = computed(
  () => resolveQuestlineTrigger(draft.value.trigger)?.icon ?? 'mdi-lightning-bolt'
)

// Der Narrator-Modus ist ein schlichter Toggle statt eines Selects mit
// Beschreibungstext.
const narratorEnabled = computed({
  get: () => draft.value.narratorMode === 'narrator',
  set: value => {
    draft.value.narratorMode = value
      ? 'narrator'
      : DEFAULT_QUESTLINE_NARRATOR_MODE
  }
})

const blockCaption = computed(() => {
  const count = draft.value.blocks.length

  return `${count} ${count === 1 ? 'Block' : 'Blöcke'}`
})

const editingBlock = computed(
  () => draft.value.blocks.find(
    block => block.id === editingBlockId.value
  ) ?? null
)

const skillTreeOptions = computed(() => {
  const catalog = buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees,
    skillTreeTitles: skillTreeSettings.skillTreeTitles,
    skillTreeOrder: skillTreeSettings.skillTreeOrder
  })

  return Object.entries(catalog).map(([id, tree]) => ({
    id,
    label: String(tree?.title || id)
  }))
})

const skillTreeSubsectionOptions = computed(() => [
  {id: '', label: 'Kein spezifischer Skilltree'},
  ...skillTreeOptions.value
])

const workoutSubsectionOptions = computed(() => {
  const options = [
    {id: '', label: 'Kein spezifisches Workout'},
    ...workoutStore.workouts.map(workout => ({
      id: workout.id,
      label: String(workout.name || 'Unbenanntes Workout')
    }))
  ]

  // Seeds/Altbestand können den Template-Namen statt der ID speichern.
  const current = String(editingResponse.value?.subsection || '').trim()

  if (current && !options.some(option => option.id === current)) {
    const match = workoutStore.workouts.find(
      workout => String(workout.name || '').trim().toLowerCase()
        === current.toLowerCase()
    )

    if (match) {
      options.push({id: current, label: match.name})
    }
  }

  return options
})

const responseSubsectionOptions = computed(() => {
  const target = editingResponse.value?.target

  if (target === '/skill-tree') {
    return skillTreeSubsectionOptions.value
  }

  if (target === '/builder') {
    return workoutSubsectionOptions.value
  }

  return []
})

const SUGGEST_SKILL_MODE_OPTIONS = [
  {label: 'Fokus', value: 'focus'},
  {label: 'Zuletzt genutzt', value: 'recent'}
]

const SUGGEST_WORKOUT_MODE_OPTIONS = [
  {label: 'Periode (weekly > daily > session)', value: 'period'},
  {label: 'Zuletzt genutzt', value: 'recent'}
]

const suggestionSkillTreeOptions = computed(() => [
  {id: '', label: 'Alle Trees'},
  ...skillTreeOptions.value
])

const questlineTargetOptions = computed(
  () => questlineAdminStore.questlines
    .filter(questline => (
      questline.active &&
      questline.id !== props.questline?.id &&
      (questline.blocks ?? []).some(block => !isRichTextEmpty(block.text))
    ))
    .map(questline => ({
      id: questline.id,
      label: questline.title
    }))
)

const responseRouteTarget = computed({
  get: () => editingResponse.value?.target,
  set: value => {
    const response = editingResponse.value

    if (!response) {
      return
    }

    const previousTarget = response.target
    response.target = value

    if (value !== previousTarget) {
      response.subsection = ''
    }
  }
})

const responseTrigger = computed({
  get: () => editingResponse.value?.trigger,
  set: value => {
    const response = editingResponse.value

    if (!response) {
      return
    }

    const previousTrigger = response.trigger
    response.trigger = value

    if (previousTrigger !== value) {
      response.subsection = ''
    }

    if (value === 'open-route') {
      if (!String(response.target || '').startsWith('/')) {
        response.target = ''
      }

      return
    }

    if (value === 'open-url') {
      if (!/^https?:\/\//i.test(response.target || '')) {
        response.target = ''
      }

      return
    }

    if (value === 'open-skilltree') {
      if (!isKnownSkillTree(response.target)) {
        response.target = ''
      }

      return
    }

    if (value === 'suggest-skills') {
      if (!['focus', 'recent'].includes(response.target)) {
        response.target = 'focus'
      }

      return
    }

    if (value === 'suggest-workouts') {
      if (!['period', 'recent'].includes(response.target)) {
        response.target = 'period'
      }

      return
    }

    if (value === 'open-rlg-module') {
      if (!RLG_MODULE_TYPE_OPTIONS.some(
        option => option.value === response.target
      )) {
        response.target = 'sleep'
      }

      return
    }

    if (value === 'open-questline') {
      if (!isKnownQuestlineTarget(response.target)) {
        response.target = ''
      }

      return
    }

    if (value === 'track-sleep') {
      if (!SLEEP_TRACK_TARGETS.some(
        option => option.value === response.target
      )) {
        response.target = 'sleep'
      }

      return
    }

    response.openModule = false
    response.target = ''
  }
})

function isKnownAppRoute(path) {
  return APP_ROUTES.some(route => route.path === path)
}

function isKnownSkillTree(id) {
  return skillTreeOptions.value.some(option => option.id === id)
}

function isKnownWorkoutTemplate(id) {
  const value = String(id || '').trim()

  if (!value) {
    return false
  }

  return workoutStore.workouts.some(workout => (
    workout.id === value ||
    String(workout.name || '').trim().toLowerCase() === value.toLowerCase()
  ))
}

function isKnownQuestlineTarget(id) {
  return questlineTargetOptions.value.some(option => option.id === id)
}

const canSaveResponse = computed(() => {
  const response = editingResponse.value

  if (!response?.title?.trim()) {
    return false
  }

  if (response.trigger === 'open-route') {
    if (!isKnownAppRoute(response.target)) {
      return false
    }

    if (response.target === '/skill-tree' && response.subsection) {
      return isKnownSkillTree(response.subsection)
    }

    if (response.target === '/builder' && response.subsection) {
      return isKnownWorkoutTemplate(response.subsection)
    }

    return true
  }

  if (response.trigger === 'open-url') {
    return /^https?:\/\//i.test(response.target || '')
  }

  if (response.trigger === 'open-skilltree') {
    return isKnownSkillTree(response.target)
  }

  if (response.trigger === 'suggest-skills') {
    if (!['focus', 'recent'].includes(response.target)) {
      return false
    }

    return !response.subsection || isKnownSkillTree(response.subsection)
  }

  if (response.trigger === 'suggest-workouts') {
    return ['period', 'recent'].includes(response.target)
  }

  if (response.trigger === 'open-rlg-module') {
    return RLG_MODULE_TYPE_OPTIONS.some(
      option => option.value === response.target
    )
  }

  if (response.trigger === 'open-questline') {
    return isKnownQuestlineTarget(response.target)
  }

  if (response.trigger === 'track-sleep') {
    return SLEEP_TRACK_TARGETS.some(
      option => option.value === response.target
    )
  }

  return true
})

// endregion COMPUTED


// region LIFECYCLE HOOKS

onMounted(() => {
  // Skilltree-Settings werden nicht automatisch geladen; für die
  // Tree-Auswahl (inkl. eigener Trees) hier einmal nachziehen.
  skillTreeSettings.loadStore()

  // Templates für die Builder-Subsection sicherstellen (Seeds anlegen).
  workoutStore.initializeSeedWorkouts()
})

// Beim Öffnen (und bei Wechsel des Eintrags) einen frischen Entwurf aus
// dem gespeicherten Stand bauen. Änderungen bleiben bis zum Speichern
// lokal, „Abbrechen“ verwirft sie.
watch(
  () => [props.modelValue, props.questline],
  () => {
    if (props.modelValue) {
      draft.value = createDraft()
      titleError.value = false
      narratorImageError.value = false

      // Bei jedem Öffnen starten alle Sections zugeklappt.
      narratorOpen.value = false
      soundOpen.value = false
      contentOpen.value = false

      // Block-Liste immer gesperrt und ohne offenen Inhalt-Dialog starten.
      blockDragEnabled.value = false
      blockEditorOpen.value = false
      editingBlockId.value = null
      skipBlockDeleteConfirm.value = false
      skipResponseDeleteConfirm.value = false
      resetBlockSubdialogs()

      if (narratorPreviewTimer !== null) {
        clearTimeout(narratorPreviewTimer)
        narratorPreviewTimer = null
      }

      narratorPreviewUrl.value = normalizeNarratorImageUrl(
        draft.value.narratorImageUrl
      )
    }
  },
  {immediate: true}
)

watch(
  () => draft.value.narratorImageUrl,
  value => {
    if (narratorPreviewTimer !== null) {
      clearTimeout(narratorPreviewTimer)
    }

    narratorPreviewTimer = setTimeout(() => {
      narratorPreviewTimer = null
      narratorPreviewUrl.value = normalizeNarratorImageUrl(value)
    }, 450)
  }
)

watch(
  () => draft.value.narratorMode,
  () => {
    narratorImageError.value = false
  }
)

onBeforeUnmount(() => {
  if (narratorPreviewTimer !== null) {
    clearTimeout(narratorPreviewTimer)
  }

  stopPreviewSound()
})

// endregion LIFECYCLE HOOKS


// region FUNCTIONS

function createDraft() {
  if (!props.questline) {
    return {
      title: '',
      // Neue Questlines sind Schnellzugriffe; zeitliche Trigger werden
      // bewusst erst nach einer Entscheidung im Editor gesetzt.
      trigger: 'manual',
      narratorMode: DEFAULT_QUESTLINE_NARRATOR_MODE,
      narratorImageUrl: '',
      narratorName: '',
      nextSound: '',
      backgroundMusic: '',
      blocks: []
    }
  }

  return {
    title: props.questline.title,
    trigger: props.questline.trigger,
    narratorMode: props.questline.narratorMode
      ?? DEFAULT_QUESTLINE_NARRATOR_MODE,
    narratorImageUrl: props.questline.narratorImageUrl ?? '',
    narratorName: props.questline.narratorName ?? '',
    nextSound: props.questline.nextSound ?? '',
    backgroundMusic: props.questline.backgroundMusic ?? '',
    blocks: props.questline.blocks.map(block => ({...block}))
  }
}

function updateVisible(value) {
  if (!value) {
    stopPreviewSound()
    blockEditorOpen.value = false
    editingBlockId.value = null
    showBlockDelete.value = false
    blockToDelete.value = null
    skipBlockDeleteConfirm.value = false
    resetBlockSubdialogs()
  }

  emit('update:modelValue', value)
}

function resetBlockSubdialogs() {
  coverDialogOpen.value = false
  responseEditorOpen.value = false
  responseDragEnabled.value = false
  editingResponse.value = null
  editingResponseId.value = null
  showResponseDelete.value = false
  responseToDelete.value = null
  skipResponseDeleteConfirm.value = false
}

function handleBlockEditorHide() {
  editingBlockId.value = null
  resetBlockSubdialogs()
}

function previewNextDialogSound() {
  previewSound(
    draft.value.nextSound,
    storeConfig.settings.questlineSoundVolume
  )
}

function previewBackgroundMusic() {
  previewSound(
    draft.value.backgroundMusic,
    storeConfig.settings.questlineSoundVolume
  )
}

/**
 * In der Liste gibt es keinen eigenen Titel pro Block; die erste Zeile des
 * Rich-Text-Inhalts dient als sprechender Eintrag.
 */
function blockListItemTitle(block) {
  const text = String(block?.text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) {
    return 'Leerer Inhalt'
  }

  return text.length > 72 ? `${text.slice(0, 72)}…` : text
}

async function openBlockEditor(block) {
  if (!block) {
    return
  }

  editingBlockId.value = block.id
  resetBlockSubdialogs()
  blockEditorOpen.value = true

  await nextTick()

  blockEditorRef.value?.focus?.()
}

async function addBlock() {
  const block = createTextBlock()

  draft.value.blocks.push(block)

  await openBlockEditor(block)
}

function deleteBlock(block) {
  draft.value.blocks = draft.value.blocks.filter(
    item => item.id !== block.id
  )

  if (editingBlockId.value === block.id) {
    blockEditorOpen.value = false
    editingBlockId.value = null
    resetBlockSubdialogs()
  }
}

function requestDeleteBlock(block) {
  if (skipBlockDeleteConfirm.value) {
    deleteBlock(block)

    return
  }

  blockToDelete.value = block
  showBlockDelete.value = true
}

function confirmDeleteBlock(dontAsk = false) {
  skipBlockDeleteConfirm.value = Boolean(dontAsk)

  const block = blockToDelete.value

  blockToDelete.value = null
  showBlockDelete.value = false

  if (block) {
    deleteBlock(block)
  }
}

function deleteEditingBlock() {
  const block = editingBlock.value

  if (block) {
    requestDeleteBlock(block)
  }
}

function responseTargetLabel(response) {
  const target = String(response?.target || '').trim()
  const routeLabel = resolveAppRouteLabel(target)

  if (response?.trigger === 'suggest-skills') {
    const modeLabel = target === 'recent' ? 'Zuletzt genutzt' : 'Fokus'
    const tree = response.subsection
      ? skillTreeOptions.value.find(
        option => option.id === response.subsection
      )?.label
      : ''

    return tree ? `${modeLabel} · ${tree}` : modeLabel
  }

  if (response?.trigger === 'suggest-workouts') {
    return target === 'recent' ? 'Zuletzt genutzt' : 'Periode'
  }

  if (response?.trigger === 'open-rlg-module') {
    return resolveRlgModuleType(target).label
  }

  if (response?.trigger === 'open-questline') {
    return questlineTargetOptions.value.find(
      option => option.id === target
    )?.label ?? target
  }

  if (response?.trigger === 'track-sleep') {
    return SLEEP_TRACK_TARGETS.find(
      option => option.value === target
    )?.label ?? target
  }

  if (response?.trigger === 'open-skilltree') {
    return skillTreeOptions.value.find(option => option.id === target)?.label
      ?? target
  }

  if (
    response?.trigger === 'open-route' &&
    target === '/skill-tree' &&
    response.subsection
  ) {
    const tree = skillTreeOptions.value.find(
      option => option.id === response.subsection
    )

    return tree ? `${routeLabel} · ${tree.label}` : routeLabel
  }

  if (
    response?.trigger === 'open-route' &&
    target === '/builder' &&
    response.subsection
  ) {
    const workout = workoutStore.workouts.find(item => (
      item.id === response.subsection ||
      String(item.name || '').trim().toLowerCase()
        === String(response.subsection).trim().toLowerCase()
    ))

    return workout ? `${routeLabel} · ${workout.name}` : routeLabel
  }

  if (response?.trigger === 'open-route') {
    return routeLabel
  }

  return target
}

function responseTriggerLabel(response) {
  const trigger = resolveQuestlineResponseTrigger(response?.trigger)
  const target = responseTargetLabel(response)

  return target
    ? `${trigger.label} · ${target}`
    : trigger.label
}

function addResponse() {
  editingResponse.value = createResponse()
  editingResponseId.value = null
  responseEditorOpen.value = true
}

function openResponseEditor(response) {
  editingResponse.value = {...response}
  editingResponseId.value = response.id
  responseEditorOpen.value = true
}

function applyResponseEdit() {
  const block = editingBlock.value
  const response = editingResponse.value

  if (!block || !response) {
    return
  }

  const title = response.title.trim()

  if (!title) {
    return
  }

  if (
    response.trigger === 'open-route' &&
    !isKnownAppRoute(response.target)
  ) {
    return
  }

  if (
    response.trigger === 'open-route' &&
    response.target === '/skill-tree' &&
    response.subsection &&
    !isKnownSkillTree(response.subsection)
  ) {
    return
  }

  if (
    response.trigger === 'open-route' &&
    response.target === '/builder' &&
    response.subsection &&
    !isKnownWorkoutTemplate(response.subsection)
  ) {
    return
  }

  if (
    response.trigger === 'open-url' &&
    !/^https?:\/\//i.test(response.target || '')
  ) {
    return
  }

  if (
    response.trigger === 'open-skilltree' &&
    !isKnownSkillTree(response.target)
  ) {
    return
  }

  if (
    response.trigger === 'suggest-skills' &&
    (
      !['focus', 'recent'].includes(response.target) ||
      (response.subsection && !isKnownSkillTree(response.subsection))
    )
  ) {
    return
  }

  if (
    response.trigger === 'suggest-workouts' &&
    !['period', 'recent'].includes(response.target)
  ) {
    return
  }

  if (
    response.trigger === 'open-rlg-module' &&
    !RLG_MODULE_TYPE_OPTIONS.some(
      option => option.value === response.target
    )
  ) {
    return
  }

  if (
    response.trigger === 'open-questline' &&
    !isKnownQuestlineTarget(response.target)
  ) {
    return
  }

  if (
    response.trigger === 'track-sleep' &&
    !SLEEP_TRACK_TARGETS.some(
      option => option.value === response.target
    )
  ) {
    return
  }

  const nextResponse = {
    ...response,
    title
  }

  const index = editingResponseId.value
    ? block.responses.findIndex(
      item => item.id === editingResponseId.value
    )
    : -1

  if (index === -1) {
    block.responses.push(nextResponse)
  } else {
    block.responses.splice(index, 1, nextResponse)
  }

  touchBlock(block)
  responseEditorOpen.value = false
  editingResponse.value = null
  editingResponseId.value = null
}

function deleteResponse(response) {
  const block = editingBlock.value

  if (!block) {
    return
  }

  block.responses = block.responses.filter(
    item => item.id !== response.id
  )

  touchBlock(block)

  if (editingResponseId.value === response.id) {
    responseEditorOpen.value = false
    editingResponse.value = null
    editingResponseId.value = null
  }
}

function requestDeleteResponse(response) {
  if (skipResponseDeleteConfirm.value) {
    deleteResponse(response)

    return
  }

  responseToDelete.value = response
  showResponseDelete.value = true
}

function confirmDeleteResponse(dontAsk = false) {
  skipResponseDeleteConfirm.value = Boolean(dontAsk)

  const response = responseToDelete.value

  responseToDelete.value = null
  showResponseDelete.value = false

  if (response) {
    deleteResponse(response)
  }
}

function deleteEditingResponse() {
  if (!editingResponseId.value) {
    return
  }

  const response = editingBlock.value?.responses.find(
    item => item.id === editingResponseId.value
  )

  if (response) {
    requestDeleteResponse(response)
  }
}

/**
 * Jede Textänderung stempelt den Block neu – so entscheidet der
 * Dreier-Merge Feldkonflikte pro Block richtig.
 */
function touchBlock(block) {
  block.updatedAt = Date.now()
}

function save() {
  if (!draft.value.title.trim()) {
    titleError.value = true

    return
  }

  if (
    draft.value.narratorMode === 'narrator' &&
    !isValidNarratorImageUrl(draft.value.narratorImageUrl)
  ) {
    narratorImageError.value = true
    narratorOpen.value = true

    return
  }

  emit('save', {
    id: props.questline?.id,
    title: draft.value.title.trim(),
    trigger: draft.value.trigger,
    narratorMode: draft.value.narratorMode,
    narratorImageUrl: normalizeNarratorImageUrl(draft.value.narratorImageUrl),
    narratorName: draft.value.narratorName.trim(),
    nextSound: normalizeQuestlineSoundUrl(draft.value.nextSound),
    backgroundMusic: normalizeQuestlineSoundUrl(draft.value.backgroundMusic),
    blocks: draft.value.blocks.map(block => ({...block}))
  })

  updateVisible(false)
}

// endregion FUNCTIONS
</script>

<style scoped>
.questline-editor {
  width: 760px;
  max-width: 95vw;
}

.questline-editor__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.questline-editor__body {
  display: flex;
  flex-direction: column;
  gap: 0;

  max-height: calc(90vh - 205px);
  overflow-y: auto;

  padding: 0;
}

.questline-editor__section-header {
  min-height: 32px;

  padding: 0 8px !important;
}

.questline-editor__separator {
  margin: 0;
}

.questline-editor__section {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.questline-editor__row {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}

.questline-editor__half {
  flex: 0 0 calc(50% - 3px);
  min-width: 0;
}

.questline-editor__section-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.questline-editor__section-head .text-caption {
  flex: 1 1 auto;
  min-width: 0;
}

.questline-editor__narrator-layout {
  display: flex;
  align-items: stretch;
  gap: 8px;
}

.questline-editor__narrator-fields {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 6px;

  min-width: 0;
}

.questline-editor__narrator-name-row {
  display: flex;
  align-items: center;
  gap: 6px;

  min-width: 0;
}

.questline-editor__narrator-name-row .col {
  min-width: 0;
}

.questline-editor__narrator-preview {
  flex: 0 0 124px;
  width: 124px;
  overflow: hidden;

  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 8px;
}

.questline-editor__narrator-preview-img {
  display: block;

  width: 100%;
  height: 100%;
}

.questline-editor__narrator-preview-error,
.questline-editor__narrator-preview-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 100%;

  font-size: 10px;
  opacity: 0.7;
}

.questline-editor__empty {
  padding: 16px;
  text-align: center;
  border: 1px dashed rgba(128, 128, 128, 0.45);
  border-radius: 8px;
}

.questline-block-editor {
  width: 680px;
  max-width: 95vw;
}

.questline-block-editor__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.questline-block-editor__body {
  display: flex;
  flex-direction: column;
  gap: 6px;

  max-height: calc(90vh - 210px);
  overflow-y: auto;
}

.questline-block-editor__text-head {
  display: flex;
  justify-content: flex-end;
}

.questline-block-responses {
  display: flex;
  flex-direction: column;
  gap: 6px;

  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px solid rgba(128, 128, 128, 0.25);
}

.questline-block-responses__head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.questline-response-editor {
  width: 420px;
  max-width: 95vw;
}

.questline-response-editor__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.questline-response-editor__body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.questline-response-editor__actions {
  display: flex;
  align-items: center;

  padding: 8px 16px 12px;
}

.questline-block-cover {
  width: 460px;
  max-width: 95vw;
}

.questline-block-cover__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.questline-block-cover__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.questline-block-cover__preview {
  width: 100%;
  height: 140px;
  overflow: hidden;

  border: 1px solid rgba(128, 128, 128, 0.45);
  border-radius: 8px;
}

.questline-block-cover__img {
  width: 100%;
  height: 100%;
}

.questline-block-cover__error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;

  opacity: 0.7;
}

.questline-block-editor__actions {
  display: flex;
  align-items: center;

  padding: 8px 16px 12px;
}

@media (max-width: 599px) {
  /* Android/schmale Screens: Name und Bild-URL untereinander. */
  .questline-editor__row {
    flex-direction: column;
  }

  .questline-editor__half {
    flex-basis: auto;
    width: 100%;
  }
}
</style>
