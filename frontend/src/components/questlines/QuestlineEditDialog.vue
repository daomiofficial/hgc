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
          v-if="seedForQuestline"
          class="toolbar-btn"
          flat
          no-caps
          dense
          icon="mdi-restore"
          label="Seed neu laden"
          @click="resetToSeedContent"
        >
          <q-tooltip>
            Ersetzt die Inhalte durch die ausgelieferte Seed-Version
            (Speichern übernimmt).
          </q-tooltip>
        </q-btn>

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
          <div
            class="questline-editor__half row items-start no-wrap q-gutter-xs"
          >
            <q-input
              v-model="draft.title"
              class="col"
              outlined
              dense
              hide-bottom-space
              label="Titel"
              placeholder="z. B. Morgen-Routine"
              :error="titleError"
              error-message="Bitte einen Titel eingeben."
              @update:model-value="titleError = false"
            />

            <LanguageTextEditorButton
              v-if="props.questline?.id"
              context="questline"
              :entity-id="props.questline.id"
              field="title"
              :fallback="draft.title"
            />
          </div>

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

        <div
          v-if="draft.trigger === 'interval' || draft.trigger === 'time-window'"
          class="questline-editor__row q-mt-sm"
        >
          <q-input
            v-if="draft.trigger === 'interval'"
            v-model="draft.intervalMinutes"
            class="questline-editor__half"
            type="number"
            :min="15"
            :max="1440"
            step="15"
            outlined
            dense
            hide-bottom-space
            label="Intervall (Minuten)"
          />

          <template
            v-else-if="draft.trigger === 'time-window' || draft.trigger === 'wake-window'"
          >
            <q-input
              v-if="draft.trigger === 'time-window'"
              v-model="draft.timeOfDay"
              class="questline-editor__half"
              outlined
              dense
              hide-bottom-space
              mask="##:##"
              label="Uhrzeit (HH:MM)"
            />

            <q-input
              v-model="draft.timeWindowBeforeMinutes"
              class="questline-editor__half"
              type="number"
              :min="0"
              :max="1440"
              step="15"
              outlined
              dense
              hide-bottom-space
              label="Vorher (Minuten)"
            />

            <q-input
              v-model="draft.timeWindowAfterMinutes"
              class="questline-editor__half"
              type="number"
              :min="0"
              :max="1440"
              step="15"
              outlined
              dense
              hide-bottom-space
              label="Nachher (Minuten)"
            />
          </template>
        </div>

        <div
          v-if="draft.trigger === 'time-window'"
          class="questline-editor__dynamic-wake q-mt-sm"
        >
          <q-checkbox
            v-model="draft.dynamicWakeWindow"
            dense
            color="primary"
            :label="$t('questlineEditor.dynamicWakeWindow')"
          />

          <div class="text-caption text-grey-7">
            {{ $t('questlineEditor.dynamicWakeWindowHint') }}
          </div>

          <div
            v-if="draft.dynamicWakeWindow && dynamicWakePreview"
            class="text-caption q-mt-xs"
          >
            <template
              v-if="dynamicWakePreview.source === 'fallback'"
            >
              {{ $t('questlineEditor.dynamicFallback', {
                count: dynamicWakePreview.sampleDays,
                min: dynamicWakePreview.minDays
              }) }}
            </template>
            <template v-else>
              {{ $t('questlineEditor.dynamicActive', {
                start: formatMinutesOfDay(dynamicWakePreview.startMinutes),
                end: formatMinutesOfDay(dynamicWakePreview.endMinutes)
              }) }}
              · {{ dynamicWakePreview.source === 'sleep'
                ? $t('questlineEditor.dynamicSourceSleep')
                : $t('questlineEditor.dynamicSourcePresence') }}
            </template>
          </div>
        </div>

        <div
          v-if="draft.trigger === 'wake-window'"
          class="text-caption q-mt-xs"
        >
          <template v-if="wakeInfo.fallback">
            Fallback: <strong>{{ wakeInfoLabel }}</strong>
            · zu wenige Einträge ({{ wakeInfo.count }}/3)
          </template>
          <template v-else>
            Ø Aufwachzeit: <strong>{{ wakeInfoLabel }}</strong>
          </template>
        </div>

        <!-- Start nach Seitenwechsel: Mini (Default) oder großer Dialog. -->
        <div class="questline-editor__row q-mt-sm">
          <q-select
            v-model="draft.pageStartMode"
            class="questline-editor__half"
            :options="PAGE_START_MODE_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            outlined
            dense
            label="Start bei Seitenwechsel"
            options-dense
          >
            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                  <q-item-label caption>
                    {{ scope.opt.description }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </div>
      </q-card-section>

      <q-separator color="grey-7"/>

      <!-- BODY: Akkordeon-Sections -->
      <q-card-section
        ref="editorBodyRef"
        class="questline-editor__body"
      >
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
            <q-select
              v-model="draft.presentation"
              outlined
              dense
              hide-bottom-space
              label="Darstellung"
              :options="PRESENTATION_OPTIONS"
              option-label="label"
              option-value="value"
              emit-value
              map-options
              options-dense
            >
              <template #prepend>
                <q-icon
                  :name="draft.presentation === 'bubble'
                    ? 'mdi-message-text-outline'
                    : 'mdi-card-outline'"
                  size="18px"
                />
              </template>
            </q-select>

            <div class="text-caption text-grey-7">
              Dialog: klassische Leiste unten. Freiflug: verschiebbare
              Narrator-Bubble mit „Verstanden“-Button.
            </div>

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
                Hierarchie: Dialog → Antworten → Unterdialoge. Entsperren
                zum Bearbeiten.
              </div>

              <SortableLockButton
                v-model="hierarchyUnlocked"
                lock-label="Hierarchie sperren"
                unlock-label="Hierarchie entsperren"
              />

              <q-btn
                class="questline-editor__add-block"
                outline
                dense
                no-caps
                color="primary"
                icon="add"
                label="Text"
                aria-label="Text-Block hinzufügen"
                @click="addBlock"
              />

              <q-btn
                class="questline-editor__add-block"
                outline
                dense
                no-caps
                color="primary"
                icon="add"
                label="Aktion"
                aria-label="Aktion ohne Dialog hinzufügen"
                @click="addAction"
              />
            </div>

            <div
              v-if="invalidDrop"
              class="text-caption text-negative"
            >
              {{ invalidDrop.message }}
            </div>

            <div
              v-if="!hierarchyRows.length"
              class="questline-editor__empty text-caption"
            >
              Noch keine Inhalte – mit „+ Text“ einen Dialog oder mit
              „+ Aktion“ einen Button ohne Dialog anlegen.
            </div>

            <div
              v-else
              ref="treeRef"
              class="questline-editor__tree"
              :class="{
                'questline-editor__tree--dragging': dragState
              }"
            >
              <template
                v-for="row in hierarchyRows"
                :key="row.key"
              >
                <!-- AKTIONEN-GRUPPE (ohne Dialog) -->
                <div
                  v-if="row.type === 'actions-header'"
                  class="questline-editor__node questline-editor__actions-header"
                >
                  <q-icon name="mdi-flash-outline" size="16px"/>
                  <span>Aktionen</span>
                  <span class="text-caption text-grey-6">ohne Dialog</span>
                </div>

                <!-- DIALOG -->
                <div
                  v-else-if="row.type === 'block'"
                  class="questline-editor__node questline-editor__node--block"
                  :class="{
                    'questline-editor__node--orphan': row.orphan
                  }"
                  :style="{ paddingLeft: `${row.depth * 22}px` }"
                >
                  <div
                    class="questline-editor__node-row"
                    :class="{
                      'questline-editor__node-row--invalid':
                        invalidDrop && invalidDrop.id === row.block.id,
                      'questline-editor__node-row--dragging':
                        dragState && dragState.id === row.block.id
                    }"
                  >
                    <q-btn
                      v-if="row.hasChildren"
                      class="toolbar-btn questline-editor__collapse-btn"
                      flat
                      round
                      dense
                      :icon="row.collapsed
                        ? 'mdi-chevron-right'
                        : 'mdi-chevron-down'"
                      :aria-label="row.collapsed
                        ? 'Unterpunkte ausklappen'
                        : 'Unterpunkte einklappen'"
                      @click.stop="toggleBlockCollapsed(row.block.id)"
                    >
                      <q-tooltip>
                        {{ row.collapsed
                          ? 'Unterpunkte ausklappen'
                          : 'Unterpunkte einklappen' }}
                      </q-tooltip>
                    </q-btn>

                    <span
                      v-else
                      class="questline-editor__collapse-btn questline-editor__collapse-btn--empty"
                    />

                    <span
                      v-if="hierarchyUnlocked"
                      class="questline-editor__drag-handle"
                      aria-label="Dialog verschieben"
                      title="Ziehen zum Verschieben"
                      @click.stop
                      @pointerdown.stop.prevent="startPointerDrag(
                        $event, row.block, 'block'
                      )"
                    >
                      <q-icon name="mdi-drag-vertical" size="18px"/>
                    </span>

                    <q-input
                      v-if="hierarchyUnlocked"
                      v-model="row.block.title"
                      class="questline-editor__title-input"
                      dense
                      borderless
                      hide-bottom-space
                      :placeholder="blockContentTitle(row.block) || 'Titel'"
                      aria-label="Titel des Inhalts"
                      maxlength="80"
                      @update:model-value="touchBlock(row.block)"
                    />

                    <q-item-label
                      v-else
                      lines="1"
                      class="questline-editor__node-title"
                    >
                      {{ blockListItemTitle(row.block) }}
                    </q-item-label>

                    <LanguageTextEditorButton
                      v-if="hierarchyUnlocked"
                      context="questline-block"
                      :entity-id="row.block.id"
                      field="title"
                      :fallback="row.block.title
                        || blockContentTitle(row.block)"
                      @click.stop
                    />

                    <q-icon
                      v-if="invalidDrop && invalidDrop.id === row.block.id"
                      class="questline-editor__invalid-mark"
                      name="mdi-close-circle"
                      color="negative"
                      size="24px"
                    >
                      <q-tooltip>{{ invalidDrop.message }}</q-tooltip>
                    </q-icon>

                    <q-badge
                      v-if="row.orphan"
                      color="warning"
                      class="questline-editor__node-badge"
                    >
                      Nicht verbunden
                    </q-badge>

                    <q-space/>

                    <q-chip
                      class="questline-editor__next-chip"
                      :class="{
                        'questline-editor__next-chip--auto':
                          blockNextModeOf(row.block) === 'auto',
                        'questline-editor__next-chip--static':
                          !hierarchyUnlocked
                      }"
                      :clickable="hierarchyUnlocked"
                      :ripple="hierarchyUnlocked"
                      dense
                      @click.stop
                    >
                      <q-icon
                        :name="blockNextIcon(row.block)"
                        size="16px"
                      />

                      <span
                        v-if="blockNextLabel(row.block)"
                        class="questline-editor__next-chip-label"
                      >
                        {{ blockNextLabel(row.block) }}
                      </span>

                      <q-tooltip v-if="blockNextModeOf(row.block) === 'auto'">
                        Weiter zum nächsten Block
                      </q-tooltip>

                      <q-menu v-if="hierarchyUnlocked">
                        <q-list
                          class="questline-editor__next-menu"
                          dense
                        >
                          <q-item
                            clickable
                            v-close-popup
                            @click="setBlockNextMode(row.block, 'auto')"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-arrow-down"/>
                            </q-item-section>
                            <q-item-section>
                              <q-item-label>Nächster Block</q-item-label>
                              <q-item-label caption>
                                Standard – der Block darunter
                              </q-item-label>
                            </q-item-section>
                          </q-item>

                          <q-item
                            clickable
                            @click="setBlockNextMode(row.block, 'block')"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-arrow-right"/>
                            </q-item-section>
                            <q-item-section>
                              <q-item-label>Zu bestimmtem Block</q-item-label>
                              <q-item-label caption>
                                Sprung zu einem anderen Inhalt
                              </q-item-label>
                            </q-item-section>
                          </q-item>

                          <q-item
                            clickable
                            v-close-popup
                            @click="setBlockNextMode(row.block, 'end')"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-close"/>
                            </q-item-section>
                            <q-item-section>
                              <q-item-label>Danach Dialog schließen</q-item-label>
                              <q-item-label caption>Questline beenden</q-item-label>
                            </q-item-section>
                          </q-item>

                          <template v-if="blockNextModeOf(row.block) === 'block'">
                            <q-separator/>

                            <div class="questline-editor__next-menu-label">
                              Zielblock
                            </div>

                            <q-item
                              v-for="option in responseBlockOptions"
                              :key="option.value"
                              clickable
                              v-close-popup
                              @click="setBlockNextTarget(row.block, option.value)"
                            >
                              <q-item-section avatar>
                                <q-icon
                                  :name="row.block.nextBlockId === option.value
                                    ? 'mdi-check'
                                    : 'mdi-arrow-right-thin'"
                                />
                              </q-item-section>
                              <q-item-section>
                                <q-item-label lines="1">
                                  {{ option.label }}
                                </q-item-label>
                              </q-item-section>
                            </q-item>
                          </template>
                        </q-list>
                      </q-menu>
                    </q-chip>

                    <q-btn
                      v-if="hierarchyUnlocked"
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      icon="mdi-image-outline"
                      aria-label="Alternatives Cover bearbeiten"
                      @click.stop="openBlockCover(row.block)"
                    >
                      <q-tooltip>Alternatives Cover</q-tooltip>
                    </q-btn>

                    <q-btn
                      v-if="hierarchyUnlocked"
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      color="negative"
                      icon="delete"
                      aria-label="Block löschen"
                      @click.stop="requestDeleteBlock(row.block)"
                    >
                      <q-tooltip>Block löschen</q-tooltip>
                    </q-btn>

                    <q-btn
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      :icon="editingBlockId === row.block.id
                        ? 'mdi-chevron-up'
                        : 'mdi-chevron-down'"
                      :aria-label="editingBlockId === row.block.id
                        ? 'Inhalt einklappen'
                        : 'Inhalt aufklappen'"
                      @click.stop="openBlockEditor(row.block)"
                    >
                      <q-tooltip>
                        {{ editingBlockId === row.block.id
                          ? 'Inhalt einklappen'
                          : 'Inhalt aufklappen' }}
                      </q-tooltip>
                    </q-btn>
                  </div>

                  <q-slide-transition>
                    <div
                      v-if="editingBlock && editingBlock.id === row.block.id"
                      class="questline-editor__block-inline"
                    >
                      <RichTextInput
                        ref="blockEditorRef"
                        v-model="editingBlock.text"
                        min-height="2.25rem"
                        placeholder="Text eingeben… (Enter für neue Zeile)"
                        @update:model-value="touchBlock(editingBlock)"
                      />
                    </div>
                  </q-slide-transition>
                </div>

                <!-- ANTWORT -->
                <div
                  v-else-if="row.type === 'answer'"
                  class="questline-editor__node questline-editor__node--answer"
                  :style="{ paddingLeft: `${row.depth * 22}px` }"
                >
                  <div
                    class="questline-editor__node-row questline-editor__answer-row"
                    :class="{
                      'questline-editor__answer-row--open':
                        editingResponseId === row.response.id,
                      'questline-editor__node-row--invalid':
                        invalidDrop && invalidDrop.id === row.response.id,
                      'questline-editor__node-row--dragging':
                        dragState && dragState.id === row.response.id
                    }"
                    role="button"
                    tabindex="0"
                    @click="toggleResponseEditor(row.response)"
                    @keydown.enter.prevent="toggleResponseEditor(row.response)"
                  >
                    <span
                      v-if="hierarchyUnlocked && row.block"
                      class="questline-editor__drag-handle"
                      aria-label="Antwort verschieben"
                      title="Ziehen zum Verschieben"
                      @click.stop
                      @pointerdown.stop.prevent="startPointerDrag(
                        $event, row.response, 'response', row.block
                      )"
                    >
                      <q-icon name="mdi-drag-vertical" size="18px"/>
                    </span>

                    <q-icon
                      :name="row.block
                        ? 'mdi-subdirectory-arrow-right'
                        : 'mdi-flash-outline'"
                      size="16px"
                      class="questline-editor__node-icon"
                    />

                    <q-badge
                      outline
                      :color="row.block ? 'secondary' : 'primary'"
                      class="questline-editor__node-badge"
                    >
                      {{ row.block ? 'Antwort' : 'Aktion' }}
                    </q-badge>

                    <q-input
                      v-if="hierarchyUnlocked"
                      v-model="row.response.title"
                      class="questline-editor__title-input"
                      dense
                      borderless
                      hide-bottom-space
                      placeholder="Antworttitel"
                      aria-label="Titel der Antwort"
                      maxlength="60"
                      @click.stop
                      @keydown.stop
                      @update:model-value="touchBlock(row.block)"
                    />

                    <span
                      v-else
                      class="questline-editor__node-title"
                    >
                      {{ responseTitle(row.response) || 'Unbenannte Antwort' }}
                    </span>

                    <LanguageTextEditorButton
                      v-if="hierarchyUnlocked"
                      context="questline-response"
                      :entity-id="row.response.id"
                      field="title"
                      :fallback="row.response.title || 'Unbenannte Antwort'"
                      @click.stop
                    />

                    <q-icon
                      v-if="invalidDrop && invalidDrop.id === row.response.id"
                      class="questline-editor__invalid-mark"
                      name="mdi-close-circle"
                      color="negative"
                      size="24px"
                    >
                      <q-tooltip>{{ invalidDrop.message }}</q-tooltip>
                    </q-icon>

                    <span
                      v-if="!hierarchyUnlocked"
                      class="questline-editor__node-meta"
                    >
                      {{ responseTriggerLabel(row.response) }}
                    </span>

                    <span class="questline-editor__node-meta">
                      {{ responseTargetSummary(row.response) }}
                    </span>

                    <q-space/>

                    <q-btn
                      v-if="hierarchyUnlocked && row.block"
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      icon="add"
                      aria-label="Unterdialog hinzufügen"
                      @click.stop="addChildBlock(row.response)"
                    >
                      <q-tooltip>Unterdialog hinzufügen</q-tooltip>
                    </q-btn>

                    <q-btn
                      v-if="hierarchyUnlocked"
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      color="negative"
                      icon="delete"
                      aria-label="Antwort löschen"
                      @click.stop="requestDeleteResponse(row.response, row.block)"
                    >
                      <q-tooltip>Antwort löschen</q-tooltip>
                    </q-btn>

                    <q-btn
                      class="toolbar-btn"
                      flat
                      round
                      dense
                      :icon="editingResponseId === row.response.id
                        ? 'mdi-chevron-up'
                        : 'mdi-chevron-down'"
                      :aria-label="editingResponseId === row.response.id
                        ? 'Antwort einklappen'
                        : 'Antwort aufklappen'"
                      @click.stop="toggleResponseEditor(row.response)"
                    >
                      <q-tooltip>
                        {{ editingResponseId === row.response.id
                          ? 'Antwort einklappen'
                          : 'Antwort aufklappen' }}
                      </q-tooltip>
                    </q-btn>
                  </div>

                  <q-slide-transition>
                    <div
                      v-if="editingResponseId === row.response.id
                        && editingResponse"
                      class="questline-response-inline"
                    >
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
                            :name="resolveQuestlineResponseTrigger(
                              editingResponse.trigger
                            ).icon"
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
                              <q-item-label caption>
                                {{ scope.opt.path }}
                              </q-item-label>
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
                            || editingResponse.target === '/builder'
                            || editingResponse.target === '/statistics')"
                        v-model="editingResponse.subsection"
                        outlined
                        dense
                        hide-bottom-space
                        :label="editingResponse.target === '/statistics'
                          ? 'Tab'
                          : 'Subsection'"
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
                              : editingResponse.target === '/statistics'
                                ? 'mdi-chart-box-outline'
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
                        v-if="editingResponse.trigger === 'open-rlg-module'"
                        v-model="editingResponse.moduleId"
                        outlined
                        dense
                        hide-bottom-space
                        label="Bestimmtes Modul (optional)"
                        :options="rlgModuleOptions"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        options-dense
                      >
                        <template #prepend>
                          <q-icon name="mdi-format-list-bulleted" size="18px"/>
                        </template>
                      </q-select>

                      <q-select
                        v-if="editingResponse.trigger === 'open-ui'"
                        v-model="editingResponse.target"
                        outlined
                        dense
                        hide-bottom-space
                        label="UI-Fläche"
                        :options="UI_SURFACE_TARGETS"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        options-dense
                      >
                        <template #prepend>
                          <q-icon name="mdi-application-cog-outline" size="18px"/>
                        </template>
                      </q-select>

                      <q-select
                        v-if="editingResponse.trigger === 'open-music'"
                        v-model="editingResponse.target"
                        outlined
                        dense
                        hide-bottom-space
                        label="Musik"
                        :options="MUSIC_OPEN_TARGETS"
                        option-label="label"
                        option-value="value"
                        emit-value
                        map-options
                        options-dense
                      >
                        <template #prepend>
                          <q-icon name="mdi-music-box-multiple-outline" size="18px"/>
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

                      <template v-if="canSetResponseFlow">
                        <div
                          v-if="responseChildBlock(editingResponse)"
                          class="questline-block-editor__child"
                        >
                          <div class="text-caption text-grey-6">
                            Unterdialog: „{{ blockListItemTitle(
                              responseChildBlock(editingResponse)
                            ) }}“ – im Baum unter dieser Antwort.
                          </div>
                        </div>

                        <template v-else>
                          <q-select
                            v-model="responseFlow"
                            :options="RESPONSE_FLOW_OPTIONS"
                            option-label="label"
                            option-value="value"
                            emit-value
                            map-options
                            outlined
                            dense
                            hide-bottom-space
                            label="Verweis / Ende"
                          />

                          <q-select
                            v-if="responseFlow === 'block'"
                            v-model="editingResponse.nextBlockId"
                            :options="responseBlockOptions"
                            option-label="label"
                            option-value="value"
                            emit-value
                            map-options
                            outlined
                            dense
                            hide-bottom-space
                            label="Zielblock"
                          />
                        </template>
                      </template>

                      <div
                        v-if="!canSaveResponse"
                        class="text-caption text-grey-6"
                      >
                        Antwort noch unvollständig – Titel und Ziel ergänzen.
                      </div>
                    </div>
                  </q-slide-transition>
                </div>

                <!-- + ANTWORT -->
                <div
                  v-else-if="row.type === 'add-answer'
                    && (hierarchyUnlocked || !row.block.responses.length)"
                  class="questline-editor__node questline-editor__node--add"
                  :style="{ paddingLeft: `${row.depth * 22}px` }"
                >
                  <q-btn
                    v-if="hierarchyUnlocked"
                    class="toolbar-btn"
                    flat
                    dense
                    no-caps
                    color="primary"
                    icon="add"
                    label="Antwort"
                    @click="addResponseTo(row.block)"
                  />

                  <span
                    v-else-if="!row.block.responses.length"
                    class="text-caption text-grey-6"
                  >
                    Keine Antworten
                  </span>
                </div>

                <!-- DROP-SLOT -->
                <div
                  v-else-if="row.type === 'slot' && dragState"
                  class="questline-editor__drop-slot"
                  :class="{
                    'questline-editor__drop-slot--valid': slotIsValid(row),
                    'questline-editor__drop-slot--invalid': !slotIsValid(row),
                    'questline-editor__drop-slot--hover': hoverSlotKey === row.key
                  }"
                  :data-slot-key="row.key"
                  :style="{ paddingLeft: `${row.depth * 22 + 12}px` }"
                >
                  <div class="questline-editor__drop-line"/>
                </div>

                <!-- VERWEIS -->
                <div
                  v-else-if="row.type === 'reference'"
                  class="questline-editor__node questline-editor__node--reference"
                  :style="{ paddingLeft: `${row.depth * 22}px` }"
                >
                  <div
                    class="questline-editor__flow-line"
                    :class="{ 'cursor-pointer': row.block }"
                    @click="row.block && openBlockEditor(row.block)"
                  >
                    <q-icon
                      :name="row.label === 'Schleife'
                        ? 'mdi-backup-restore'
                        : 'mdi-arrow-right-top'"
                      size="14px"
                    />

                    <span>
                      {{ row.label }}<template v-if="row.block">
                        · {{ blockListItemTitle(row.block) }}
                      </template>
                    </span>
                  </div>
                </div>

                <!-- ENDE -->
                <div
                  v-else-if="row.type === 'terminal'"
                  class="questline-editor__node questline-editor__node--reference"
                  :style="{ paddingLeft: `${row.depth * 22}px` }"
                >
                  <div class="questline-editor__flow-line text-caption text-grey-6">
                    <q-icon name="mdi-stop-circle-outline" size="14px"/>
                    <span>{{ row.label }}</span>
                  </div>
                </div>
              </template>
            </div>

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

  <ConfirmDeleteDialog
    v-model="showBlockDelete"
    title="Inhalt löschen"
    :message="blockDeleteMessage"
    @confirm="confirmDeleteBlock"
  />

  <ConfirmDeleteDialog
    v-model="showResponseDelete"
    title="Antwort löschen"
    :message="responseDeleteMessage"
    @confirm="confirmDeleteResponse"
  />

  <Teleport to="body">
    <div
      v-if="dragPointer.visible"
      class="questline-editor__drag-ghost"
      aria-hidden="true"
      :style="dragGhostStyle"
    >
      <q-icon
        :name="dragPointer.type === 'block'
          ? 'mdi-message-text-outline'
          : 'mdi-subdirectory-arrow-right'"
        size="16px"
      />

      <span class="questline-editor__drag-ghost-label">
        {{ dragPointer.title }}
      </span>
    </div>
  </Teleport>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue'

import ButtonInfoDialog from '@/components/button/ButtonInfoDialog.vue'
import ConfirmDeleteDialog from '@/components/general/ConfirmDeleteDialog.vue'
import LanguageTextEditorButton from '@/components/general/LanguageTextEditorButton.vue'
import RichTextInput from '@/components/general/RichTextInput.vue'
import SortableLockButton from '@/components/general/SortableLockButton.vue'
import {APP_ROUTES} from '@/data/appRoutes'
import {
  RLG_MODULE_TYPE_OPTIONS,
  resolveRlgModuleType
} from '@/data/RLG/rlgModuleTypes'
import {
  DEFAULT_QUESTLINE_INTERVAL_MINUTES,
  DEFAULT_QUESTLINE_TIME_OF_DAY,
  DEFAULT_QUESTLINE_WINDOW_BEFORE_MINUTES,
  DEFAULT_QUESTLINE_WINDOW_AFTER_MINUTES,
  QUESTLINE_TRIGGERS,
  resolveQuestlineTrigger
} from '@/data/questlines/questlineTriggers'
import {
  DEFAULT_QUESTLINE_NARRATOR_MODE,
  isValidNarratorImageUrl,
  normalizeNarratorImageUrl
} from '@/data/questlines/questlineNarratorModes'
import {
  SLEEP_TRACK_TARGETS,
  MUSIC_OPEN_TARGETS,
  UI_SURFACE_TARGETS,
  QUESTLINE_RESPONSE_TRIGGERS,
  resolveQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'
import {
  defaultResponseTarget,
  normalizeResponseTarget,
  resolveResponseTargetLabel,
  sanitizeResponse,
  validateResponse
} from '@/data/questlines/questlineResponseSchema'
import {
  QUESTLINE_BACKGROUND_MUSIC_OPTIONS,
  QUESTLINE_NEXT_SOUND_OPTIONS,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'
import {STATISTICS_TABS} from '@/data/statisticsTabs'
import {QUESTLINE_SEEDS} from '@/data/questlines/seedQuestlines'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {wakeAverageInfo} from '@/utils/sleep/sleepAverage'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {previewSound, stopPreviewSound} from '@/composables/useQuestlineAudio'
import {useQuestlineLabels} from '@/composables/useQuestlineLabels'
import {useWakeWindow} from '@/composables/useWakeWindow'
import {formatMinutesOfDay} from '@/services/sleep/sleepPresence'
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
const rlgPagesStore = useRLGPagesStore()
const sleepStore = useStoreSleep()
const {getEffectiveWakeWindow} = useWakeWindow()

// Ø-Aufwachzeit für den `wake-window`-Trigger (nur Anzeige, nicht gespeichert).
const wakeInfo = computed(() => wakeAverageInfo(sleepStore.entries))

const wakeInfoLabel = computed(() => {
  const minutes = wakeInfo.value.minutes
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
})

const draft = ref(createDraft())

// Live-Vorschau des effektiven Fensters (nur lesend, keine Persistenz):
// dynamischer Präsenz-/Wake-Median ±3 h oder sauberer Manuell-Fallback.
const dynamicWakePreview = computed(() => {
  if (
    draft.value.trigger !== 'time-window' ||
    draft.value.dynamicWakeWindow !== true
  ) {
    return null
  }

  return getEffectiveWakeWindow(draft.value)
})

const {questlineTitle, blockTitle, responseTitle} = useQuestlineLabels()
const titleError = ref(false)
const narratorImageError = ref(false)

// Ausgelieferte Seed-Version dieser Questline (nur dann lässt sich der
// Inhalt zurücksetzen).
const seedForQuestline = computed(
  () => QUESTLINE_SEEDS.find(seed => seed.id === props.questline?.id) ?? null
)

function resetToSeedContent() {
  const seed = seedForQuestline.value

  if (!seed) {
    return
  }

  draft.value.blocks = seed.blocks.map(block => ({
    ...block,
    responses: (block.responses ?? []).map(response => ({...response}))
  }))
  editingBlockId.value = null
  resetBlockSubdialogs()
  collapseAllBlocks()
}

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

// Hierarchie: Struktur/Drag ist standardmäßig gesperrt; Titel-Inputs,
// Aktionen und Drag werden über den Lock entsperrt.
const hierarchyUnlocked = ref(false)
// Eingeklappte Hierarchie-Knoten (Standard: beim Öffnen alle Überknoten zu).
const collapsedBlockIds = reactive(new Set())
const coverDialogOpen = ref(false)
const editingBlockId = ref(null)
const blockEditorRef = ref(null)

// Drag & Drop der Hierarchie: Pointer-Events (Maus, Touch, Stift) + Drop-Slots.
const dragState = ref(null)
const hoverSlotKey = ref(null)
const invalidDrop = ref(null)
const dragPointer = ref({visible: false, x: 0, y: 0, title: '', type: ''})
const treeRef = ref(null)
const editorBodyRef = ref(null)
const dragGhostStyle = computed(() => ({
  left: `${dragPointer.value.x}px`,
  top: `${Math.max(56, dragPointer.value.y - 44)}px`
}))
let invalidDropTimer = null
let pointerSession = null
let autoScrollFrame = null
let autoScrollSpeed = 0
let suppressClickUntil = 0

// Antworten: Inline-Editor, immer nur die aktuell aufgeklappte Antwort.
const editingResponseId = ref(null)

const editingResponse = computed(() => {
  const id = editingResponseId.value

  if (!id) {
    return null
  }

  for (const block of draft.value.blocks) {
    const response = (block.responses ?? []).find(item => item.id === id)

    if (response) {
      return response
    }
  }

  // Aktionen ohne Dialog liegen direkt an der Questline.
  return (draft.value.actions ?? []).find(item => item.id === id) ?? null
})

const PRESENTATION_OPTIONS = [
  {label: 'Dialog (unten)', value: 'dialog'},
  {label: 'Freiflug-Bubble', value: 'bubble'}
]

const RESPONSE_FLOW_OPTIONS = [
  {label: 'Hier bleiben', value: 'stay'},
  {label: 'Verweis auf Block …', value: 'block'},
  {label: 'Questline beenden', value: 'close'}
]

const RESPONSE_FLOW_TRIGGERS = new Set([
  'open-route',
  'open-url',
  'open-skilltree',
  'open-rlg-module',
  'open-music',
  'open-ui',
  'track-sleep'
])

const responseFlow = computed({
  get: () => {
    const response = editingResponse.value

    if (!response) {
      return 'stay'
    }

    if (response.closeNarrator) {
      return 'close'
    }

    if (responseChildBlock(response)) {
      return 'child'
    }

    return response.nextBlockId ? 'block' : 'stay'
  },
  set: value => {
    const response = editingResponse.value

    if (!response) {
      return
    }

    response.closeNarrator = value === 'close'

    if (value !== 'block') {
      response.nextBlockId = ''
    } else if (!response.nextBlockId) {
      response.nextBlockId = responseBlockOptions.value[0]?.value ?? ''
    }
  }
})

const responseBlockOptions = computed(() => (
  (draft.value.blocks ?? [])
    .filter(block => !isRichTextEmpty(block.text))
    .map((block, index) => ({
      label: blockListItemTitle(block) || `Block ${index + 1}`,
      value: block.id
    }))
))

const canSetResponseFlow = computed(() => (
  RESPONSE_FLOW_TRIGGERS.has(editingResponse.value?.trigger)
))

const blockDeleteMessage = computed(() => {
  const count = blockToDelete.value
    ? ownedDescendantBlockIds(blockToDelete.value).size
    : 0

  return count
    ? `Soll dieser Inhalt mit ${count} untergeordneten ${
      count === 1 ? 'Dialog' : 'Dialogen'
    } gelöscht werden?`
    : 'Soll dieser Inhalt wirklich gelöscht werden?'
})

const responseDeleteMessage = computed(() => {
  const response = responseToDelete.value
  const count = response ? ownedChildBlockIds(response).size : 0
  const title = responseTitle(response) || 'Unbenannte Antwort'

  return count
    ? `Soll die Antwort „${title}“ mit ${count} untergeordneten ${
      count === 1 ? 'Dialog' : 'Dialogen'
    } gelöscht werden?`
    : `Soll die Antwort „${title}“ wirklich gelöscht werden?`
})

/**
 * Hierarchie-Anzeige: Dialoge und Antworten wechseln sich ab.
 * Wurzeln sind Blöcke ohne `parentResponseId`; Unterdialoge hängen an der
 * Antwort, deren ID sie als Eltern tragen. „Weiter“ ist der nächste
 * Geschwister-Dialog (gleiche Ebene), Verweise bleiben eigene Zeilen.
 */
const hierarchyRows = computed(() => {
  const blocks = draft.value.blocks ?? []
  const actions = draft.value.actions ?? []

  if (blocks.length === 0 && actions.length === 0) {
    return []
  }

  const rows = []
  const visited = new Set()
  const byParent = new Map()
  const byId = new Map()
  let rowIndex = 0

  const push = row => {
    rows.push({
      ...row,
      ancestors: row.ancestors ?? [],
      key: `tree-${rowIndex++}`
    })
  }

  // Aktionen ohne Dialog stehen als eigene Gruppe über der Dialog-Hierarchie.
  if (actions.length) {
    push({type: 'actions-header'})

    actions.forEach(action => {
      push({
        type: 'answer',
        depth: 0,
        block: null,
        response: action,
        ancestors: []
      })
    })
  }

  for (const block of blocks) {
    byId.set(block.id, block)

    const parentId = String(block.parentResponseId || '')
    const siblings = byParent.get(parentId) ?? []

    siblings.push(block)
    byParent.set(parentId, siblings)
  }

  const pushReference = (target, depth, label, extra = {}) => {
    push({
      type: 'reference',
      depth,
      label: target ? label : 'Ziel fehlt',
      block: target,
      ...extra
    })
  }

  const pushSlot = ({parentType, parentId, index, depth, ancestors = []}) => {
    push({
      type: 'slot',
      parentType,
      parentId,
      index,
      depth,
      ancestors
    })
  }

  const walkAnswers = (block, depth, path) => {
    const nextPath = [...path, block.id]
    const responses = block.responses ?? []

    responses.forEach((response, index) => {
      pushSlot({
        parentType: 'dialog',
        parentId: block.id,
        index,
        depth: depth + 1,
        ancestors: nextPath
      })

      push({type: 'answer', depth: depth + 1, block, response, ancestors: nextPath})

      walkBlockGroup(response.id, depth + 2, nextPath)

      if (response.closeNarrator) {
        push({
          type: 'terminal',
          depth: depth + 2,
          label: 'Dialog schließen',
          ancestors: nextPath
        })
      } else if (response.nextBlockId) {
        const target = byId.get(response.nextBlockId) ?? null
        const loop = target ? nextPath.includes(target.id) : false

        pushReference(
          target,
          depth + 2,
          loop ? 'Schleife' : 'Verweis',
          {response, ancestors: nextPath}
        )
      }
    })

    pushSlot({
      parentType: 'dialog',
      parentId: block.id,
      index: responses.length,
      depth: depth + 1,
      ancestors: nextPath
    })

    push({type: 'add-answer', depth: depth + 1, block, ancestors: nextPath})

    if (block.nextMode === 'block') {
      const target = byId.get(block.nextBlockId) ?? null
      const loop = target ? nextPath.includes(target.id) : false

      pushReference(
        target,
        depth + 1,
        loop ? 'Schleife' : 'Weiter-Verweis',
        {ancestors: nextPath}
      )
    }
  }

  const walkBlockGroup = (parentId, depth, path) => {
    const siblings = byParent.get(parentId) ?? []

    siblings.forEach((block, index) => {
      pushSlot({
        parentType: parentId ? 'response' : 'root',
        parentId,
        index,
        depth,
        ancestors: path
      })

      walkBlock(block, depth, path)
    })

    pushSlot({
      parentType: parentId ? 'response' : 'root',
      parentId,
      index: siblings.length,
      depth,
      ancestors: path
    })
  }

  const walkBlock = (block, depth, path) => {
    if (visited.has(block.id)) {
      pushReference(block, depth, 'Verweis', {ancestors: path})

      return
    }

    visited.add(block.id)
    push({
      type: 'block',
      depth,
      block,
      orphan: false,
      ancestors: path,
      hasChildren: (block.responses?.length ?? 0) > 0,
      collapsed: collapsedBlockIds.has(block.id)
    })
    walkAnswers(block, depth, path)
  }

  if (blocks.length === 0) {
    return rows
  }

  walkBlockGroup('', 0, [])

  // Verwaiste Blöcke (Eltern-Antwort gelöscht oder Zyklus) sichtbar machen.
  for (const block of blocks) {
    if (visited.has(block.id)) {
      continue
    }

    visited.add(block.id)
    push({
      type: 'block',
      depth: 0,
      block,
      orphan: true,
      ancestors: [],
      hasChildren: (block.responses?.length ?? 0) > 0,
      collapsed: collapsedBlockIds.has(block.id)
    })
    walkAnswers(block, 0, [])
  }

  // Eingeklappte Überknoten verbergen alle Unterpunkte.
  return rows.filter(
    row => !row.ancestors.some(id => collapsedBlockIds.has(id))
  )
})

function toggleBlockCollapsed(blockId) {
  if (collapsedBlockIds.has(blockId)) {
    collapsedBlockIds.delete(blockId)
  } else {
    collapsedBlockIds.add(blockId)
  }
}

/** Standard beim Öffnen: alle Überknoten zugeklappt. */
function collapseAllBlocks() {
  collapsedBlockIds.clear()

  for (const block of draft.value.blocks ?? []) {
    if ((block.responses?.length ?? 0) > 0) {
      collapsedBlockIds.add(block.id)
    }
  }
}
// Lösch-Bestätigungen: „Nicht mehr fragen“ gilt nur für die jeweilige
// Liste und nur, solange der umgebende Dialog offen bleibt.
const showBlockDelete = ref(false)
const blockToDelete = ref(null)
const skipBlockDeleteConfirm = ref(false)

const showResponseDelete = ref(false)
const responseToDelete = ref(null)
const responseDeleteBlock = ref(null)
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
    skillTreeOrder: skillTreeSettings.skillTreeOrder,
    removedSeedTrees: skillTreeSettings.removedSeedTrees ?? [],
  })

  return Object.entries(catalog).map(([id, tree]) => ({
    id,
    label: String(tree?.title || id)
  }))
})

const skillTreeSubsectionOptions = computed(() => {
  const options = [
    {id: '', label: 'Kein spezifischer Skilltree'},
    ...skillTreeOptions.value
  ]

  // Seeds/Altbestand dürfen den Tree-Namen statt der ID speichern.
  const current = String(editingResponse.value?.subsection || '').trim()

  if (current && !options.some(option => option.id === current)) {
    const match = skillTreeOptions.value.find(
      option => String(option.label || '').trim().toLowerCase()
        === current.toLowerCase()
    )

    if (match) {
      options.push({id: current, label: match.label})
    }
  }

  return options
})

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

  if (target === '/statistics') {
    return STATISTICS_TABS.map(tab => ({
      id: tab.value,
      label: tab.label
    }))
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
      label: questlineTitle(questline)
    }))
)

// Gemeinsamer Kontext für Validierung und Labels (dieselbe Quelle wie Runtime).
const responseContext = computed(() => ({
  appRoutes: APP_ROUTES,
  skillTrees: skillTreeOptions.value,
  workouts: workoutStore.workouts,
  questlines: questlineAdminStore.questlines,
  currentQuestlineId: props.questline?.id ?? '',
  findModule: id => rlgPagesStore.findModule(id)
}))

// Konkrete RLG-Module des gewählten Typs (optional, ID-basiert).
const rlgModuleOptions = computed(() => {
  const response = editingResponse.value
  const type = response?.target
  const pageLabels = ['links', 'Mitte', 'rechts']
  const options = [{
    label: 'Automatisch (erstes Modul dieses Typs)',
    value: ''
  }]

  if (!type) {
    return options
  }

  rlgPagesStore.pageLayouts.forEach((layout, pageIndex) => {
    layout.forEach(entry => {
      if (entry.type !== type) {
        return
      }

      const title = String(entry.data?.[0]?.title || '').trim()
        || resolveRlgModuleType(entry.type).label

      options.push({
        label: `${title} · ${pageLabels[pageIndex] ?? ''}`,
        value: entry.id
      })
    })
  })

  return options
})

// Typ/Ziel gewechselt → eine evtl. gewählte Modul-ID des alten Typs verwerfen.
watch(
  () => [
    editingResponse.value?.trigger,
    editingResponse.value?.target
  ],
  () => {
    const response = editingResponse.value

    if (!response) {
      return
    }

    response.moduleId = sanitizeResponse(
      response,
      responseContext.value
    ).moduleId
  },
  {immediate: true}
)

// Inline-Antworten speichern dynamisch: jede Feldänderung stempelt den
// Trägerblock, damit der Dreier-Merge sie als Blockänderung erkennt.
watch(
  () => editingResponse.value,
  (response, previous) => {
    // Beim bloßen Aufklappen (null → Antwort oder A → B) nichts stempeln;
    // erst echte Feldänderungen zählen als Blockänderung.
    if (!response || !previous || previous.id !== response.id) {
      return
    }

    const block = draft.value.blocks.find(
      item => (item.responses ?? []).some(
        candidate => candidate.id === response.id
      )
    )

    if (block) {
      touchBlock(block)
    }
  },
  {deep: true}
)

watch(hierarchyUnlocked, enabled => {
  if (!enabled) {
    resetDragState()
  }
})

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

    if (value !== 'open-rlg-module') {
      response.moduleId = ''
    }

    response.target = normalizeResponseTarget(value, response.target)

    if (!validateResponse(response, responseContext.value, {strict: true})) {
      response.target = defaultResponseTarget(value)
    }

    if (value !== 'track-sleep') {
      response.openModule = false
    }
  }
})

const canSaveResponse = computed(() => {
  const response = editingResponse.value

  return Boolean(
    response?.title?.trim() &&
    validateResponse(response, responseContext.value, {strict: true})
  )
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

      // Hierarchie immer gesperrt und ohne offenen Inline-Editor starten.
      hierarchyUnlocked.value = false
      editingBlockId.value = null
      skipBlockDeleteConfirm.value = false
      skipResponseDeleteConfirm.value = false
      resetBlockSubdialogs()
      // Pflegeansicht: Überknoten starten zugeklappt.
      collapseAllBlocks()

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

  if (invalidDropTimer !== null) {
    clearTimeout(invalidDropTimer)
  }

  cleanupPointerSession()
  stopPreviewSound()
})

// endregion LIFECYCLE HOOKS


// region FUNCTIONS

const PAGE_START_MODE_OPTIONS = [
  {
    label: 'Mini (Kompaktleiste)',
    value: 'mini',
    description: 'Nach einem Seitenwechsel startet die Questline eingeklappt.'
  },
  {
    label: 'Groß (Dialog)',
    value: 'full',
    description: 'Nach einem Seitenwechsel startet die Questline aufgeklappt.'
  }
]

function createDraft() {
  if (!props.questline) {
    return {
      title: '',
      // Neue Questlines sind Schnellzugriffe; zeitliche Trigger werden
      // bewusst erst nach einer Entscheidung im Editor gesetzt.
      trigger: 'manual',
      intervalMinutes: DEFAULT_QUESTLINE_INTERVAL_MINUTES,
      timeOfDay: DEFAULT_QUESTLINE_TIME_OF_DAY,
      timeWindowBeforeMinutes: DEFAULT_QUESTLINE_WINDOW_BEFORE_MINUTES,
      timeWindowAfterMinutes: DEFAULT_QUESTLINE_WINDOW_AFTER_MINUTES,
      dynamicWakeWindow: false,
      narratorMode: DEFAULT_QUESTLINE_NARRATOR_MODE,
      pageStartMode: 'mini',
      presentation: 'dialog',
      narratorImageUrl: '',
      narratorName: '',
      nextSound: '',
      backgroundMusic: '',
      actions: [],
      blocks: []
    }
  }

  return {
    title: props.questline.title,
    trigger: props.questline.trigger,
    intervalMinutes: props.questline.intervalMinutes
      ?? DEFAULT_QUESTLINE_INTERVAL_MINUTES,
    timeOfDay: props.questline.timeOfDay ?? DEFAULT_QUESTLINE_TIME_OF_DAY,
    timeWindowBeforeMinutes: props.questline.timeWindowBeforeMinutes
      ?? DEFAULT_QUESTLINE_WINDOW_BEFORE_MINUTES,
    timeWindowAfterMinutes: props.questline.timeWindowAfterMinutes
      ?? props.questline.timeWindowMinutes
      ?? DEFAULT_QUESTLINE_WINDOW_AFTER_MINUTES,
    dynamicWakeWindow: props.questline.dynamicWakeWindow === true,
    narratorMode: props.questline.narratorMode
      ?? DEFAULT_QUESTLINE_NARRATOR_MODE,
    pageStartMode: props.questline.pageStartMode === 'full' ? 'full' : 'mini',    presentation: props.questline.presentation === 'bubble'
      ? 'bubble'
      : 'dialog',
    narratorImageUrl: props.questline.narratorImageUrl ?? '',
    narratorName: props.questline.narratorName ?? '',
    nextSound: props.questline.nextSound ?? '',
    backgroundMusic: props.questline.backgroundMusic ?? '',
    actions: (props.questline.actions ?? []).map(action => ({...action})),
    blocks: props.questline.blocks.map(block => ({
      ...block,
      responses: (block.responses ?? []).map(response => ({...response}))
    }))
  }
}

function updateVisible(value) {
  if (!value) {
    stopPreviewSound()
    editingBlockId.value = null
    showBlockDelete.value = false
    blockToDelete.value = null
    skipBlockDeleteConfirm.value = false
    resetDragState()
    resetBlockSubdialogs()
  }

  emit('update:modelValue', value)
}

function resetDragState() {
  cleanupPointerSession()
  dragState.value = null
  hoverSlotKey.value = null
  invalidDrop.value = null

  if (invalidDropTimer !== null) {
    clearTimeout(invalidDropTimer)
    invalidDropTimer = null
  }
}

function resetBlockSubdialogs() {
  coverDialogOpen.value = false
  editingResponseId.value = null
  showResponseDelete.value = false
  responseToDelete.value = null
  responseDeleteBlock.value = null
  skipResponseDeleteConfirm.value = false
}

function closeBlockEditor() {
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
 * Titel für Listen/Baum: bevorzugt `block.title`, sonst die erste
 * Textzeile des Rich-Text-Inhalts.
 */
function blockContentTitle(block) {
  const text = String(block?.text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!text) {
    return ''
  }

  return text.length > 72 ? `${text.slice(0, 72)}…` : text
}

function blockListItemTitle(block) {
  const title = String(blockTitle(block) || '').trim()

  return title || blockContentTitle(block) || 'Leerer Inhalt'
}

function blockNextModeOf(block) {
  const mode = block?.nextMode

  return mode === 'block' || mode === 'end' ? mode : 'auto'
}

function blockNextTarget(block) {
  return draft.value.blocks.find(
    item => item.id === block?.nextBlockId
  ) ?? null
}

function blockNextLabel(block) {
  const mode = blockNextModeOf(block)

  if (mode === 'end') {
    return 'Danach Dialog schließen'
  }

  if (mode === 'block') {
    const target = blockNextTarget(block)

    return target
      ? `Weiter zu „${blockListItemTitle(target)}“`
      : 'Zielblock wählen'
  }

  return ''
}

function blockNextIcon(block) {
  const mode = blockNextModeOf(block)

  if (mode === 'end') {
    return 'mdi-close'
  }

  return mode === 'block' ? 'mdi-arrow-right' : 'mdi-arrow-down'
}

function setBlockNextMode(block, mode) {
  if (!block || !hierarchyUnlocked.value) {
    return
  }

  block.nextMode = mode

  if (mode === 'block' && !block.nextBlockId) {
    block.nextBlockId = responseBlockOptions.value[0]?.value ?? ''
  }

  touchBlock(block)
}

function setBlockNextTarget(block, nextBlockId) {
  if (!block || !hierarchyUnlocked.value) {
    return
  }

  block.nextBlockId = nextBlockId
  block.nextMode = 'block'
  touchBlock(block)
}

function openBlockCover(block) {
  if (!block || !hierarchyUnlocked.value) {
    return
  }

  editingBlockId.value = block.id
  resetBlockSubdialogs()
  coverDialogOpen.value = true
}

async function openBlockEditor(block) {
  if (!block) {
    return
  }

  if (editingBlockId.value === block.id) {
    closeBlockEditor()

    return
  }

  editingBlockId.value = block.id
  resetBlockSubdialogs()

  await nextTick()

  const editor = Array.isArray(blockEditorRef.value)
    ? blockEditorRef.value[0]
    : blockEditorRef.value

  editor?.focus?.()
}

async function addBlock() {
  const block = createTextBlock()

  draft.value.blocks.push(block)

  await openBlockEditor(block)
}

/**
 * Aktion ohne Dialog (Weg A): Antwort-Button auf Questline-Ebene. Öffnet
 * direkt den Inline-Editor, damit die Aktion sofort pflegbar ist.
 */
function addAction() {
  const action = createResponse()

  draft.value.actions = [...(draft.value.actions ?? []), action]

  editingBlockId.value = null
  editingResponseId.value = action.id
}

function deleteBlock(block) {
  if (!block) {
    return
  }

  const blockIds = ownedDescendantBlockIds(block)

  blockIds.add(block.id)
  removeBlocksFromDraft(blockIds)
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

function responseTargetLabel(response) {
  return resolveResponseTargetLabel(response, responseContext.value)
}

function responseTriggerLabel(response) {
  const trigger = resolveQuestlineResponseTrigger(response?.trigger)
  const target = responseTargetLabel(response)

  return target
    ? `${trigger.label} · ${target}`
    : trigger.label
}

function responseChildBlock(response) {
  const responseId = String(response?.id || '').trim()

  if (!responseId) {
    return null
  }

  return draft.value.blocks.find(
    block => String(block.parentResponseId || '') === responseId
  ) ?? null
}

function responseTargetSummary(response) {
  if (!response) {
    return ''
  }

  if (response.trigger === 'close') {
    return 'Questline beenden'
  }

  if (response.trigger === 'stay') {
    return 'Hier bleiben'
  }

  if (response.trigger === 'next') {
    return 'Weiter'
  }

  if (response.closeNarrator) {
    return 'Dialog schließen'
  }

  const child = responseChildBlock(response)

  if (child) {
    return `Unterdialog: ${blockListItemTitle(child)}`
  }

  if (response.nextBlockId) {
    const target = draft.value.blocks.find(
      block => block.id === response.nextBlockId
    )

    return target
      ? `Verweis: ${blockListItemTitle(target)}`
      : 'Verweis: Ziel fehlt'
  }

  return 'Hier bleiben'
}

function findBlockById(id) {
  return draft.value.blocks.find(block => block.id === id) ?? null
}

function findResponseSource(responseId) {
  for (const block of draft.value.blocks) {
    const response = (block.responses ?? []).find(
      item => item.id === responseId
    )

    if (response) {
      return {block, response}
    }
  }

  return null
}

function startPointerDrag(event, node, type, block = null) {
  if (!hierarchyUnlocked.value || !node) {
    return
  }

  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  if (pointerSession) {
    cleanupPointerSession()
    endDrag()
  }

  const handle = event.currentTarget

  pointerSession = {
    pointerId: event.pointerId,
    pointerType: event.pointerType,
    startX: event.clientX,
    startY: event.clientY,
    lastX: event.clientX,
    lastY: event.clientY,
    type,
    id: node.id,
    blockId: block?.id ?? '',
    handle,
    started: false
  }

  try {
    handle?.setPointerCapture?.(event.pointerId)
  } catch {
    // Ältere Browser ohne Pointer-Capture nutzen die Window-Listener.
  }

  window.addEventListener('pointermove', onPointerMove, {passive: false})
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerCancel)
}

function startActiveDrag(session, event) {
  dragState.value = {
    type: session.type,
    id: session.id,
    blockId: session.blockId
  }
  hoverSlotKey.value = null
  invalidDrop.value = null

  const title = session.type === 'block'
    ? blockListItemTitle(findBlockById(session.id))
    : responseTitle(findResponseSource(session.id)?.response)
      || 'Unbenannte Antwort'

  dragPointer.value = {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    title,
    type: session.type
  }

  nextTick(() => {
    if (pointerSession === session) {
      hoverSlotKey.value = findNearestSlotKey(
        session.lastX,
        pointerTargetY(session, session.lastY)
      )
    }
  })
}

function pointerTargetY(session, y) {
  return session?.pointerType === 'touch' ? y - 24 : y
}

function onPointerMove(event) {
  const session = pointerSession

  if (!session || event.pointerId !== session.pointerId) {
    return
  }

  if (!session.started) {
    const distance = Math.hypot(
      event.clientX - session.startX,
      event.clientY - session.startY
    )
    const threshold = session.pointerType === 'touch' ? 10 : 6

    if (distance < threshold) {
      return
    }

    session.started = true
    startActiveDrag(session, event)
  }

  event.preventDefault()

  session.lastX = event.clientX
  session.lastY = event.clientY

  dragPointer.value = {
    ...dragPointer.value,
    visible: true,
    x: event.clientX,
    y: event.clientY
  }

  hoverSlotKey.value = findNearestSlotKey(
    event.clientX,
    pointerTargetY(session, event.clientY)
  )
  updateAutoScroll(event.clientY)
}

function onPointerUp(event) {
  const session = pointerSession

  if (!session || event.pointerId !== session.pointerId) {
    return
  }

  if (!session.started) {
    cleanupPointerSession()

    return
  }

  try {
    const slot = findSlotByKey(hoverSlotKey.value)

    if (slot) {
      const reason = slotInvalidReason(slot)

      if (reason) {
        rejectDrop(reason)
      } else {
        applyDrop(slot)
      }
    } else if (
      isPointerInsideTree(
        event.clientX,
        pointerTargetY(session, event.clientY)
      )
    ) {
      rejectDrop('Hier kann dieser Knoten nicht abgelegt werden.')
    }
  } finally {
    finishPointerDrag()
  }
}

function onPointerCancel(event) {
  const session = pointerSession

  if (!session || event.pointerId !== session.pointerId) {
    return
  }

  cleanupPointerSession()
  endDrag()
}

function finishPointerDrag() {
  suppressClickUntil = Date.now() + 250
  cleanupPointerSession()
  endDrag()
}

function cleanupPointerSession() {
  const session = pointerSession

  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerCancel)

  if (session?.handle?.releasePointerCapture) {
    try {
      session.handle.releasePointerCapture(session.pointerId)
    } catch {
      // Pointer wurde bereits freigegeben.
    }
  }

  pointerSession = null
  dragPointer.value = {
    visible: false,
    x: 0,
    y: 0,
    title: '',
    type: ''
  }
  stopAutoScroll()
}

function findSlotByKey(key) {
  if (!key) {
    return null
  }

  return hierarchyRows.value.find(
    row => row.type === 'slot' && row.key === key
  ) ?? null
}

function findNearestSlotKey(x, y) {
  const tree = treeRef.value

  if (!tree) {
    return null
  }

  const treeRect = tree.getBoundingClientRect()
  const outsideMargin = 24

  if (
    x < treeRect.left - outsideMargin ||
    x > treeRect.right + outsideMargin ||
    y < treeRect.top - outsideMargin ||
    y > treeRect.bottom + outsideMargin
  ) {
    return null
  }

  let best = null

  for (const element of tree.querySelectorAll('[data-slot-key]')) {
    const rect = element.getBoundingClientRect()
    const distance = y < rect.top
      ? rect.top - y
      : (y > rect.bottom ? y - rect.bottom : 0)

    if (distance > 44) {
      continue
    }

    if (!best || distance < best.distance) {
      best = {
        key: element.dataset.slotKey,
        distance
      }
    }
  }

  return best?.key ?? null
}

function isPointerInsideTree(x, y) {
  const tree = treeRef.value

  if (!tree) {
    return false
  }

  const rect = tree.getBoundingClientRect()

  return x >= rect.left && x <= rect.right &&
    y >= rect.top && y <= rect.bottom
}

function updateAutoScroll(y) {
  const body = editorBodyRef.value

  if (!body) {
    return
  }

  const rect = body.getBoundingClientRect()
  const edge = 64
  let speed = 0

  if (y < rect.top + edge) {
    speed = -Math.ceil((rect.top + edge - y) / 3)
  } else if (y > rect.bottom - edge) {
    speed = Math.ceil((y - (rect.bottom - edge)) / 3)
  }

  autoScrollSpeed = Math.max(-18, Math.min(18, speed))

  if (autoScrollSpeed && autoScrollFrame === null) {
    autoScrollFrame = requestAnimationFrame(autoScrollLoop)
  }
}

function autoScrollLoop() {
  const body = editorBodyRef.value

  if (!autoScrollSpeed || !body) {
    autoScrollFrame = null

    return
  }

  body.scrollTop += autoScrollSpeed

  if (pointerSession?.started) {
    hoverSlotKey.value = findNearestSlotKey(
      pointerSession.lastX,
      pointerTargetY(pointerSession, pointerSession.lastY)
    )
  }

  autoScrollFrame = requestAnimationFrame(autoScrollLoop)
}

function stopAutoScroll() {
  autoScrollSpeed = 0

  if (autoScrollFrame !== null) {
    cancelAnimationFrame(autoScrollFrame)
    autoScrollFrame = null
  }
}

function applyDrop(slot) {
  if (dragState.value?.type === 'block') {
    const block = findBlockById(dragState.value.id)

    if (block) {
      moveBlockToSlot(block, slot)
    }
  } else {
    const source = findResponseSource(dragState.value?.id)

    if (source) {
      moveResponseToSlot(source.response, source.block, slot)
    }
  }
}

function endDrag() {
  dragState.value = null
  hoverSlotKey.value = null
}

function slotExpectedType(slot) {
  return slot?.parentType === 'dialog' ? 'response' : 'block'
}

function blockContainsResponse(block, responseId) {
  let cursor = findResponseSource(responseId)?.block ?? null
  const seen = new Set()

  while (cursor) {
    if (cursor.id === block.id) {
      return true
    }

    if (seen.has(cursor.id)) {
      return false
    }

    seen.add(cursor.id)

    const parentResponseId = String(cursor.parentResponseId || '')

    if (!parentResponseId) {
      return false
    }

    cursor = findResponseSource(parentResponseId)?.block ?? null
  }

  return false
}

function slotInvalidReason(slot) {
  if (!dragState.value || !slot) {
    return ''
  }

  if (slotExpectedType(slot) !== dragState.value.type) {
    return dragState.value.type === 'block'
      ? 'Ein Dialog gehört auf die Dialog-Ebene, nicht zwischen Antworten.'
      : 'Eine Antwort gehört unter einen Dialog, nicht zwischen Dialoge.'
  }

  if (dragState.value.type === 'block') {
    const block = findBlockById(dragState.value.id)

    if (!block) {
      return 'Dialog nicht gefunden.'
    }

    if (slot.parentType === 'response') {
      const parent = findResponseSource(slot.parentId)

      if (!parent) {
        return 'Ziel-Antwort nicht gefunden.'
      }

      if (blockContainsResponse(block, slot.parentId)) {
        return 'Ein Dialog kann nicht in seinen eigenen Unterbaum.'
      }
    }

    return ''
  }

  const source = findResponseSource(dragState.value.id)

  if (!source) {
    return 'Antwort nicht gefunden.'
  }

  const targetBlock = findBlockById(slot.parentId)

  if (!targetBlock) {
    return 'Ziel-Dialog nicht gefunden.'
  }

  if (ownedChildBlockIds(source.response).has(targetBlock.id)) {
    return 'Eine Antwort kann nicht unter ihren eigenen Unterdialog.'
  }

  return ''
}

function slotIsValid(slot) {
  return Boolean(dragState.value && !slotInvalidReason(slot))
}

function rejectDrop(message) {
  const id = dragState.value?.id || ''

  invalidDrop.value = {id, message}

  if (invalidDropTimer !== null) {
    clearTimeout(invalidDropTimer)
  }

  invalidDropTimer = setTimeout(() => {
    invalidDrop.value = null
    invalidDropTimer = null
  }, 3000)
}

function moveBlockToSlot(block, slot) {
  const targetParentId = slot.parentId || ''
  const sourceParentId = String(block.parentResponseId || '')
  const targetGroup = draft.value.blocks.filter(
    item => String(item.parentResponseId || '') === targetParentId
  )
  const sourceIndex = targetGroup.findIndex(item => item.id === block.id)
  let index = slot.index

  if (sourceIndex !== -1 && index > sourceIndex) {
    index--
  }

  const remaining = targetGroup.filter(item => item.id !== block.id)

  index = Math.max(0, Math.min(index, remaining.length))

  draft.value.blocks = draft.value.blocks.filter(
    item => item.id !== block.id
  )
  block.parentResponseId = targetParentId

  const groupAfter = draft.value.blocks.filter(
    item => String(item.parentResponseId || '') === targetParentId
  )
  let insertAt = draft.value.blocks.length

  if (groupAfter.length) {
    insertAt = index < groupAfter.length
      ? draft.value.blocks.indexOf(groupAfter[index])
      : draft.value.blocks.indexOf(groupAfter[groupAfter.length - 1]) + 1
  }

  draft.value.blocks.splice(insertAt, 0, block)
  touchBlock(block)

  if (sourceParentId !== targetParentId) {
    const oldParent = findResponseSource(sourceParentId)

    if (oldParent) {
      touchBlock(oldParent.block)
    }

    if (targetParentId) {
      const newParent = findResponseSource(targetParentId)

      if (newParent) {
        touchBlock(newParent.block)
      }
    }
  }
}

function moveResponseToSlot(response, sourceBlock, slot) {
  const targetBlock = findBlockById(slot.parentId)

  if (!targetBlock || !sourceBlock) {
    return
  }

  const sourceIndex = sourceBlock.responses.findIndex(
    item => item.id === response.id
  )
  let index = slot.index

  if (sourceBlock.id === targetBlock.id && index > sourceIndex) {
    index--
  }

  sourceBlock.responses = sourceBlock.responses.filter(
    item => item.id !== response.id
  )

  index = Math.max(0, Math.min(index, targetBlock.responses.length))
  targetBlock.responses.splice(index, 0, response)

  touchBlock(sourceBlock)

  if (targetBlock.id !== sourceBlock.id) {
    touchBlock(targetBlock)
  }
}

function addResponseTo(block) {
  if (!hierarchyUnlocked.value || !block) {
    return
  }

  const response = createResponse()

  block.responses.push(response)
  touchBlock(block)

  editingBlockId.value = null
  editingResponseId.value = response.id
}

function toggleResponseEditor(response) {
  if (!response || Date.now() < suppressClickUntil) {
    return
  }

  editingBlockId.value = null
  editingResponseId.value = editingResponseId.value === response.id
    ? null
    : response.id
}

function addChildBlock(response) {
  if (!hierarchyUnlocked.value || !response) {
    return
  }

  response.nextBlockId = ''
  response.closeNarrator = false

  const owner = draft.value.blocks.find(
    block => (block.responses ?? []).some(item => item.id === response.id)
  )

  if (owner) {
    touchBlock(owner)
  }

  const block = createTextBlock('', '', response.id)

  draft.value.blocks.push(block)
  touchBlock(block)
  openBlockEditor(block)
}

function removeBlocksFromDraft(blockIds) {
  if (!blockIds.size) {
    return
  }

  draft.value.blocks = draft.value.blocks.filter(
    block => !blockIds.has(block.id)
  )

  for (const block of draft.value.blocks) {
    if (block.nextMode === 'block' && blockIds.has(block.nextBlockId)) {
      block.nextBlockId = ''
      block.nextMode = 'auto'
    }

    for (const response of block.responses ?? []) {
      if (blockIds.has(response.nextBlockId)) {
        response.nextBlockId = ''
      }
    }
  }

  if (
    editingBlockId.value && blockIds.has(editingBlockId.value)
  ) {
    editingBlockId.value = null
    resetBlockSubdialogs()
  } else if (
    editingResponseId.value &&
    !draft.value.blocks.some(block => (block.responses ?? []).some(
      response => response.id === editingResponseId.value
    ))
  ) {
    editingResponseId.value = null
  }
}

function ownedChildBlockIds(response) {
  const ids = new Set()

  if (!response) {
    return ids
  }

  const collectResponse = responseId => {
    for (const child of draft.value.blocks) {
      if (String(child.parentResponseId || '') !== responseId) {
        continue
      }

      if (ids.has(child.id)) {
        continue
      }

      ids.add(child.id)

      for (const childResponse of child.responses ?? []) {
        collectResponse(childResponse.id)
      }
    }
  }

  collectResponse(response.id)

  return ids
}

function ownedDescendantBlockIds(block) {
  const ids = new Set()

  for (const response of block?.responses ?? []) {
    for (const childId of ownedChildBlockIds(response)) {
      ids.add(childId)
    }
  }

  return ids
}

function deleteResponse(response, block) {
  if (!response) {
    return
  }

  // Aktion ohne Dialog: liegt nicht in einem Block, sondern direkt an der
  // Questline (`draft.actions`).
  if (!block) {
    draft.value.actions = (draft.value.actions ?? []).filter(
      item => item.id !== response.id
    )

    if (editingResponseId.value === response.id) {
      editingResponseId.value = null
    }

    return
  }

  const childIds = ownedChildBlockIds(response)

  block.responses = block.responses.filter(
    item => item.id !== response.id
  )

  removeBlocksFromDraft(childIds)
  touchBlock(block)

  if (editingResponseId.value === response.id) {
    editingResponseId.value = null
  }
}

function requestDeleteResponse(response, block) {
  if (!response) {
    return
  }

  if (skipResponseDeleteConfirm.value) {
    deleteResponse(response, block)

    return
  }

  responseToDelete.value = response
  responseDeleteBlock.value = block
  showResponseDelete.value = true
}

function confirmDeleteResponse(dontAsk = false) {
  skipResponseDeleteConfirm.value = Boolean(dontAsk)

  const response = responseToDelete.value
  const block = responseDeleteBlock.value

  responseToDelete.value = null
  responseDeleteBlock.value = null
  showResponseDelete.value = false

  if (response) {
    deleteResponse(response, block)
  }
}

/**
 * Jede Textänderung stempelt den Block neu – so entscheidet der
 * Dreier-Merge Feldkonflikte pro Block richtig. Aktionen haben keinen
 * Block (null); dort setzt `updateQuestline` den Stempel beim Speichern.
 */
function touchBlock(block) {
  if (!block) {
    return
  }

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
    intervalMinutes: draft.value.intervalMinutes,
    timeOfDay: draft.value.timeOfDay,
    timeWindowBeforeMinutes: draft.value.timeWindowBeforeMinutes,
    timeWindowAfterMinutes: draft.value.timeWindowAfterMinutes,
    dynamicWakeWindow: draft.value.dynamicWakeWindow === true,
    narratorMode: draft.value.narratorMode,
    pageStartMode: draft.value.pageStartMode === 'full' ? 'full' : 'mini',
    presentation: draft.value.presentation === 'bubble' ? 'bubble' : 'dialog',
    narratorImageUrl: normalizeNarratorImageUrl(draft.value.narratorImageUrl),
    narratorName: draft.value.narratorName.trim(),
    nextSound: normalizeQuestlineSoundUrl(draft.value.nextSound),
    backgroundMusic: normalizeQuestlineSoundUrl(draft.value.backgroundMusic),
    actions: (draft.value.actions ?? []).map(action => ({...action})),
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

.questline-editor__actions-header {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 10px 8px 4px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.75;
}

/* Outline-Button „+ Text“: dense lässt nur ~4 px Innenabstand – zu eng für Label. */
.questline-editor__add-block {
  min-height: 30px;
  padding: 0.3em 0.9em;
}

.questline-editor__add-block :deep(.on-left) {
  margin-right: 8px;
}

.questline-editor__block-inline {
  margin: 8px;
  padding: 16px;

  border: 1px solid rgba(128, 128, 128, 0.22);
  border-radius: 8px;
}

.questline-editor__title-input :deep(.q-field__control) {
  height: 24px;
  min-height: 24px;
  padding: 0 4px;

  border-radius: 4px;
  background: rgba(128, 128, 128, 0.1);
}

.questline-editor__title-input :deep(.q-field__marginal) {
  height: 24px;
}

.questline-editor__title-input :deep(.q-field__native) {
  padding: 0;

  font-size: 0.875rem;
}

.questline-editor__tree {
  display: flex;
  flex-direction: column;
  gap: 2px;

  padding: 8px;

  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;
}

.questline-editor__node {
  position: relative;
}

.questline-editor__node-row {
  display: flex;
  align-items: center;
  gap: 4px;

  min-height: 40px;
  padding: 2px 4px;

  border-radius: 6px;
}

.questline-editor__node--block > .questline-editor__node-row {
  border-left: 2px solid color-mix(
    in srgb,
    var(--q-primary) 35%,
    transparent
  );
}

.questline-editor__node--block > .questline-editor__node-row:hover {
  background: rgba(128, 128, 128, 0.06);
}

.questline-editor__node-row > .questline-editor__title-input {
  flex: 1 1 auto;
  min-width: 0;
}

.questline-editor__node-title {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;

  font-size: 0.875rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.questline-editor__node--answer > .questline-editor__node-row {
  background: rgba(128, 128, 128, 0.06);
}

.questline-editor__answer-row {
  cursor: pointer;
}

.questline-editor__answer-row:hover {
  background: rgba(128, 128, 128, 0.12);
}

.questline-editor__drag-handle {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;

  padding: 0 2px;

  cursor: grab;
  opacity: 0.55;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
}

/* Ein-/Ausklappen der Unterpunkte (eigener Chevron links vom Titel). */
.questline-editor__collapse-btn {
  flex: 0 0 auto;
}

.questline-editor__collapse-btn--empty {
  display: inline-block;
  width: 32px;
}

.questline-editor__drag-handle:hover {
  opacity: 0.9;
}

.questline-editor__drag-handle:active {
  cursor: grabbing;
}

.questline-editor__tree--dragging {
  cursor: grabbing;
  user-select: none;
}

.questline-editor__drag-ghost {
  position: fixed;
  z-index: 10000;
  display: inline-flex;
  align-items: center;
  gap: 6px;

  max-width: 280px;
  padding: 6px 10px;

  border: 1px solid var(--q-primary);
  border-radius: 8px;
  background: var(--q-primary);
  color: #fff;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.28);

  font-size: 0.8125rem;
  pointer-events: none;
  transform: translate(-50%, -100%);
}

.questline-editor__drag-ghost-label {
  min-width: 0;
  overflow: hidden;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.questline-editor__drop-slot {
  height: 16px;
  padding-right: 6px;
}

.questline-editor__drop-line {
  height: 2px;
  margin-top: 6px;

  border-radius: 2px;
  background: rgba(128, 128, 128, 0.55);
  opacity: 0.35;

  transition: opacity 0.12s ease, height 0.12s ease;
}

.questline-editor__drop-slot--valid .questline-editor__drop-line {
  background: var(--q-primary);
  opacity: 0.45;
}

.questline-editor__drop-slot--hover .questline-editor__drop-line {
  height: 3px;
  opacity: 1;
}

.questline-editor__drop-slot--hover.questline-editor__drop-slot--invalid
  .questline-editor__drop-line {
  background: var(--q-negative);
}

.questline-editor__invalid-mark {
  flex: 0 0 auto;

  animation: questline-invalid-pulse 0.55s ease-in-out 3;
}

.questline-editor__node-row.questline-editor__node-row--invalid {
  background: rgba(244, 67, 54, 0.14);
}

.questline-editor__node-row--dragging {
  opacity: 0.55;
}

@keyframes questline-invalid-pulse {
  50% {
    transform: scale(1.18);
  }
}

@media (prefers-reduced-motion: reduce) {
  .questline-editor__invalid-mark {
    animation: none;
  }
}

.questline-editor__node-icon {
  opacity: 0.6;
}

.questline-editor__node-badge {
  flex: 0 0 auto;

  font-size: 10px;
  letter-spacing: 0.02em;
}

.questline-editor__node-meta {
  flex: 0 0 auto;
  max-width: 30%;
  overflow: hidden;

  font-size: 12px;
  color: var(--q-grey-6, rgba(128, 128, 128, 0.9));
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 599px) {
  .questline-editor__node-meta {
    display: none;
  }

  .questline-editor__next-chip-label {
    max-width: 110px;
  }
}

@media (pointer: coarse) {
  .questline-editor__drag-handle {
    justify-content: center;

    min-width: 34px;
    min-height: 34px;
    padding: 6px 4px;
  }

  .questline-editor__drop-slot {
    height: 24px;
  }

  .questline-editor__drop-line {
    margin-top: 10px;
  }
}

.questline-editor__node--add {
  padding-top: 2px;
  padding-bottom: 2px;
}

.questline-editor__node--reference > .questline-editor__flow-line {
  min-height: 26px;

  color: var(--q-grey-6, rgba(128, 128, 128, 0.9));
}

.questline-editor__node--orphan > .questline-editor__node-row {
  border-left-color: var(--q-warning);
}

.questline-editor__flow-line {
  display: flex;
  align-items: center;
  gap: 6px;

  min-height: 26px;
  padding: 2px 8px 2px 0;

  font-size: 12px;
}

.questline-block-editor__child {
  display: flex;
  flex-direction: column;
  gap: 4px;

  padding: 8px;

  border: 1px dashed rgba(128, 128, 128, 0.35);
  border-radius: 8px;
}

.questline-editor__next-chip {
  flex: 0 0 auto;

  margin-right: 2px;

  border: 1px solid rgba(128, 128, 128, 0.35);
  border-radius: 999px;

  font-size: 0.75rem;
  font-weight: 500;
}

.questline-editor__next-chip--auto {
  padding-right: 4px;
  padding-left: 4px;
}

.questline-editor__next-chip--static {
  cursor: default;
  opacity: 0.75;
}

.questline-editor__next-chip-label {
  max-width: 170px;
  overflow: hidden;

  margin-left: 4px;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.questline-editor__next-menu {
  min-width: 260px;
}

.questline-editor__next-menu-label {
  padding: 8px 16px 4px;

  font-size: 0.68rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

.questline-response-inline {
  display: flex;
  flex-direction: column;
  gap: 6px;

  margin: 4px 8px 8px;
  padding: 12px;

  border: 1px solid rgba(128, 128, 128, 0.22);
  border-radius: 8px;
  background: rgba(128, 128, 128, 0.04);
}

.questline-editor__answer-row--open {
  background: rgba(128, 128, 128, 0.14);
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
