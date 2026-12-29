<template>
  <q-btn
    flat
    round
    dense
    icon="settings"
    :size="$q.screen.lt.xs ? 'sm' : 'md'"
    :aria-label="$t('header.settings')"
  >
    <q-menu v-model="settingsMenuOpen">
      <q-list style="min-width: 340px">
        <!-- ---------------------------------- -->
        <!-- TOOLBAR: PROFIL + FREUNDE + KONTO   -->
        <!-- Bewusst keine Expansion-Section:   -->
        <!-- zwei dünne Zeilen, je ein Klick.    -->
        <!-- ---------------------------------- -->
        <div class="layout-settings__topbar">
          <q-btn
            flat
            no-caps
            dense
            align="left"
            class="layout-settings__profile-button toolbar-btn"
            @click="openCharacterProfile"
          >
            <span class="layout-settings__profile-content">
              <span
                class="layout-settings__profile-avatar"
                aria-hidden="true"
              >
                <img
                  v-if="profileAvatar"
                  :src="profileAvatar"
                  alt=""
                  class="layout-settings__profile-avatar-img"
                  :style="profileAvatarStyle"
                >
                <span
                  v-else-if="profileInitial"
                  class="layout-settings__profile-initial"
                >{{ profileInitial }}</span>
                <q-icon
                  v-else
                  name="mdi-account-circle-outline"
                />
              </span>
              <span class="layout-settings__profile-label">{{ profileLabel }}</span>
            </span>
          </q-btn>

          <q-btn
            flat
            no-caps
            dense
            align="left"
            icon="mdi-account-group-outline"
            :label="$t('settings.menu.friends')"
            class="layout-settings__profile-button toolbar-btn"
            @click="openFriends"
          >
            <UnreadCountBadge
              v-if="showFriendsUnread"
              :count="totalUnread"
            />
          </q-btn>

          <q-btn
            flat
            no-caps
            dense
            align="left"
            :icon="syncUserEmail
              ? 'mdi-account-check-outline'
              : 'mdi-login'"
            :label="syncUserEmail ? $t('settings.menu.account') : $t('settings.menu.signIn')"
            class="layout-settings__profile-button toolbar-btn"
            @click="showAccountDialog = true"
          >
            <q-tooltip v-if="syncUserEmail">
              {{ $t('settings.account.signedInAs', {email: syncUserEmail}) }}
            </q-tooltip>
          </q-btn>
        </div>

        <!-- ---------------------------------- -->
        <!-- ZWEITE ZEILE: HEADER + WEBSITE-VOLLBILD -->
        <!-- Zwei gleich breite Flächen, die sich in der Mitte treffen. -->
        <!-- ---------------------------------- -->
        <q-separator/>

        <div class="layout-settings__quickbar">
          <q-btn
            flat
            dense
            :icon="headerVisible ? 'mdi-chevron-up' : 'mdi-chevron-down'"
            class="layout-settings__quickbar-btn"
            :aria-label="headerVisible ? $t('header.hide') : $t('header.show')"
            @click="toggleHeaderVisibility"
          >
            <q-tooltip>
              {{ headerVisible ? $t('header.hide') : $t('header.show') }}
            </q-tooltip>
          </q-btn>

          <!-- Website-Vollbild (nicht Player-Vollbild) -->
          <q-btn
            v-if="AppFullscreen.isCapable"
            flat
            dense
            :icon="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
            class="layout-settings__quickbar-btn"
            :aria-label="isFullscreen ? $t('header.fullscreenExit') : $t('settings.menu.websiteFullscreen')"
            @click="toggleWebsiteFullscreen"
          >
            <span
              v-if="showF11Hint && !isFullscreen"
              class="layout-settings__f11"
            >F11</span>

            <q-tooltip>{{ isFullscreen ? $t('header.fullscreenExit') : $t('settings.menu.websiteFullscreen') }}</q-tooltip>
          </q-btn>
        </div>

        <q-separator/>

        <!-- SETTING: BEWERTUNG AUTOMATISCH IN DATEI SCHREIBEN (Default aus) -->
        <q-item
          dense
          class="layout-settings__option"
        >
          <q-item-section avatar>
            <q-icon name="mdi-star-outline" />
          </q-item-section>

          <q-item-section>
            <q-item-label>{{ $t('settings.menu.autoWriteRating') }}</q-item-label>
            <q-item-label caption>{{ $t('settings.menu.autoWriteRatingCaption') }}</q-item-label>
          </q-item-section>

          <q-item-section side>
            <q-toggle
              v-model="storeConfig.settings.autoWriteRatingToFile"
              dense
              size="sm"
              class="q-mb-none"
              icon="mdi-star"
              :aria-label="$t('settings.menu.autoWriteRating')"
              @update:model-value="storeConfig.saveStore()"
            />
          </q-item-section>
        </q-item>

        <q-separator/>

        <!-- ---------------------------------- -->
        <!-- SECTION: DESIGN -->
        <!-- ---------------------------------- -->
        <q-expansion-item
          group="header-settings"
        >
          <template #header>
            <q-item-section avatar>
              <q-icon name="mdi-tune"/>
            </q-item-section>

            <q-item-section>
              <q-item-label>{{ $t('settings.menu.design') }}</q-item-label>
              <q-item-label caption>{{ $t('settings.menu.designCaption') }}</q-item-label>
            </q-item-section>

            <q-item-section side>
              <LanguageMenuButton
                class="q-mr-xs"
                @click.stop
              />
            </q-item-section>
          </template>

          <q-separator inset/>

          <q-list dense>
            <!-- Header + Adm*n-Button -->
            <q-item-label
              header
              class="layout-settings__header row"
            >
              {{ $t('settings.menu.layout') }}

              <q-space />

              <q-btn
                class="admin-button"
                dense
                flat
                size="xs"
                :ripple="false"
                @click="handleAdminButton"
              />
            </q-item-label>

            <!-- SETTING: HEADER-VERHALTEN (normal / scroll / auto) -->
            <q-item
              dense
              class="layout-settings__option"
            >
              <q-select
                v-model="storeConfig.settings.headerMode"
                :options="headerModeOptions"
                option-label="label"
                option-value="id"
                emit-value
                map-options
                outlined
                dense
                class="col-12"
                :label="$t('settings.menu.headerMode')"
              >
                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section>
                      <q-item-label>{{ $t(scope.opt.labelKey) }}</q-item-label>
                      <q-item-label caption>
                        {{ $t(scope.opt.captionKey) }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </q-item>

            <!-- SETTING: MENÜ-DESIGN (default / dark) -->
            <q-item
              dense
              class="layout-settings__option"
            >
              <q-select
                v-model="storeConfig.settings.menuDesign"
                :options="menuDesignOptions"
                option-label="label"
                option-value="id"
                emit-value
                map-options
                outlined
                dense
                class="col-12"
                :label="$t('settings.menu.menuDesign')"
                @update:model-value="storeConfig.saveStore()"
              >
                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section>
                      <q-item-label>{{ $t(scope.opt.labelKey) }}</q-item-label>
                      <q-item-label caption>
                        {{ $t(scope.opt.captionKey) }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </q-item>

            <!-- SETTING: ZAHLEN-PICKER (CounterPopup) -->
            <q-item
              dense
              class="layout-settings__option"
            >
              <q-select
                v-model="storeConfig.settings.counterPopupVersion"
                :options="counterPopupOptions"
                option-label="label"
                option-value="id"
                emit-value
                map-options
                outlined
                dense
                class="col-12"
                :label="$t('settings.menu.counterPopup')"
              >
                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section>
                      <q-item-label>{{ $t(scope.opt.labelKey) }}</q-item-label>
                      <q-item-label caption>
                        {{ $t(scope.opt.captionKey) }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
            </q-item>

            <!-- SETTING: DARK MODE (nur mobil – am Desktop sitzt der Toggle im Header) -->
            <q-item
              v-if="$q.screen.lt.sm"
              dense
              class="layout-settings__option"
            >
              <q-item-section>
                {{ $t('settings.menu.darkMode') }}
              </q-item-section>

              <q-item-section side>
                <ToggleDarkMode/>
              </q-item-section>
            </q-item>

            <!-- SETTING: DARK MODE (kompakt in einer Zeile) -->
            <q-item-label
              header
              class="layout-settings__header"
            >
              {{ $t('settings.menu.appearance') }}
            </q-item-label>

            <div class="layout-settings__appearance row items-center no-wrap">
              <q-radio
                v-model="storeConfig.settings.darkmodeActive"
                :val="true"
                :label="$t('settings.menu.dark')"
                dense
                class="col layout-settings__appearance-radio"
              />

              <q-radio
                v-model="storeConfig.settings.darkmodeActive"
                :val="false"
                :label="$t('settings.menu.light')"
                dense
                class="col layout-settings__appearance-radio"
              />

              <q-radio
                v-model="storeConfig.settings.darkmodeActive"
                :val="null"
                :label="$t('settings.menu.system')"
                dense
                class="col layout-settings__appearance-radio"
              />
            </div>

            <!-- SETTING: BACKGROUND STARS -->
            <q-item-label
              header
              class="layout-settings__header"
            >
              {{ $t('settings.menu.backgroundStars') }}
            </q-item-label>

            <q-item
              clickable
              dense
              class="layout-settings__option"
              @click="storeConfig.settings.backgroundStars = 'off'"
            >
              <q-item-section>
                {{ $t('settings.menu.starsOff') }}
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
                {{ $t('settings.menu.starsBackground') }}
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
                {{ $t('settings.menu.starsOverlay') }}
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

            <!-- SETTING: COLOURING -->
            <q-item-label
              header
              class="layout-settings__header"
            >
              {{ $t('settings.menu.coloring') }}
            </q-item-label>

            <q-item
              dense
              class="layout-settings__option"
            >
              <ColorInputField
                class="col-12 q-mr-sm"
                style="max-width: 350px"
                :label="activePrimaryLabel"
                :default-color="activePrimaryDefault"
                dense
                :modelValue="activeColorPrimary"
                @update:model-value="updateActivePrimary"
                @resetColor="resetActivePrimary"
              />
            </q-item>

            <!-- SETTING: HEADER-VERLAUF (Presets mit Swatch) -->
            <q-item
              dense
              class="layout-settings__option"
            >
              <q-select
                v-model="storeConfig.settings.headerGradient"
                :options="headerGradientOptions"
                option-label="label"
                option-value="id"
                emit-value
                map-options
                outlined
                dense
                class="col-12"
                :label="$t('settings.menu.headerGradient')"
              >
                <template #option="scope">
                  <q-item v-bind="scope.itemProps">
                    <q-item-section avatar>
                      <span
                        class="gradient-swatch"
                        :style="{ background: scope.opt.css }"
                      />
                    </q-item-section>

                    <q-item-section>
                      {{ $t(scope.opt.labelKey) }}
                    </q-item-section>
                  </q-item>
                </template>

                <template #selected>
                  <span
                    class="gradient-swatch"
                    :style="{ background: selectedHeaderGradient.css }"
                  />
                  <span class="q-ml-sm">{{ $t(selectedHeaderGradient.labelKey) }}</span>
                </template>
              </q-select>
            </q-item>
            <!-- SETTING: HEADER-DESIGN (Glas, Linien, Neon) -->
            <q-item
              dense
              class="layout-settings__option"
            >
              <q-select
                v-model="storeConfig.settings.headerDesign"
                :options="headerDesignOptions"
                option-label="label"
                option-value="value"
                emit-value
                map-options
                outlined
                dense
                class="col-12"
                :label="$t('settings.menu.headerDesign')"
              />
            </q-item>
          </q-list>
        </q-expansion-item>

        <q-separator />

        <!-- ------------------ -->
        <!-- SECTION: DATEN & SYNC -->
        <!-- ------------------ -->
        <q-expansion-item
          group="header-settings"
          icon="mdi-database-sync"
          :label="$t('settings.menu.dataSync')"
          :caption="$t('settings.menu.dataSyncCaption')"
          @show="refreshSyncStatus"
        >
          <q-separator inset/>

          <div class="layout-settings__sync">
            <div class="sync-layer-row">
              <div class="text-overline text-grey-7 col">
                {{ $t('settings.menu.sync') }}
              </div>

              <BtnWrapper
                icon="mdi-history"
                :size="24"
                icon-size="13px"
                :label="$t('settings.sync.logButton')"
                class="sync-log-open-btn"
                :aria-label="$t('settings.sync.log')"
                @click="syncLogDialogOpen = true"
              >
                <q-tooltip>{{ $t('settings.sync.log') }}</q-tooltip>
              </BtnWrapper>

              <ButtonInfoDialog
                mini
                :title="$t('settings.menu.sync')"
                :tooltip="$t('settings.menu.syncInfo')"
                :aria-label="$t('settings.menu.syncInfo')"
              >
                <div class="q-gutter-md">
                  <div>
                    <div class="row items-center q-gutter-sm">
                      <q-icon
                        name="mdi-shield-lock-outline"
                        size="20px"
                        class="text-primary"
                      />
                      <div class="text-subtitle2">{{ $t('settings.sync.infoPrivacy') }}</div>
                    </div>

                    <div class="text-body2 q-mt-xs">
                      {{ $t('settings.sync.infoLocal') }}
                    </div>

                    <div class="text-body2">
                      {{ $t('settings.sync.infoOffline') }}
                      <span
                        class="sync-data-term"
                        role="button"
                        tabindex="0"
                        @click="showOnlineFeaturesTooltip = !showOnlineFeaturesTooltip"
                        @keydown.enter.prevent="showOnlineFeaturesTooltip = !showOnlineFeaturesTooltip"
                        @keydown.space.prevent="showOnlineFeaturesTooltip = !showOnlineFeaturesTooltip"
                      >
                        {{ $t('settings.sync.infoOnline') }}
                        <q-tooltip
                          v-model="showOnlineFeaturesTooltip"
                          max-width="280px"
                        >
                          <div class="text-caption text-weight-medium q-mb-xs">
                            {{ $t('settings.sync.infoOnlineTitle') }}
                          </div>
                          <div class="text-caption">{{ $t('settings.sync.infoYoutube') }}</div>
                          <div class="text-caption">{{ $t('settings.sync.infoCloud') }}</div>
                          <div class="text-caption">{{ $t('settings.sync.infoFriends') }}</div>
                          <div class="text-caption">{{ $t('settings.sync.infoChallenges') }}</div>
                        </q-tooltip>
                      </span>.
                    </div>

                    <div class="text-body2 q-mt-sm">
                      {{ $t('settings.sync.infoPrivate') }}
                    </div>

                    <div class="text-body2 text-weight-medium q-mt-xs">
                      {{ $t('settings.sync.infoRespect') }}
                    </div>
                  </div>

                  <q-separator/>

                  <div>
                    <div class="row items-center q-gutter-sm">
                      <q-icon
                        name="mdi-cloud-sync-outline"
                        size="20px"
                        class="text-primary"
                      />
                      <div class="text-subtitle2">
                        {{ $t('settings.sync.infoSyncTitle') }}
                      </div>
                    </div>

                    <div class="text-body2 q-mt-xs">
                      {{ $t('settings.sync.infoSyncBody') }}
                      <span
                        class="sync-data-term"
                        role="button"
                        tabindex="0"
                        @click="showSyncStoresTooltip = !showSyncStoresTooltip"
                        @keydown.enter.prevent="showSyncStoresTooltip = !showSyncStoresTooltip"
                        @keydown.space.prevent="showSyncStoresTooltip = !showSyncStoresTooltip"
                      >
                        {{ $t('settings.sync.infoSyncLink') }}
                        <q-tooltip
                          v-model="showSyncStoresTooltip"
                          max-width="280px"
                        >
                          <div class="text-caption text-weight-medium q-mb-xs">
                            {{ $t('settings.sync.infoSyncedTitle') }}
                          </div>
                          <div
                            v-for="store in SYNC_STORES"
                            :key="store.key"
                            class="text-caption"
                          >
                            • {{ store.label }}
                          </div>
                        </q-tooltip>
                      </span>{{ $t('settings.sync.infoSyncRest') }}
                    </div>
                  </div>

                  <q-separator/>

                  <div>
                    <div class="row items-center q-gutter-sm">
                      <q-icon
                        name="mdi-database"
                        size="20px"
                        class="text-primary"
                      />
                      <div class="text-subtitle2">{{ $t('settings.sync.infoBackupTitle') }}</div>
                    </div>

                    <div class="text-body2 q-mt-xs">
                      {{ $t('settings.sync.infoBackupBody') }}
                      <b>
                        {{ $t('settings.sync.backupArrow') }}
                        <q-icon
                          name="download"
                          size="14px"
                          class="vertical-middle q-mr-xs"
                        />
                        {{ $t('settings.sync.infoBackupSave') }}
                      </b>
                      {{ $t('settings.sync.infoDeviceA') }}
                      <b>
                        {{ $t('settings.sync.backupArrow') }}
                        <q-icon
                          name="upload"
                          size="14px"
                          class="vertical-middle q-mr-xs text-primary"
                        />
                        {{ $t('settings.sync.infoBackupRestore') }}
                      </b>
                      {{ $t('settings.sync.infoDeviceB') }}
                      {{ $t('settings.sync.infoBackupRest') }}
                    </div>
                  </div>

                  <div class="text-caption text-grey-7">
                    {{ $t('settings.sync.infoFooter') }}
                  </div>
                </div>
              </ButtonInfoDialog>
            </div>

            <!-- VERLAUF: Wie viele Schritte Strg+Z / Strg+Y zurücknehmen -->
            <q-input
              v-model.number="editorHistoryLimit"
              type="number"
              outlined
              dense
              :min="1"
              :max="EDITOR_HISTORY_LIMIT_MAX"
              :label="$t('settings.sync.historyLimit')"
            />

            <q-separator />

            <!-- MANUAL BACKUP -->
            <div class="sync-layer-row">
              <span class="text-overline text-grey-7 col">
                {{ $t('settings.sync.backup') }}
              </span>

              <BtnWrapper
                icon="download"
                :size="26"
                icon-size="16px"
                :aria-label="$t('settings.sync.backupSave')"
                @click="handleFullBackupExport"
              >
                <q-tooltip>{{ $t('settings.sync.backupSave') }}</q-tooltip>
              </BtnWrapper>

              <BtnWrapper
                icon="upload"
                :size="26"
                icon-size="16px"
                background="var(--q-primary)"
                foreground="#fff"
                :aria-label="$t('settings.sync.backupRestore')"
                :loading="fullBackupImporting"
                @click="openBackupFilePicker"
              >
                <q-tooltip>{{ $t('settings.sync.backupRestore') }}</q-tooltip>
              </BtnWrapper>
            </div>

            <q-file
              ref="fullBackupFileInput"
              v-model="fullBackupFile"
              class="hidden"
              accept=".json,application/json"
              @update:model-value="handleFullBackupImport"
            />

            <q-separator />

            <!-- AUTO BACKUP -->
            <div class="sync-layer-row">
              <span class="text-overline text-grey-7 col">
                {{ $t('settings.sync.localBackup') }}
              </span>

              <q-toggle
                v-model="localAutoBackupEnabled"
                dense
                size="sm"
                class="q-mb-none"
                icon="mdi-backup-restore"
                :disable="!localAccessStore.supported"
              />

              <BtnWrapper
                icon="mdi-folder-outline"
                :size="26"
                icon-size="16px"
                :loading="localAccessStore.connecting.backup"
                :disable="!localAccessStore.supported"
                :class="{'text-primary': localAccessStore.backupConnected}"
                :aria-label="$t('settings.sync.localBackupFolder')"
                @click="handleBackupFolderConnect"
              >
                <q-tooltip>{{ backupFolderTooltip }}</q-tooltip>
              </BtnWrapper>

              <BtnWrapper
                icon="mdi-content-save-outline"
                :size="26"
                icon-size="16px"
                :loading="localBackupState.running"
                :disable="!localAccessStore.supported"
                :class="{'text-negative': localBackupState.lastError}"
                :aria-label="$t('settings.sync.localBackupRun')"
                @click="handleLocalBackupRun"
              >
                <q-tooltip>{{ localBackupStatusLine }}</q-tooltip>
              </BtnWrapper>

              <BtnWrapper
                icon="mdi-cog-outline"
                :size="26"
                icon-size="16px"
                :aria-label="$t('settings.sync.layerSettings')"
                @click="localBackupSettingsOpen = !localBackupSettingsOpen"
              >
                <q-tooltip>{{ $t('settings.sync.layerSettings') }}</q-tooltip>

                <QMenuWrapper
                  v-model="localBackupSettingsOpen"
                  no-parent-event
                  anchor="bottom right"
                  self="top right"
                >
                  <div class="sync-settings-menu column q-gutter-sm">
                    <QSelectWrapper
                      v-model="localAutoBackupInterval"
                      :options="localBackupIntervalOptions"
                      emit-value
                      map-options
                      :label="$t('settings.sync.localBackupInterval')"
                    />

                    <QSelectWrapper
                      v-model="localAutoBackupKeep"
                      :options="localBackupKeepOptions"
                      emit-value
                      map-options
                      :label="$t('settings.sync.localBackupKeep')"
                    />
                  </div>
                </QMenuWrapper>
              </BtnWrapper>
            </div>

            <q-separator />

            <!-- AUTO SYNC TO LOCAL -->
            <div class="sync-layer-row">
              <span class="text-overline text-grey-7 col">
                {{ $t('settings.sync.localAutoSync') }}
              </span>

              <q-toggle
                v-model="localAutoSyncEnabled"
                dense
                size="sm"
                class="q-mb-none"
                icon="mdi-folder-sync-outline"
                :disable="!localAccessStore.supported"
              />

              <BtnWrapper
                icon="mdi-sync"
                :size="26"
                icon-size="16px"
                :loading="localFileSyncState.running"
                :disable="!localAccessStore.supported"
                :class="{'text-negative': localFileSyncState.lastError}"
                :aria-label="$t('settings.sync.localAutoSyncRun')"
                @click="handleLocalFileSyncRun"
              >
                <q-tooltip>{{ localFileSyncStatusLine }}</q-tooltip>
              </BtnWrapper>

              <BtnWrapper
                icon="mdi-cog-outline"
                :size="26"
                icon-size="16px"
                :aria-label="$t('settings.sync.layerSettings')"
                @click="localSyncSettingsOpen = !localSyncSettingsOpen"
              >
                <q-tooltip>{{ $t('settings.sync.layerSettings') }}</q-tooltip>

                <QMenuWrapper
                  v-model="localSyncSettingsOpen"
                  no-parent-event
                  anchor="bottom right"
                  self="top right"
                >
                  <div class="sync-settings-menu column q-gutter-sm">
                    <QSelectWrapper
                      v-model="localAutoSyncInterval"
                      :options="localBackupIntervalOptions"
                      emit-value
                      map-options
                      :label="$t('settings.sync.localAutoSyncInterval')"
                    />
                  </div>
                </QMenuWrapper>
              </BtnWrapper>
            </div>

            <q-separator />

            <!-- KONTO-STATUS -->
            <template v-if="!syncUserEmail">
              <div class="sync-layer-row">
                <span class="text-overline text-grey-7 col">
                  {{ $t('settings.sync.autoServer') }}
                </span>

                <BtnWrapper
                  icon="mdi-login"
                  :size="26"
                  icon-size="16px"
                  :label="$t('settings.menu.signIn')"
                  @click="showAccountDialog = true"
                />
              </div>
            </template>

            <!-- SYNC (nur angemeldet) -->
            <template v-else>
              <div class="sync-layer-row">
                <span class="text-overline text-grey-7 col">
                  {{ $t('settings.sync.autoServer') }}
                </span>

                <q-toggle
                  v-model="syncAuto"
                  dense
                  size="sm"
                  class="q-mb-none"
                  icon="mdi-cloud-sync-outline"
                />

                <BtnWrapper
                  icon="mdi-cloud-sync"
                  :size="26"
                  icon-size="16px"
                  :loading="syncBusy || syncAutoRunning"
                  :disable="syncAuto"
                  :aria-label="$t('settings.sync.run')"
                  @click="handleSyncRun"
                >
                  <q-tooltip>
                    {{ syncAuto ? $t('settings.sync.runBlocked') : $t('settings.sync.run') }}
                  </q-tooltip>
                </BtnWrapper>

                <BtnWrapper
                  icon="mdi-cog-outline"
                  :size="26"
                  icon-size="16px"
                  :aria-label="$t('settings.sync.layerSettings')"
                  @click="serverSyncSettingsOpen = !serverSyncSettingsOpen"
                >
                  <q-tooltip>{{ $t('settings.sync.layerSettings') }}</q-tooltip>

                  <QMenuWrapper
                    v-model="serverSyncSettingsOpen"
                    no-parent-event
                    anchor="bottom right"
                    self="top right"
                  >
                    <div class="sync-settings-menu column q-gutter-sm">
                      <QSelectWrapper
                        v-model="syncAutoInterval"
                        :options="localBackupIntervalOptions"
                        emit-value
                        map-options
                        :label="$t('settings.sync.localAutoSyncInterval')"
                      />
                    </div>
                  </QMenuWrapper>
                </BtnWrapper>
              </div>
            </template>

          </div>
        </q-expansion-item>

        <!-- UPDATE: manuelle PWA-Prüfung jetzt unten links neben der Version -->
      </q-list>

      <!-- Fußzeile: Update-Prüfung links, Version rechts -->
      <q-separator/>
      <div class="layout-settings__footer q-px-md q-py-xs">
        <q-btn
          flat
          dense
          round
          size="sm"
          icon="system_update"
          class="layout-settings__footer-check"
          :aria-label="$t('settings.sync.updateCheck')"
          :loading="pwaChecking"
          @click="handlePwaCheck"
        >
          <q-tooltip>{{ $t('settings.sync.updateCheck') }}</q-tooltip>
        </q-btn>

        <q-btn
          flat
          dense
          no-caps
          class="build-info-btn text-caption text-grey-6 q-ml-auto"
          :label="buildInfoLine"
          :aria-label="$t('settings.sync.changelog')"
          to="/changelog"
          @click="settingsMenuOpen = false"
        >
          <q-tooltip>{{ $t('settings.sync.changelog') }}</q-tooltip>
        </q-btn>
      </div>
    </q-menu>

    <UnreadCountBadge
      v-if="showSettingsUnread"
      :count="totalUnread"
    />
  </q-btn>


  <!-- DIALOG: SYNC-PROTOKOLL -->
  <SyncLogDialog
    v-model:visible="syncLogDialogOpen"
    :entries="syncLogDialogEntries"
    :log-line="syncLogLine"
  />

  <!-- ------------------------------- -->
  <!-- DIALOG: KONTO / ANMELDUNG       -->
  <!-- ------------------------------- -->
  <q-dialog v-model="showAccountDialog">
    <q-card style="min-width: 320px; max-width: 440px; width: 100%;">
      <q-card-section class="row items-center q-gutter-sm">
        <q-icon
          :name="syncUserEmail
            ? 'mdi-account-check-outline'
            : 'mdi-login'"
          size="22px"
        />

        <div class="text-h6">
          {{ syncUserEmail ? $t('settings.menu.account') : $t('settings.menu.signIn') }}
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          :aria-label="$t('global.label.close')"
          v-close-popup
        />
      </q-card-section>

      <q-separator/>

      <q-card-section
        v-if="!syncUserEmail"
        class="q-gutter-sm"
      >
        <div class="text-caption text-grey-7">
          {{ $t('settings.account.signInHint') }}
        </div>

        <q-input
          v-model="syncEmail"
          dense
          outlined
          type="email"
          :label="$t('settings.account.email')"
          @keyup.enter="handleSyncLogin"
        />

        <q-input
          v-model="syncPassword"
          dense
          outlined
          type="password"
          :label="$t('settings.account.password')"
          @keyup.enter="handleSyncLogin"
        />

        <div class="text-caption text-grey-7">
          {{ $t('settings.account.firstClick') }}
        </div>
      </q-card-section>

      <q-card-section
        v-else
        class="q-gutter-sm"
      >
        <div class="text-body2">
          {{ $t('settings.account.signedInAs', {email: syncUserEmail}) }}
        </div>

        <div class="text-caption text-grey-7">
          {{ $t('settings.account.optional') }}
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <template v-if="!syncUserEmail">
          <q-btn
            flat
            no-caps
            :label="$t('global.label.cancel')"
            v-close-popup
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            :label="$t('settings.account.submit')"
            :loading="syncBusy"
            @click="handleSyncLogin"
          />
        </template>

        <template v-else>
          <q-btn
            flat
            no-caps
            :label="$t('global.label.close')"
            v-close-popup
          />

          <q-btn
            outline
            no-caps
            color="negative"
            :label="$t('settings.account.signOut')"
            :disable="syncBusy"
            @click="handleSyncLogout"
          />
        </template>
      </q-card-actions>
    </q-card>
  </q-dialog>


  <!-- ------------- -->
  <!-- DIALOG: ADMIN -->
  <!-- ------------- -->
  <q-dialog
    v-model="showAdminDialog"
    persistent
    @hide="resetAdminDialog"
  >
    <q-card style="min-width: 350px;">
      <q-card-section>
        <div class="text-h6">{{ $t('settings.admin.title') }}</div>
      </q-card-section>

      <q-separator/>

      <!-- Admin-Auth: 1) Supabase-Login, 2) Adminrolle, 3) gemeinsames PW -->
      <q-card-section
        v-if="adminChecking"
        class="row items-center q-gutter-sm"
      >
        <q-spinner
          size="18px"
          color="primary"
        />
        <span class="text-caption">{{ $t('settings.admin.checking') }}</span>
      </q-card-section>

      <q-card-section
        v-else-if="!adminAccess.signedIn"
        class="q-gutter-sm"
      >
        <div class="text-caption">
          {{ $t('settings.admin.signInFirst') }}
        </div>

        <q-input
          v-model="syncEmail"
          dense
          outlined
          type="email"
          :label="$t('settings.account.email')"
          @keyup.enter="handleSyncLogin"
        />

        <q-input
          v-model="syncPassword"
          dense
          outlined
          type="password"
          :label="$t('settings.account.password')"
          @keyup.enter="handleSyncLogin"
        />

        <q-btn
          unelevated
          no-caps
          color="primary"
          :label="$t('settings.account.submit')"
          :loading="syncBusy"
          @click="handleSyncLogin"
        />
      </q-card-section>

      <q-card-section
        v-else-if="adminAccess.error"
        class="text-negative text-caption"
      >
        {{ $t('settings.admin.unavailable') }}
      </q-card-section>

      <q-card-section
        v-else-if="!adminAccess.isAdmin"
        class="text-caption"
      >
        {{ $t('settings.admin.notAdmin', {email: adminAccess.email}) }}
      </q-card-section>

      <q-card-section
        v-else-if="!adminUnlocked"
        class="q-gutter-sm"
      >
        <div class="text-caption">
          {{ $t('settings.admin.signedInPrompt', {email: adminAccess.email}) }}
        </div>

        <q-input
          v-model="adminPassword"
          dense
          outlined
          type="password"
          :label="$t('settings.admin.password')"
          autocomplete="off"
          @keyup.enter="submitAdminPassword"
        />

        <div
          v-if="adminError"
          class="text-negative text-caption"
        >
          {{ adminError }}
        </div>

        <q-btn
          unelevated
          no-caps
          color="primary"
          :label="$t('settings.admin.unlock')"
          :loading="adminBusy"
          :disable="!adminPassword"
          @click="submitAdminPassword"
        />
      </q-card-section>

      <template v-else>
        <q-card-section class="row items-center q-gutter-sm">
          <q-icon
            name="mdi-shield-check"
            color="positive"
            size="18px"
          />
          <span class="text-caption">{{ $t('settings.admin.active') }}</span>
        </q-card-section>

        <!-- SECTION: Debugging -->
        <q-expansion-item
          class="h-4"
          group="settings"
          :label="$t('RLG.settings.titledebugging')"
          :aria-label="$t('RLG.settings.titledebugging')"
        >
          <q-separator inset/>

          <q-card-section class="flex" style="flex-direction: column">
            <!-- BUTTON: Reset Settings -->
            <q-btn
              flat no-caps dense
              align="left"
              icon="mdi-reload"
              :label="$t('RLG.settings.button.resetSettings.title')"
              :aria-label="$t('RLG.settings.button.resetSettings.title')"
              @click="reset(true, false)"
            >
              <q-tooltip :delay="500">{{ $t('RLG.settings.button.resetSettings.tooltip') }}</q-tooltip>
            </q-btn>

            <!-- BUTTON: Reset Data -->
            <q-btn
              flat no-caps dense
              align="left"
              icon="mdi-reload"
              :label="$t('RLG.settings.button.resetData.title')"
              :aria-label="$t('RLG.settings.button.resetData.title')"
              @click="reset(false, true)"
            >
              <q-tooltip :delay="500">{{ $t('RLG.settings.button.resetData.tooltip') }}</q-tooltip>
            </q-btn>
          </q-card-section>
        </q-expansion-item>
      </template>

      <q-separator/>

      <q-card-actions align="right">
        <q-btn
          flat
          :label="$t('global.label.close')"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>


  <!-- --------------------------------------- -->
  <!-- DIALOG: SYNC ERST-SYNC-WAHL (V0.4)     -->
  <!-- --------------------------------------- -->
  <q-dialog
    v-model="showBootstrapDialog"
    persistent
    @hide="bootstrapContext = null"
  >
    <q-card style="min-width: 320px; max-width: 420px;">
      <q-card-section>
        <div class="text-h6">{{ $t('settings.sync.bootstrap.title') }}</div>
        <div
          v-if="bootstrapContext?.storeLabel"
          class="text-caption text-grey-7"
        >
          {{ $t('settings.sync.areaLabel', {label: bootstrapContext.storeLabel}) }}
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section
        v-if="bootstrapContext"
        class="q-gutter-sm"
      >
        <div class="text-body2">
          {{ $t('settings.sync.bootstrap.bodyBefore', {
            revision: bootstrapContext.serverDoc.revision,
            time: bootstrapContext.serverTime,
            device: bootstrapContext.serverDevice
          }) }}
          <b>{{ bootstrapContext.localEntries }}</b>
          {{ $t('settings.sync.bootstrap.bodyAfter') }}
        </div>

        <div class="text-caption text-grey-7">
          {{ $t('settings.sync.bootstrap.note') }}
        </div>

        <q-checkbox
          v-if="!syncBackupAsk"
          v-model="inlineBackupWanted"
          dense
          :label="$t('settings.sync.backupCheckbox')"
        />
      </q-card-section>

      <q-card-actions
        align="stretch"
        class="column q-pa-sm"
      >
        <q-btn
          unelevated
          color="primary"
          no-caps
          :label="$t('settings.sync.bootstrap.loadServer')"
          :disable="syncBusy"
          @click="requestBootstrapReplace"
        />

        <q-btn
          outline
          color="primary"
          no-caps
          :label="$t('settings.sync.bootstrap.keepLocal')"
          :disable="syncBusy"
          @click="applyBootstrapLocal"
        />

        <q-btn
          flat
          no-caps
          :label="$t('global.label.cancel')"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>


  <!-- ------------------------------------------------- -->
  <!-- DIALOG: BACKUP-WAHL VOR DEM ERSETZEN (V0.5)      -->
  <!-- Erscheint nur, wenn die Einstellung "vor dem     -->
  <!-- Ersetzen nach Backup fragen" AN ist (Default).   -->
  <!-- ------------------------------------------------- -->
  <q-dialog
    v-model="showBackupChoiceDialog"
    persistent
    @hide="backupChoiceContext = null"
  >
    <q-card style="min-width: 320px; max-width: 420px;">
      <q-card-section>
        <div class="text-h6">{{ $t('settings.sync.backupChoice.title') }}</div>
      </q-card-section>

      <q-separator/>

      <q-card-section class="text-body2">
        {{ $t('settings.sync.backupChoice.text') }}
      </q-card-section>

      <q-card-actions
        align="stretch"
        class="column q-pa-sm"
      >
        <q-btn
          unelevated
          color="primary"
          no-caps
          :label="$t('settings.sync.backupChoice.saveAndLoad')"
          :disable="syncBusy"
          @click="resolveBackupChoice(true)"
        />

        <q-btn
          outline
          color="primary"
          no-caps
          :label="$t('settings.sync.backupChoice.loadDirect')"
          :disable="syncBusy"
          @click="resolveBackupChoice(false)"
        />

        <q-btn
          flat
          no-caps
          :label="$t('global.label.cancel')"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>


  <!-- ------------------------------------------------- -->
  <!-- DIALOG: SYNC-KONFLIKT (V0.5, nur noch Fallback)  -->
  <!-- Greift nur ohne Vergleichsbasis (Upgrade) oder   -->
  <!-- bei zurückgesetztem Server-Zählstand.            -->
  <!-- ------------------------------------------------- -->
  <q-dialog
    v-model="showConflictDialog"
    persistent
    @hide="conflictServer = null; conflictContext = null"
  >
    <q-card style="min-width: 320px; max-width: 440px;">
      <q-card-section>
        <div class="text-h6">{{ $t('settings.sync.conflict.title') }}</div>
        <div
          v-if="conflictContext?.label"
          class="text-caption text-grey-7"
        >
          {{ $t('settings.sync.areaLabel', {label: conflictContext.label}) }}
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section
        v-if="conflictServer"
        class="q-gutter-sm"
      >
        <div class="text-body2">
          {{ $t('settings.sync.conflict.body', {
            revision: conflictServer.revision,
            date: new Date(conflictServer.updated_at).toLocaleString('de-DE')
          }) }}
        </div>

        <div class="text-caption text-grey-7">
          {{ $t('settings.sync.conflict.hint') }}
        </div>

        <q-checkbox
          v-if="!syncBackupAsk"
          v-model="inlineBackupWanted"
          dense
          :label="$t('settings.sync.backupCheckbox')"
        />
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('settings.sync.conflict.understood')"
          v-close-popup
        />

        <q-btn
          unelevated
          color="negative"
          no-caps
          :label="$t('settings.sync.loadServer')"
          :disable="syncBusy"
          @click="requestConflictReplace"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- ------------------------------------------------- -->
  <!-- DIALOG: UNTERBROCHENER MERGE (V0.6+)              -->
  <!-- ------------------------------------------------- -->
  <q-dialog
    v-model="showPendingMergeDialog"
    persistent
    @hide="pendingMergeContext = null"
  >
    <q-card style="min-width: 340px; max-width: 460px;">
      <q-card-section>
        <div class="text-h6">{{ $t('settings.sync.pendingMerge.title') }}</div>
        <div
          v-if="pendingMergeContext?.storeLabel"
          class="text-caption text-grey-7"
        >
          {{ $t('settings.sync.areaLabel', {label: pendingMergeContext.storeLabel}) }}
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section class="text-body2 q-gutter-xs">
        <div>
          {{ $t('settings.sync.pendingMerge.text') }}
        </div>
        <div class="text-caption text-grey-7">
          {{ $t('settings.sync.serverRevision') }}
          {{ pendingMergeContext?.serverDoc?.revision ?? '–' }}
        </div>
      </q-card-section>

      <q-card-actions vertical align="stretch">
        <q-btn
          flat
          no-caps
          align="left"
          icon="cloud_download"
          :label="$t('settings.sync.loadServer')"
          :disable="pendingMergeBusy || !pendingMergeContext?.serverDoc"
          @click="pendingMergeLoadServer"
        />
        <q-btn
          flat
          no-caps
          align="left"
          icon="cloud_upload"
          :label="$t('settings.sync.localUpload')"
          :loading="pendingMergeBusy"
          :disable="pendingMergeBusy || !pendingMergeContext?.localEntries"
          @click="pendingMergeKeepLocal"
        />
        <q-btn
          v-if="pendingMergeCanRetry"
          flat
          no-caps
          align="left"
          icon="merge_type"
          :label="$t('settings.sync.retryMerge')"
          :loading="pendingMergeBusy"
          :disable="pendingMergeBusy"
          @click="pendingMergeRetry"
        />
        <q-btn
          flat
          no-caps
          align="left"
          :label="$t('settings.sync.later')"
          @click="showPendingMergeDialog = false"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- ------------------------------------------------- -->
  <!-- DIALOG: OFFENE SYNC-ENTSCHEIDUNGEN (Queue)       -->
  <!-- ------------------------------------------------- -->
  <q-dialog v-model="showDecisionQueueDialog" persistent>
    <q-card style="min-width: 320px; max-width: 680px; width: 100%;">
      <q-card-section class="row items-center q-gutter-sm">
        <q-icon name="rule" size="24px" />

        <div>
          <div class="text-h6">{{ $t('settings.sync.queue.title') }}</div>
          <div class="text-caption text-grey-7">
            {{ $t('settings.sync.queue.subtitle', {count: decisionQueueOpenCount}) }}
          </div>
        </div>

        <q-space />

        <q-btn
          flat
          round
          dense
          icon="close"
          :aria-label="$t('global.label.close')"
          :disable="decisionQueueBusy"
          @click="showDecisionQueueDialog = false"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-none">
        <q-list separator>
          <q-item
            v-for="item in decisionQueue"
            :key="item.storeKey"
            class="column items-stretch"
          >
            <q-item-section>
              <q-item-label>{{ item.storeLabel }}</q-item-label>

              <q-item-label caption>
                {{ $t('settings.sync.queue.server', {revision: item.serverDoc?.revision ?? '–'}) }}
                <template v-if="item.serverDoc">
                  · {{ item.serverEntries }} {{ item.unit }}
                </template>
                · {{ $t('settings.sync.queue.local', {count: item.localEntries, unit: item.unit}) }}
              </q-item-label>

              <q-item-label caption class="text-grey-7">
                {{ item.hint }}
              </q-item-label>

              <q-item-label
                v-if="item.message"
                caption
                :class="item.status === 'error'
                  ? 'text-negative'
                  : item.status === 'done'
                    ? 'text-positive'
                    : 'text-grey-7'"
              >
                {{ item.message }}
              </q-item-label>
            </q-item-section>

            <q-item-section class="q-pt-none">
              <q-select
                v-model="item.choice"
                :options="decisionOptions(item)"
                emit-value
                map-options
                dense
                outlined
                :label="$t('settings.sync.queue.action')"
                class="q-mt-xs"
                :disable="decisionQueueBusy || item.status === 'done'"
                @update:model-value="resetDecisionItem(item)"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-py-sm">
        <q-checkbox
          v-model="queueBackupWanted"
          dense
          :label="$t('settings.sync.backupCheckboxLong')"
          :disable="decisionQueueBusy"
        >
          <q-tooltip max-width="260px">
            {{ $t('settings.sync.queue.backupHint') }}
          </q-tooltip>
        </q-checkbox>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('settings.sync.later')"
          :disable="decisionQueueBusy"
          @click="showDecisionQueueDialog = false"
        />

        <q-btn
          unelevated
          color="primary"
          no-caps
          icon="play_arrow"
          :label="$t('settings.sync.queue.run')"
          :loading="decisionQueueBusy"
          :disable="decisionQueueBusy || !decisionQueueHasChoice"
          @click="applyDecisionQueue"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- ------------------------------------------------- -->
  <!-- DIALOG: SYNC-ERGEBNIS (manueller Lauf)            -->
  <!-- ------------------------------------------------- -->
  <q-dialog v-model="showSyncResultDialog">
    <q-card style="min-width: 360px; max-width: 620px; width: 100%;">
      <q-card-section class="row items-center q-gutter-sm">
        <q-icon name="sync" size="24px" />

        <div>
          <div class="text-h6">{{ $t('settings.sync.result.title') }}</div>
          <div class="text-caption text-grey-7">
            {{ syncResultSubtitle }}
          </div>
        </div>

        <q-space />

        <q-btn
          flat
          round
          dense
          icon="close"
          :aria-label="$t('global.label.close')"
          @click="showSyncResultDialog = false"
        />
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-none">
        <q-list separator>
          <q-item
            v-for="entry in syncResultEntries"
            :key="entry.key"
          >
            <q-item-section avatar>
              <q-icon
                :name="syncResultMeta(entry.status).icon"
                :class="syncResultMeta(entry.status).color"
              />
            </q-item-section>

            <q-item-section>
              <q-item-label class="row items-center q-gutter-xs">
                <span>{{ entry.label }}</span>

                <q-badge
                  v-if="syncCounterBadge(entry)"
                  :color="syncCounterBadge(entry).color"
                  outline
                  :label="syncCounterBadge(entry).label"
                />

                <q-badge
                  v-if="syncEntriesBadge(entry)"
                  :color="syncEntriesBadge(entry).color"
                  outline
                  :label="syncEntriesBadge(entry).label"
                />
              </q-item-label>

              <q-item-label caption>
                {{ $t('settings.sync.serverRevision') }}
                {{ formatSyncRevision(entry.serverBefore) }}
                → {{ formatSyncRevision(entry.revisionAfter) }}
                <span
                  class="text-grey-6 text-weight-medium"
                  :title="formatSyncRelative(entry.at)"
                >
                  · {{ formatSyncTimestamp(entry.at) }}
                </span>
              </q-item-label>

              <q-item-label caption>
                {{ $t('settings.sync.result.serverData', {
                  value: formatSyncRevision(entry.serverEntriesBefore),
                  unit: entry.unit
                }) }} ·
                {{ $t('settings.sync.result.localData', {
                  value: formatSyncRevision(entry.localBefore),
                  unit: entry.unit
                }) }}
              </q-item-label>

              <q-item-label
                caption
                :class="syncResultMeta(entry.status).color"
              >
                {{ entry.text }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card-section>

      <q-separator />

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('global.label.close')"
          v-close-popup
        />
      </q-card-actions>
    </q-card>
  </q-dialog>

  <!-- DIALOG: Freunde (Settings-Menü) -->
  <FriendsDialog
    v-model="friendsDialogOpen"
    @challenge="openFriendChallenge"
    @chat="openFriendChat"
  />

  <CloudChallengeDialog
    v-model="friendChallengeOpen"
    :friend="friendChallengeTarget"
    @saved="handleFriendChallengeSaved"
    @go-friends="handleChallengeGoFriends"
  />

  <FriendChatWindow
    v-model="friendChatOpen"
    :friend="friendChatTarget"
  />
</template>

<script setup>
import {computed, ref, onMounted, onUnmounted, watch} from "vue";
import {storeToRefs} from "pinia";
import {useRouter} from "vue-router";
import {useQuasar, Dialog, Notify, AppFullscreen} from "quasar";

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import { useRLGPagesStore } from '@/stores/RLG/page-store'
import { useDailiesPageStore } from '@/stores/dailiesPageStore'
import { useRLGSettingsStore } from '@/stores/RLG/settings-store'
import { useStoreWorkoutStatistics } from '@/stores/workout/storeWorkoutStatistics'
import { useStoreWorkouts } from '@/stores/workout/storeWorkouts'
import { useStoreNutrition } from '@/stores/nutrition/storeNutrition'
import { useStoreStatisticsGoals } from '@/stores/storeStatisticsGoals'
import { useStoreQuestStatistics } from '@/stores/RLG/storeQuestStatistics'
import { useStoreSleep } from '@/stores/RLG/storeSleep'
import {
  useSkillTreeSettingsStore,
  normalizeEditorHistoryLimit,
  EDITOR_HISTORY_LIMIT_DEFAULT,
  EDITOR_HISTORY_LIMIT_MAX
} from '@/stores/skilltree/settings-store'
import { useSkillTreeStore } from '@/stores/skilltree/skilltree-store'
import { useStoreSources } from '@/stores/sources/storeSources'
import { useStoreFileLinks } from '@/stores/files/storeFileLinks'
import { useLocalFileAccessStore } from '@/stores/localFiles/localFileAccessStore'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import {useFriendsStore} from '@/stores/challenges/storeFriends'
import {
  normalizeAvatarFit,
  useCharacterProfileStore
} from '@/stores/profile/storeCharacterProfile'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {getBuildInfoLine} from '@/services/buildInfo'
import {isF11FullscreenPlatform} from '@/utils/browserUtils'
import {
  toggleWebsiteFullscreen as toggleWebsiteFullscreenShared
} from '@/composables/useWebsiteFullscreen'
import {
  PWA_CHECK_RESULT_EVENT,
  requestPwaUpdateCheck
} from '@/services/pwaUpdate'
import {
  downloadFullBackup,
  saveFullBackupToDirectory,
  readFullBackupFile,
  importFullBackup,
  downloadStoresAsBackup
} from '@/services/backup/fullBackupService'
import {fileSystemService} from '@/services/files/fileSystemService'
import {
  LOCAL_BACKUP_INTERVALS,
  LOCAL_BACKUP_KEEP_OPTIONS,
  localBackup,
  localBackupState
} from '@/services/backup/localBackupService'
import {
  localFileSync,
  localFileSyncState
} from '@/services/sync/localFileSync'

import {
  SYNC_STORE,
  SYNC_STORES,
  getSessionEmail,
  signInOrSignUp,
  signOut,
  evaluateSync,
  pushStore,
  pullStore,
  mergeAndPush,
  stampSyncAccount,
  countStoreEntries
} from '@/services/sync/syncService'

import {
  getAdminAccessStatus,
  verifyAdminPassword
} from '@/services/admin/adminAccess'

import {autoSync} from '@/services/sync/autoSync'
import {pendingMergeStore} from '@/services/sync/pendingMerge'
import {withSyncLock} from '@/services/sync/syncLock'
import {syncActivity} from '@/services/sync/syncActivity'

import ColorInputField from "@/components/general/ColorInputField.vue";
import LanguageMenuButton from '@/components/general/LanguageMenuButton.vue'
import SyncLogDialog from '@/components/dialog/SyncLogDialog.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import UnreadCountBadge from '@/components/general/UnreadCountBadge.vue'
import ButtonInfoDialog from '@/components/button/ButtonInfoDialog.vue'
import FriendsDialog from '@/components/challenges/FriendsDialog.vue'
import CloudChallengeDialog from '@/components/challenges/CloudChallengeDialog.vue'
import FriendChatWindow from '@/components/challenges/FriendChatWindow.vue'
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'
import {useChatNotifications} from '@/composables/useChatNotifications'
import {isPlaceholderName, pushPublicPrimaryColor} from '@/services/profile/publicProfile'
import {debounce} from '@/utils/debounce'
import {headerGradients, resolveHeaderGradient} from '@/data/headerGradients'
import {headerDesigns} from '@/data/headerDesigns'
import {headerModes} from '@/data/headerModes'
import {menuDesigns} from '@/data/menuDesigns'
import {
  defaultPrimaryLight
} from '@/data/themeColors'
// TODO Dark/Light getrennt: DEFAULT_PRIMARY_DARK wieder importieren.
import {useI18n} from 'vue-i18n'

const {t} = useI18n()

// Uhrzeit/Datum in der aktiven UI-Sprache (Session-Switch berücksichtigt).
const uiLocale = () => document.documentElement.lang || undefined

// Zahlen-Picker-Design (CounterPopup) – Version 1 ist Default.
const counterPopupVersions = [
  {
    id: 1,
    labelKey: 'settings.menu.counterPopupVersions.v1.label',
    captionKey: 'settings.menu.counterPopupVersions.v1.caption'
  },
  {
    id: 2,
    labelKey: 'settings.menu.counterPopupVersions.v2.label',
    captionKey: 'settings.menu.counterPopupVersions.v2.caption'
  }
]

/*
 * Selects brauchen einen sichtbaren `label`-Wert für die Auswahlanzeige.
 * Die Daten selbst halten nur Keys; hier wird pro Render übersetzt.
 */
function translateOptions(options) {
  return options.map(option => ({
    ...option,
    label: t(option.labelKey),
    caption: option.captionKey ? t(option.captionKey) : option.caption
  }))
}

const headerModeOptions = computed(() => translateOptions(headerModes))
const menuDesignOptions = computed(() => translateOptions(menuDesigns))
const counterPopupOptions = computed(() => translateOptions(counterPopupVersions))
const headerGradientOptions = computed(() => translateOptions(headerGradients))

const headerDesignOptions = computed(() => translateOptions(headerDesigns))

// region VARIABLES

// frameworks
const $q = useQuasar()
const $router = useRouter()

// stores
const storeConfig = useStoreConfig()
const localAccessStore = useLocalFileAccessStore()
const friendsStore = useFriendsStore()
const characterProfileStore = useCharacterProfileStore()
const layoutHeaderStore = useLayoutHeaderStore()
useChatNotifications()
// for backup
const rlgPagesStore = useRLGPagesStore()
const dailiesPageStore = useDailiesPageStore()
const rlgSettingsStore = useRLGSettingsStore()
const workoutsStore = useStoreWorkouts()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const nutritionStore = useStoreNutrition()
const statisticsGoalsStore = useStoreStatisticsGoals()
const questStatisticsStore = useStoreQuestStatistics()
const sleepStore = useStoreSleep()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const skillTreeStore = useSkillTreeStore()
const sourcesStore = useStoreSources()
const fileLinksStore = useStoreFileLinks()

// Strg+Z/Strg+Y-Verlauf (Storyline-Chat), 1-100, im Sync. Skilltree nutzt feste 20/200.
const editorHistoryLimit = computed({
  get: () => normalizeEditorHistoryLimit(skillTreeSettingsStore.editorHistoryLimit),
  set: value => {
    skillTreeSettingsStore.editorHistoryLimit = normalizeEditorHistoryLimit(
      value,
      EDITOR_HISTORY_LIMIT_DEFAULT
    )
  }
})

// Ungelesen-Summe für Freunde- und Settings-Button im Header.
const totalUnread = computed(() => {
  if (!friendsStore.isLoggedIn) {
    return 0
  }

  return friendsStore.friends.reduce((sum, friend) => {
    const value = Number(friend?.unreadCount)

    return sum + (
      Number.isFinite(value) && value > 0
        ? Math.floor(value)
        : 0
    )
  }, 0)
})

const showFriendsUnread = computed(
  () => storeConfig.settings.unreadBadgeFriends !== false &&
    totalUnread.value > 0
)

// Profil-Button im Settings-Menü: Bild > Anfangsbuchstabe > Icon.
// Platzhalter-Namen (neuer Charakter) und leere Stände zeigen das Icon.
const profileAvatar = computed(
  () => String(characterProfileStore.profile?.avatar || '').trim()
)

const profileInitial = computed(() => {
  const name = String(characterProfileStore.profile?.name || '').trim()

  if (isPlaceholderName(name)) {
    return ''
  }

  return Array.from(name)[0]?.toUpperCase() || ''
})

const profileAvatarStyle = computed(() => {
  const fit = normalizeAvatarFit(characterProfileStore.profile?.avatarFit)

  return {
    transform: `translate(${fit.x}%, ${fit.y}%) scale(${fit.scale})`
  }
})

// Vom Nutzer wählbares Wort (Default Charakter → Button „Char“,
// alternative Option Profil); umschaltbar über die Profil-Einstellungen.
const profileLabel = computed(() => t(
  characterProfileStore.profile?.labelWord === 'profile'
    ? 'settings.menu.profile'
    : 'settings.menu.characterShort'
))

const showSettingsUnread = computed(
  () => storeConfig.settings.unreadBadgeSettings === true &&
    totalUnread.value > 0
)

const unreadPollingEnabled = computed(
  () => storeConfig.settings.unreadBadgeChat !== false ||
    storeConfig.settings.unreadBadgeFriends !== false ||
    storeConfig.settings.unreadBadgeSettings === true
)

let unreadTimer = null

// for full backup (V0.2)
const fullBackupFile = ref(null)
const fullBackupFileInput = ref(null)
const fullBackupImporting = ref(false)

// for cloud sync (V0.4)
const syncEmail = ref('')
const syncPassword = ref('')
const syncUserEmail = ref(null)
const syncLogEntries = ref([])
const syncLogDialogOpen = ref(false)
// Schema-/Datenversion je Store für den Hover-Tooltip im Protokoll.
const syncStoreMeta = ref({})
const syncBusy = ref(false)
const showBootstrapDialog = ref(false)
const bootstrapContext = ref(null)

// for cloud sync (V0.5: Merge + Backup-Wahl)
const syncBackupAsk = ref(true)          // Einstellung: Rückfrage vor Ersetzen
const inlineBackupWanted = ref(true)     // Häkchen in den Ersetzungs-Dialogen
const showBackupChoiceDialog = ref(false)
const backupChoiceContext = ref(null)
const showConflictDialog = ref(false)
const conflictServer = ref(null)
const conflictContext = ref(null)        // Sync-Eintrag zum Konfliktdialog

// Unterbrochener Merge (V0.6+): Journal-Marker wurde beim Start/Reload
// gefunden. Der Nutzer entscheidet, nichts wird still überschrieben.
const showPendingMergeDialog = ref(false)
const pendingMergeContext = ref(null)
const pendingMergeBusy = ref(false)

// "Erneut zusammenführen" ist nur sicher, wenn der Server-Zählstand
// noch dem Stand VOR dem unterbrochenen Push entspricht.
const pendingMergeCanRetry = computed(() => {
  const ctx = pendingMergeContext.value
  const pending = ctx?.pendingMerge
  const server = ctx?.serverDoc

  if (!pending || !server || !ctx?.localEntries) {
    return false
  }

  if (pending.phase === 'pushed') {
    return false
  }

  return server.revision === pending.serverRevisionBefore
})

// Lokales Auto-Backup / Auto-Sync to Local (FSA-Ordner, gerätespezifisch).
const localAutoBackupEnabled = computed({
  get: () => storeConfig.settings.localAutoBackupEnabled === true,
  set: value => {
    void enableLocalAutoBackup(value)
  }
})

const localAutoBackupInterval = computed({
  get: () => storeConfig.settings.localAutoBackupInterval || '15m',
  set: value => {
    void localBackup.setInterval(value)
  }
})

const localAutoBackupKeep = computed({
  get: () => Number(storeConfig.settings.localAutoBackupKeep) || 5,
  set: value => {
    void localBackup.setKeep(value)
  }
})

const localBackupIntervalOptions = computed(() =>
  LOCAL_BACKUP_INTERVALS.map(item => ({
    label: t(`settings.sync.localBackupIntervals.${item.id}`),
    value: item.id
  }))
)

const localBackupKeepOptions = computed(() =>
  LOCAL_BACKUP_KEEP_OPTIONS.map(value => ({
    label: t('settings.sync.localBackupKeepOption', {count: value}),
    value
  }))
)

const backupFolderLabel = computed(() => {
  if (localAccessStore.backupConnected) {
    return t('settings.sync.localBackupChangeFolder')
  }

  if (
    localAccessStore.backupHandle &&
    localAccessStore.permissionFor('backup') === 'prompt'
  ) {
    return t('settings.sync.localBackupConnectFolder')
  }

  return t('settings.sync.localBackupChooseFolder')
})

const localBackupStatusLine = computed(() =>
  localBackupState.line || t('settings.sync.localBackupNever')
)

const backupFolderTooltip = computed(() => {
  const label = backupFolderLabel.value
  const name = localAccessStore.backupName

  return name ? `${label} · ${name}` : label
})

const localAutoSyncEnabled = computed({
  get: () => storeConfig.settings.localAutoSyncEnabled === true,
  set: value => {
    void localFileSync.setEnabled(value)
  }
})

const localAutoSyncInterval = computed({
  get: () => storeConfig.settings.localAutoSyncInterval || '15m',
  set: value => {
    void localFileSync.setInterval(value)
  }
})

const localFileSyncStatusLine = computed(() =>
  localFileSyncState.line || t('settings.sync.localAutoSyncNever')
)

const localBackupSettingsOpen = ref(false)
const localSyncSettingsOpen = ref(false)
const serverSyncSettingsOpen = ref(false)

// Auto-Sync (V0.5+): Schalter neben dem Sync-Knopf. Greift nur mit
// Sitzung; ohne Anmeldung bleibt alles lokal (Quelle der Wahrheit).
const syncAuto = ref(false)
const syncAutoInterval = ref('5m')
const syncAutoRunning = ref(false)       // stiller Lauf aktiv (Knopf-Ladezustand)
const syncLogLine = ref('')              // Kurzzeile: letzter Lauf (Auto/Manuell)
const syncLogRunAt = ref(0)              // Start des letzten Laufs (für "neu"-Marker)
const showSyncStoresTooltip = ref(false) // Tooltip mit der Store-Liste im Info-Dialog
const showOnlineFeaturesTooltip = ref(false) // Tooltip mit den Online-Funktionen
const showAccountDialog = ref(false) // Konto/Anmeldung oben in der Toolbar

// Freunde-Dialog (Settings-Menü) inkl. Challenge/Chat aus der Freundesliste
const friendsDialogOpen = ref(false)
const friendChallengeOpen = ref(false)
const friendChallengeTarget = ref(null)
const friendChatOpen = ref(false)
const friendChatTarget = ref(null)

// Sync-Ergebnisdialog (manueller Lauf): pro Store Server-/Lokal-Zählstand
// vorher → nachher + Status. Wird live während des Laufs befüllt.
const showSyncResultDialog = ref(false)
const syncResultEntries = ref([])

const SYNC_RESULT_META = {
  pending: {icon: 'mdi-clock-outline', color: 'text-grey-6'},
  uploaded: {icon: 'mdi-cloud-upload', color: 'text-primary'},
  downloaded: {icon: 'mdi-cloud-download', color: 'text-info'},
  merged: {icon: 'mdi-swap-vertical', color: 'text-primary'},
  unchanged: {icon: 'mdi-check', color: 'text-grey-6'},
  waiting: {icon: 'mdi-alert', color: 'text-warning'},
  error: {icon: 'mdi-alert-circle', color: 'text-negative'}
}

function syncResultMeta(status) {
  return SYNC_RESULT_META[status] ?? SYNC_RESULT_META.pending
}

function formatSyncRevision(value) {
  return value === null || value === undefined ? '–' : String(value)
}

/**
 * Absoluter Zeitstempel für einen Protokoll-Eintrag.
 *
 * @param {number|null} at Epoch-Millisekunden
 * @returns {string} z.B. "13.11.26, 14:32"
 */
function formatSyncTimestamp(at) {
  if (!at) {
    return '–'
  }

  return new Date(at).toLocaleString('de-DE', {
    dateStyle: 'short',
    timeStyle: 'short'
  })
}

/**
 * Relative Zeit für den Tooltip – schneller lesbar als ein Datum.
 *
 * @param {number|null} at Epoch-Millisekunden
 * @returns {string}
 */
function formatSyncRelative(at) {
  if (!at) {
    return ''
  }

  const diff = Math.max(0, Date.now() - at)

  if (diff < 60 * 1000) {
    return t('settings.sync.relativeJustNow')
  }

  if (diff < 60 * 60 * 1000) {
    return t('settings.sync.relativeMinutes', {
      count: Math.floor(diff / (60 * 1000))
    })
  }

  if (diff < 24 * 60 * 60 * 1000) {
    return t('settings.sync.relativeHours', {
      count: Math.floor(diff / (60 * 60 * 1000))
    })
  }

  return ''
}

/**
 * "Neu" im Protokoll = in diesem Lauf tatsächlich geändert.
 * Unveränderte Stores tragen zwar denselben Zeitstempel, aber keinen
 * Marker – so sieht man sofort, was der Lauf bewegt hat.
 *
 * @param {Object} entry Protokoll-Eintrag
 * @returns {boolean}
 */
function isFreshSyncEntry(entry) {
  if (!syncLogRunAt.value || !entry?.at) {
    return false
  }

  if (
    !['up', 'down', 'both', 'attention', 'error'].includes(entry.action)
  ) {
    return false
  }

  return entry.at >= syncLogRunAt.value
}

/**
 * Jüngster Protokoll-Zeitstempel (Fallback nach einem Reload, wenn
 * der Start des letzten Laufs nicht mehr im Speicher steht).
 *
 * @returns {number|null}
 */
const latestSyncLogAt = computed(() => {
  const times = syncLogEntries.value
    .map(entry => entry.at)
    .filter(at => typeof at === 'number' && at > 0)

  return times.length ? Math.max(...times) : null
})

/**
 * Zeitstempel des letzten Laufs. Während einer Sitzung ist das der
 * Lauf-Start; nach einem Reload werden alle Einträge innerhalb eines
 * kurzen Fensters um den jüngsten Zeitstempel gemeinsam markiert.
 * So werden zwei Stores aus demselben Lauf beide hervorgehoben.
 * Nur tatsächlich geänderte Stores werden fett – unveränderte
 * behalten ihren grauen Zeitstempel.
 *
 * @param {Object} entry Protokoll-Eintrag
 * @returns {boolean}
 */
function isLatestSyncEntry(entry) {
  if (!entry?.at) {
    return false
  }

  if (
    !['up', 'down', 'both', 'attention', 'error'].includes(entry.action)
  ) {
    return false
  }

  if (syncLogRunAt.value > 0) {
    return entry.at >= syncLogRunAt.value
  }

  if (latestSyncLogAt.value === null) {
    return false
  }

  return Math.abs(entry.at - latestSyncLogAt.value) <= 5000
}

function createSyncResultEntries() {
  return SYNC_STORES.map(store => ({
    key: store.key,
    label: store.label,
    unit: store.unit ?? t('settings.sync.entriesUnit'),
    status: 'pending',
    serverBefore: null,
    serverEntriesBefore: null,
    localBefore: null,
    revisionAfter: null,
    at: null,
    text: t('settings.sync.logChecking')
  }))
}

function setSyncResultEntry(storeKey, patch) {
  const index = syncResultEntries.value.findIndex(
    entry => entry.key === storeKey
  )

  if (index < 0) {
    return
  }

  const next = syncResultEntries.value.slice()

  // Jede Änderung bekommt automatisch ihren Zeitstempel. Ein explizit
  // mitgegebenes `at` (z.B. aus einem Serverstand) gewinnt.
  next[index] = {...next[index], at: Date.now(), ...patch}
  syncResultEntries.value = next
}

/**
 * Differenz des Server-Zählstands vor/nach der Aktion.
 *
 * @param {Object} entry Ergebnis-Eintrag
 * @returns {number|null} null = keine Aktion/kein Zähler
 */
function syncCounterDelta(entry) {
  if (
    entry.serverBefore === null ||
    entry.serverBefore === undefined ||
    entry.revisionAfter === null ||
    entry.revisionAfter === undefined
  ) {
    return null
  }

  return entry.revisionAfter - entry.serverBefore
}

function syncCounterBadge(entry) {
  const delta = syncCounterDelta(entry)

  if (delta === null) {
    return null
  }

  if (delta === 0) {
    return {color: 'grey', label: t('settings.sync.counterSame')}
  }

  return {
    color: delta > 0 ? 'positive' : 'negative',
    label: t('settings.sync.counterDelta', {
      delta: `${delta > 0 ? '+' : ''}${delta}`
    })
  }
}

/**
 * Differenz der fachlichen Datenmenge (lokal gegenüber Server-Bestand).
 *
 * @param {Object} entry Ergebnis-Eintrag
 * @returns {number|null} null = unbekannt
 */
function syncEntriesDelta(entry) {
  if (
    entry.serverEntriesBefore === null ||
    entry.serverEntriesBefore === undefined ||
    entry.localBefore === null ||
    entry.localBefore === undefined
  ) {
    return null
  }

  return entry.localBefore - entry.serverEntriesBefore
}

function syncEntriesBadge(entry) {
  const delta = syncEntriesDelta(entry)

  if (delta === null || delta === 0) {
    return null
  }

  return {
    color: delta > 0 ? 'positive' : 'warning',
    label: t('settings.sync.entriesDelta', {
      delta: `${delta > 0 ? '+' : ''}${delta}`,
      unit: entry.unit
    })
  }
}

// Entscheidungs-Queue (manueller Lauf): alle offenen Bereiche werden
// gesammelt und in EINEM Dialog entschieden. Danach laufen die
// Entscheidungen nacheinander, ohne Full-Reload.
const showDecisionQueueDialog = ref(false)
const decisionQueue = ref([])
const decisionQueueBusy = ref(false)
const queueBackupWanted = ref(true)

const decisionQueueOpenCount = computed(
  () => decisionQueue.value.filter(item => item.status !== 'done').length
)

const decisionQueueHasChoice = computed(
  () => decisionQueue.value.some(
    item => item.choice && item.status !== 'done'
  )
)

const syncResultSubtitle = computed(() => {
  if (syncBusy.value) {
    return t('settings.sync.resultRunning')
  }

  if (
    showDecisionQueueDialog.value ||
    decisionQueue.value.some(item => item.status !== 'done')
  ) {
    return t('settings.dialogs.result.open')
  }

  return t('settings.dialogs.result.done')
})

/**
 * "Erneut zusammenführen" ist nur sicher, wenn der Server-Zählstand
 * noch dem Stand VOR dem unterbrochenen Push entspricht.
 *
 * @param {Object} pending Pending-Merge-Marker
 * @param {Object} server Serverzeile
 * @returns {boolean}
 */
function canRetryPendingMerge(pending, server) {
  if (!pending || !server) {
    return false
  }

  if (pending.phase === 'pushed') {
    return false
  }

  return server.revision === pending.serverRevisionBefore
}

/**
 * Auswahlmöglichkeiten eines Queue-Eintrags. Server-laden ist immer
 * möglich; lokal-hochladen nur, wenn lokale Daten existieren.
 *
 * @param {Object} item Queue-Eintrag
 * @returns {Array<{label: string, value: string}>}
 */
function decisionOptions(item) {
  const options = []

  if (item.serverDoc) {
    options.push({label: t('settings.sync.queue.optionServer'), value: 'server'})
  }

  if (item.localEntries > 0) {
    options.push({label: t('settings.sync.queue.optionLocal'), value: 'local'})
  }

  if (item.kind === 'pendingMerge' && item.canRetry) {
    options.push({label: t('settings.sync.queue.optionRetry'), value: 'retry'})
  }

  return options
}

/**
 * Nach einer Fehlermeldung darf derselbe Eintrag erneut gewählt werden.
 *
 * @param {Object} item Queue-Eintrag
 */
function resetDecisionItem(item) {
  if (item.status === 'error') {
    item.status = 'open'
    item.message = ''
  }
}

/**
 * Öffnet die Queue mit den im Lauf gesammelten offenen Bereichen.
 *
 * @param {Array<Object>} items Offene Bereiche aus applySyncResult
 */
function openDecisionQueue(items) {
  decisionQueue.value = items.map(item => ({
    ...item,
    unit: SYNC_STORES.find(store => store.key === item.storeKey)?.unit ??
      t('settings.sync.entriesUnit'),
    serverEntries: countStoreEntries(
      item.storeKey,
      item.serverDoc?.payload?.data
    ),
    choice: null,
    status: 'open',
    message: ''
  }))
  queueBackupWanted.value = syncBackupAsk.value
  showDecisionQueueDialog.value = true
}

/**
 * Führt die gewählten Queue-Aktionen nacheinander aus. Bewusst EINE
 * tabübergreifende Sperre für den ganzen Block; danach ein Hot-Reload
 * aller lokal veränderten Stores statt eines Full-Reloads.
 */
async function applyDecisionQueue() {
  if (decisionQueueBusy.value) return

  const items = decisionQueue.value.filter(
    item =>
      item.choice &&
      item.status !== 'done' &&
      item.status !== 'busy'
  )

  if (!items.length) return

  decisionQueueBusy.value = true
  syncActivity.value = true

  const revisedKeys = []
  let backupFilename = null

  try {
    if (
      queueBackupWanted.value &&
      items.some(item => item.choice === 'server')
    ) {
      const backup = await downloadFullBackup({suffix: '-presync'})

      backupFilename = backup.filename
    }

    await withSyncLock(async () => {
      for (const item of items) {
        item.status = 'busy'
        item.message = t('settings.sync.queue.running')

        try {
          if (item.choice === 'server') {
            await pullStore(item.storeKey, item.serverDoc, {
              expectedLocalUpdatedAt: item.localUpdatedAt
            })
            pendingMergeStore.clear(item.storeKey)
            revisedKeys.push(item.storeKey)

            item.status = 'done'
            item.message = t('settings.sync.queue.serverApplied', {
              revision: item.serverDoc.revision
            })
            setSyncResultEntry(item.storeKey, {
              status: 'downloaded',
              revisionAfter: item.serverDoc.revision,
              text: item.message
            })
            upsertSyncLogEntry(makeSyncLogEntry(
              {key: item.storeKey, label: item.storeLabel},
              'down',
              item.serverDoc.revision,
              t('settings.sync.logDownloaded', {count: item.serverDoc.revision})
            ))
          } else if (item.choice === 'local') {
            const revision = await pushStore(item.storeKey, {
              expectedRevision: item.serverDoc?.revision ?? 0
            })
            pendingMergeStore.clear(item.storeKey)

            item.status = 'done'
            item.message = t('settings.sync.logUploaded', {count: revision})
            setSyncResultEntry(item.storeKey, {
              status: 'uploaded',
              revisionAfter: revision,
              text: item.message
            })
            upsertSyncLogEntry(makeSyncLogEntry(
              {key: item.storeKey, label: item.storeLabel},
              'up',
              revision,
              t('settings.sync.logUploaded', {count: revision})
            ))
          } else if (item.choice === 'retry') {
            const mergeResult = await mergeAndPush(
              item.storeKey,
              item.serverDoc,
              {expectedLocalUpdatedAt: item.localUpdatedAt}
            )

            if (mergeResult.localChanged) {
              revisedKeys.push(item.storeKey)
            }

            item.status = 'done'
            item.message = mergeResult.adopted
              ? t('settings.sync.status.identicalOnlyRev')
              : t('settings.sync.logMergedUploaded', {count: mergeResult.revision})
            setSyncResultEntry(item.storeKey, {
              status: mergeResult.adopted ? 'unchanged' : 'merged',
              revisionAfter: mergeResult.revision,
              text: item.message
            })
            upsertSyncLogEntry(makeSyncLogEntry(
              {key: item.storeKey, label: item.storeLabel},
              mergeResult.adopted ? 'none' : 'both',
              mergeResult.revision,
              mergeResult.adopted
                ? t('settings.sync.logIdentical', {count: mergeResult.revision})
                : t('settings.sync.logMergedUploaded', {count: mergeResult.revision})
            ))
          }
        } catch (error) {
          console.error(
            `[Sync] ${item.storeLabel} (Queue) fehlgeschlagen:`,
            error
          )

          item.status = 'error'
          item.message = error?.message ?? String(error)
          setSyncResultEntry(item.storeKey, {
            status: 'error',
            text: t('settings.sync.status.failedWith', {message: item.message})
          })
          upsertSyncLogEntry(makeSyncLogEntry(
            {key: item.storeKey, label: item.storeLabel},
            'error',
            null,
            t('settings.sync.status.failedShort')
          ))
        }
      }
    })

    // Einmaliger Hot-Reload statt Seiten-Reload.
    if (revisedKeys.length) {
      await reloadRevisedStores([...new Set(revisedKeys)])
    }

    await refreshSyncStatus()

    const failed = decisionQueue.value.filter(
      item => item.status === 'error'
    ).length

    const decisionTime = new Date().toLocaleTimeString(uiLocale())
    syncLogLine.value = failed
      ? t('settings.sync.manualLineFailed', {time: decisionTime, count: failed})
      : t('settings.sync.manualLineDone', {time: decisionTime})

    if (failed) {
      Notify.create({
        group: 'sync-decision-queue',
        type: 'warning',
        message: t('settings.sync.queue.failedCount', {count: failed}),
        caption: t('settings.sync.queue.failedCaption'),
        position: 'top',
        timeout: 6000,
      })
      return
    }

    showDecisionQueueDialog.value = false

    Notify.create({
      type: 'positive',
      message: t('settings.sync.queue.applied'),
      caption: backupFilename
        ? t('settings.sync.queue.appliedBackup', {filename: backupFilename})
        : t('settings.sync.queue.appliedReloaded'),
      icon: 'done_all',
      position: 'top',
      timeout: 5000,
    })
  } catch (error) {
    showSyncError(
      t('settings.sync.queue.errorTitle'),
      error,
      t('settings.sync.queue.errorFallback')
    )
  } finally {
    decisionQueueBusy.value = false
    syncActivity.value = false
  }
}

// Aufbereitete Zeilen für den Sync-Protokoll-Dialog.
const syncLogDialogEntries = computed(() =>
  syncLogEntries.value.map(entry => ({
    key: entry.key,
    label: entry.label,
    icon: entry.icon,
    iconClass: entry.iconClass,
    count: formatSyncRevision(entry.revision),
    badge: syncStoreBadgeText(entry),
    time: formatSyncTimestamp(entry.at),
    relative: formatSyncRelative(entry.at),
    migration: syncStoreMigrationText(entry),
    action: t('settings.sync.logAction', {text: entry.text}),
    fresh: isFreshSyncEntry(entry),
    latest: isLatestSyncEntry(entry)
  }))
)

// Icons/Farben je Sync-Richtung im Protokoll.
const SYNC_LOG_ICONS = {
  up: {name: 'mdi-cloud-upload', class: 'text-primary'},
  down: {name: 'mdi-cloud-download', class: 'text-info'},
  both: {name: 'mdi-swap-vertical', class: 'text-primary'},
  none: {name: 'mdi-cloud-check', class: 'text-grey-6'},
  attention: {name: 'mdi-alert', class: 'text-warning'},
  error: {name: 'mdi-alert-circle', class: 'text-negative'},
}

// objects

// Primärfarbe: vorerst EINE globale Basis (Light). Dark/Light getrennt ist
// als zweiter Modus im Toggle sichtbar, aber deaktiviert (TODO).
const activeColorPrimary = computed(() => (
  storeConfig.settings.colorPrimaryLight
  // TODO Dark/Light: $q.dark.isActive
  //   ? storeConfig.settings.colorPrimaryDark
  //   : storeConfig.settings.colorPrimaryLight
))

const activePrimaryDefault = computed(() => (
  defaultPrimaryLight()
  // TODO Dark/Light: $q.dark.isActive ? DEFAULT_PRIMARY_DARK : defaultPrimaryLight()
))

const activePrimaryLabel = computed(() => t('settings.menu.primarySingle'))

// Header-Verlauf: aktuelles Preset für den Swatch im Select
const selectedHeaderGradient = computed(
  () => resolveHeaderGradient(storeConfig.settings.headerGradient)
)

/*
 * Direktzugriff im Settings-Menü (statt Select unter „Design"):
 * Chevron koppelt an `headerMode` (ausklappen = normal, einklappen = auto),
 * rechts daneben Website-Vollbild. Der Header-Zustand liegt im Store, damit
 * Scroll-, Pan- und Reveal-Logik dieselbe Quelle nutzen.
 */
const headerVisible = computed(() => layoutHeaderStore.headerVisible)
const isFullscreen = computed(() => storeConfig.fullscreen)

// F11-Hinweis nur auf Plattformen, wo F11 wirklich Vollbild ist.
const showF11Hint = isF11FullscreenPlatform()

// dialogs
const adminClickCount = ref(0)
const showAdminDialog = ref(false)

// Admin-Auth: Session + is_admin + gemeinsames Passwort (RPC).
const adminAccess = ref({
  signedIn: false,
  email: '',
  isAdmin: false,
  error: ''
})
const adminChecking = ref(false)
const adminUnlocked = ref(false)
const adminPassword = ref('')
const adminError = ref('')
const adminBusy = ref(false)
// Menü-Zustand liegt im gemeinsamen Store, damit Questline-Antworten das
// Einstellungen-Menü öffnen können.
const {settingsMenuOpen} = storeToRefs(useStoreUiSurfaces())

// Versionszeile im Fuß des Settings-Menüs (x.x.x.x, Konzept 21.10.2026)
const buildInfoLine = getBuildInfoLine()

// PWA-Update: manuelle Prüfung (Spinner im Settings-Menü)
const pwaChecking = ref(false)

// endregion

// region FUNCTIONS

/**
 * Öffnet das Charakter-Profil. Das Menü wird vorher geschlossen,
 * damit die Seite nicht unter dem offenen Settings-Menü startet.
 */
function openCharacterProfile() {
  settingsMenuOpen.value = false
  $router.push('/profile')
}

/**
 * Öffnet den Freunde-Dialog direkt aus dem Settings-Menü.
 */
function openFriends() {
  settingsMenuOpen.value = false
  friendsDialogOpen.value = true
}

/**
 * Chevron in der Schnellzeile: Header aus-/einklappen.
 *
 * Das Ausblenden ist eine Handlung und gilt in beiden Modi (`normal`,
 * `scroll`) – das Select bestimmt nur, ob Scrollen zusätzlich ausblendet.
 * `hideHeader()`/`revealHeader()` sind dieselben Wege wie der Chevron im
 * Header und „Header anzeigen" im 3-Dots-Menü.
 *
 * Das Settings-Menü bleibt dabei offen: Es hängt per Portal am `<body>`,
 * wird also vom einklappenden Header weder abgeschnitten noch verschoben.
 */
function toggleHeaderVisibility() {
  if (headerVisible.value) {
    layoutHeaderStore.hideHeader()

    return
  }

  layoutHeaderStore.revealHeader(true)
}

/**
 * Website-Vollbild (AppFullscreen), bewusst nicht das
 * Player-Vollbild aus `VideoPlayer.vue`.
 *
 * Ein gemeinsamer Pfad für Button, Header-Menü und F11
 * (`useWebsiteFullscreen.js`): Er blendet den Header synchron mit aus und
 * setzt den Config-Merker `fullscreen`.
 */
async function toggleWebsiteFullscreen() {
  // Menü schließen – der gemeinsame Pfad übernimmt Header + Request.
  settingsMenuOpen.value = false
  await toggleWebsiteFullscreenShared()
}

/**
 * Holt die Ungelesen-Summe für die Header-Badges regelmäßig neu.
 */
function refreshUnreadBadges() {
  if (!unreadPollingEnabled.value) {
    return
  }

  if (document.visibilityState === 'visible' && friendsStore.isLoggedIn) {
    void friendsStore.loadStore()
  }
}

function handleUnreadVisibility() {
  refreshUnreadBadges()
}

/**
 * Challenge direkt aus dem Freunde-Dialog öffnen.
 *
 * @param {Object} friend Freund
 */
function openFriendChallenge(friend) {
  friendsDialogOpen.value = false
  friendChallengeTarget.value = friend
  friendChallengeOpen.value = true
}

/**
 * Chat direkt aus dem Freunde-Dialog öffnen.
 *
 * @param {Object} friend Freund
 */
function openFriendChat(friend) {
  friendChatTarget.value = friend
  friendChatOpen.value = true
}

function handleFriendChallengeSaved() {
  friendChallengeTarget.value = null
  friendsDialogOpen.value = true
}

function handleChallengeGoFriends() {
  friendChallengeTarget.value = null
  friendsDialogOpen.value = true
}

function handleAdminButton() {
  adminClickCount.value++

  if (adminClickCount.value >= 5) {
    showAdminDialog.value = true
    adminClickCount.value = 0
    adminUnlocked.value = false
    adminPassword.value = ''
    adminError.value = ''
    void refreshAdminAccess()
  }
}

async function refreshAdminAccess() {
  adminChecking.value = true

  try {
    adminAccess.value = await getAdminAccessStatus()
  } finally {
    adminChecking.value = false
  }
}

function resetAdminDialog() {
  adminUnlocked.value = false
  adminPassword.value = ''
  adminError.value = ''
  adminBusy.value = false
}

async function submitAdminPassword() {
  if (adminBusy.value || !adminPassword.value) {
    return
  }

  adminBusy.value = true
  adminError.value = ''

  try {
    const result = await verifyAdminPassword(adminPassword.value)

    if (result?.ok) {
      adminUnlocked.value = true
      adminPassword.value = ''

      return
    }

    adminError.value = {
      not_admin: t('settings.admin.errorNotAdmin'),
      not_authenticated: t('settings.admin.errorNotAuthenticated'),
      rate_limited: t('settings.admin.errorRateLimited'),
      not_configured: t('settings.admin.errorNotConfigured'),
      invalid: t('settings.admin.errorInvalid')
    }[result?.reason] ?? t('settings.admin.errorDenied')
  } catch (error) {
    console.error('Admin-Passwortprüfung fehlgeschlagen', error)
    adminError.value = t('settings.admin.errorUnreachable')
  } finally {
    adminBusy.value = false
  }
}

/**
 * PWA-Update: manuelle Prüfung anstoßen. Das Ergebnis kommt
 * asynchron als PWA_CHECK_RESULT_EVENT aus src-pwa/register-sw.js.
 */
function handlePwaCheck() {
  pwaChecking.value = true
  requestPwaUpdateCheck()

  // Sicherheitsnetz: im Dev-Modus (kein Service Worker) oder bei
  // einem verschluckten Ereignis den Spinner wieder ausblenden.
  setTimeout(() => {
    pwaChecking.value = false
  }, 4000)
}

/**
 * Zeigt das Ergebnis der manuellen Update-Prüfung.
 *
 * @param {CustomEvent} event detail.status:
 *   checking | available | downloading | current | unavailable | error
 */
function handlePwaCheckResult(event) {
  const status = event?.detail?.status

  // Eine andere Prüfung läuft bereits: Spinner anlassen.
  if (status === 'checking') {
    pwaChecking.value = true
    return
  }

  pwaChecking.value = false

  if (status === 'available') {
    Notify.create({
      type: 'info',
      message: t('settings.sync.pwa.availableTitle'),
      caption: t('settings.sync.pwa.availableCaption'),
      icon: 'system_update',
      position: 'top',
      timeout: 5000,
    })
    return
  }

  if (status === 'downloading') {
    Notify.create({
      type: 'info',
      message: t('settings.sync.pwa.downloadingTitle'),
      caption: t('settings.sync.pwa.downloadingCaption'),
      icon: 'cloud_download',
      position: 'top',
      timeout: 5000,
    })
    return
  }

  if (status === 'current') {
    Notify.create({
      type: 'positive',
      message: t('settings.sync.pwa.currentTitle'),
      caption: t('settings.sync.pwa.currentCaption'),
      icon: 'done_all',
      position: 'top',
      timeout: 3000,
    })
    return
  }

  if (status === 'unavailable') {
    Notify.create({
      type: 'warning',
      message: t('settings.sync.pwa.unavailableTitle'),
      caption: t('settings.sync.pwa.unavailableCaption'),
      icon: 'info',
      position: 'top',
      timeout: 4000,
    })
    return
  }

  if (status === 'error') {
    Notify.create({
      type: 'negative',
      message: t('settings.sync.pwa.errorTitle'),
      caption: t('settings.sync.pwa.errorCaption'),
      icon: 'error',
      position: 'top',
      timeout: 4000,
    })
  }
}

const publishPrimaryColor = debounce(color => {
  void pushPublicPrimaryColor(color).catch(error => {
    console.warn('Primärfarbe konnte nicht veröffentlicht werden:', error)
  })
}, 500)

/**
 * Primärfarbe des aktiven Modus setzen/anwenden.
 * @param color
 */
function updateActivePrimary(color) {
  // Vorerst immer die Light-Primärfarbe als globale Basis.
  storeConfig.settings.colorPrimaryLight = color
  // TODO Dark/Light: const field = $q.dark.isActive ? 'colorPrimaryDark' : 'colorPrimaryLight'
  storeConfig.applyColors()
  publishPrimaryColor(color)
}

function resetActivePrimary() {
  storeConfig.settings.colorPrimaryLight = activePrimaryDefault.value
  // TODO Dark/Light: Feld je aktivem Modus wählen.
  storeConfig.applyColors()
  publishPrimaryColor(activePrimaryDefault.value)
}

/**
 * RESETS RLG SETTINGS OR PAGE DATA
 *
 * Keys laufen über die Storage-Registry – neu registrierte Keys
 * werden automatisch berücksichtigt. Die Device-ID (hgc-device-id)
 * liegt bewusst außerhalb der Registry und bleibt erhalten:
 * sie ist keine Nutzerdaten.
 *
 * @param resetSettings
 * @param resetPage
 */
async function reset(resetSettings = false, resetPage = false) {
  if (resetSettings) {
    await storageService.remove(STORAGE_KEYS.config)
    await storageService.remove(STORAGE_KEYS.rlgSettings)
  }


  if (resetPage) {
    // Alles löschen, außer den Settings-Bereichen.
    const keepKeys = [
      STORAGE_KEYS.config,
      STORAGE_KEYS.rlgSettings,
      STORAGE_KEYS.skilltreeSettings,
      // Weitere Settings-Keys hier ergänzen
    ]

    for (const key of Object.values(STORAGE_KEYS)) {
      if (!keepKeys.includes(key)) {
        await storageService.remove(key)
      }
    }

    // Ein Daten-Reset macht offene Merge-Marker ungültig.
    pendingMergeStore.clearAll()
  }


  $router.go(0)
}

// endregion

// region FUNCTIONS - LOCAL AUTO-BACKUP

/**
 * Stellt sicher, dass ein Backup-Ordner verbunden ist:
 * - bereits verbunden → direkt verwenden
 * - Handle vorhanden → Permission anfragen, bei Bedarf neu wählen
 * - kein Handle → normaler Directory-Picker; der gewählte Ordner wird
 *   als Backup-Ordner gespeichert (auch aus Full-Backup/Import heraus).
 */
async function ensureBackupFolder({forcePick = false} = {}) {
  if (!localAccessStore.supported) {
    return false
  }

  if (localAccessStore.backupConnected && !forcePick) {
    return true
  }

  const force = forcePick ||
    localAccessStore.staleFor('backup') ||
    localAccessStore.permissionFor('backup') === 'denied'

  let ok = await localAccessStore.connect('backup', {forcePick: force})

  if (
    !ok &&
    !force &&
    localAccessStore.backupHandle &&
    localAccessStore.permissionFor('backup') !== 'granted'
  ) {
    // Schreibrecht verweigert/abgelaufen: Ordner neu wählen lassen.
    ok = await localAccessStore.connect('backup', {forcePick: true})
  }

  return Boolean(ok && localAccessStore.backupConnected)
}

async function handleBackupFolderConnect() {
  const forcePick = localAccessStore.backupConnected ||
    localAccessStore.staleFor('backup') ||
    localAccessStore.permissionFor('backup') === 'denied'

  const ok = await ensureBackupFolder({forcePick})

  if (ok && storeConfig.settings.localAutoBackupEnabled === true) {
    void localBackup.runBackup()
  }
}

async function enableLocalAutoBackup(value) {
  if (value && localAccessStore.supported && !localAccessStore.backupConnected) {
    const ok = await ensureBackupFolder()

    if (!ok) {
      // Kein Ordner gewählt → Auto-Backup bleibt aus.
      storeConfig.settings.localAutoBackupEnabled = false
      await storeConfig.saveStore?.()
      return
    }
  }

  await localBackup.setEnabled(value)
}

async function ensureLocalBackupFolderReady() {
  if (!localAccessStore.supported) {
    return false
  }

  if (localAccessStore.backupConnected) {
    return true
  }

  return ensureBackupFolder()
}

async function handleLocalBackupRun() {
  if (!await ensureLocalBackupFolderReady()) {
    return
  }

  await localBackup.runBackup({manual: true})
}

async function handleLocalFileSyncRun() {
  if (!await ensureLocalBackupFolderReady()) {
    return
  }

  await localFileSync.runSync({manual: true})
}

// endregion

// region FUNCTIONS - FULL BACKUP (V0.2)

/**
 * Öffnet den Datei-Dialog für das Einspielen eines Backups.
 * Der sichtbare Button bleibt kompakt; das eigentliche QFile ist
 * versteckt und übernimmt Auswahl + Validierung.
 */
async function openBackupFilePicker() {
  if (await ensureLocalBackupFolderReady()) {
    const directory = localAccessStore.handleFor('backup')

    try {
        const handles = await fileSystemService.pickFile({
          id: 'hgc-backup-import',
          multiple: false,
          startIn: directory,
          types: [{
            description: 'HGC Backup',
            accept: {'application/json': ['.json']}
          }]
        })
        const handle = Array.isArray(handles) ? handles[0] : handles

        if (!handle) {
          return
        }

      const file = await handle.getFile()
      await handleFullBackupImport(file)
      return
    } catch (error) {
      if (error?.name === 'AbortError') {
        return
      }

      console.warn(
        '[Backup] FSA-Dateipicker fehlgeschlagen – Fallback Datei-Dialog:',
        error
      )
    }
  }

  fullBackupFileInput.value?.pickFiles()
}

async function handleFullBackupExport() {
  try {
    // Backup-Ordner hat Vorrang; ohne Auswahl wird der per Picker gewählte
    // Ordner als Backup-Ordner verbunden und direkt dorthin gesichert.
    if (await ensureLocalBackupFolderReady()) {
      const directory = localAccessStore.handleFor('backup')
      const { backup, filename } = await saveFullBackupToDirectory(directory)

      Notify.create({
        type: 'positive',
        message: t('settings.sync.backupExport.savedTitle'),
        caption: t('settings.sync.backupExport.savedCaption', {
          count: Object.keys(backup.stores).length,
          filename
        }),
        icon: 'check_circle',
        position: 'top',
        timeout: 3000,
      })
      return
    }

    // Kein FSA/Ordner verfügbar → bewährter Browser-Download.
    const { backup } = await downloadFullBackup()

    Notify.create({
      type: 'positive',
      message: t('settings.sync.backupExport.downloadedTitle'),
      caption: t('settings.sync.backupExport.downloadedCaption', {
        count: Object.keys(backup.stores).length
      }),
      icon: 'check_circle',
      position: 'top',
      timeout: 3000,
    })
  } catch (error) {
    Dialog.create({
      title: t('settings.sync.backupExport.failedTitle'),
      message: error instanceof Error
        ? error.message
        : t('settings.sync.backupExport.failedFallback'),
      ok: { label: t('global.label.close'), flat: true },
    })
  }
}

async function createPreImportSafetyBackup(suffix = '-preimport') {
  if (localAccessStore.backupConnected) {
    try {
      const directory = localAccessStore.handleFor('backup')
      const result = await saveFullBackupToDirectory(directory, {suffix})

      return {...result, savedToFolder: true}
    } catch (error) {
      console.warn(
        '[Backup] Preimport-Sicherung im Backup-Ordner fehlgeschlagen – Fallback Download:',
        error
      )
    }
  }

  return downloadFullBackup({suffix})
}

async function handleFullBackupImport(file) {
  if (!file) return

  let backup

  try {
    backup = await readFullBackupFile(file)
  } catch (error) {
    Dialog.create({
      title: t('settings.sync.backupImport.invalidTitle'),
      message: error instanceof Error
        ? error.message
        : t('settings.sync.backupImport.invalidFallback'),
      ok: { label: t('global.label.close'), flat: true },
    })

    fullBackupFile.value = null
    return
  }

  Dialog.create({
    title: t('settings.sync.backupImport.confirmTitle'),
    message: t('settings.sync.backupImport.confirmMessage', {
      date: new Date(backup.exportedAt).toLocaleString(),
      count: Object.keys(backup.stores).length
    }),
    cancel: { label: t('global.label.cancel'), flat: true },
    ok: { label: t('settings.sync.backupImport.saveAndReplace'), color: 'negative' },
    persistent: true,
  }).onCancel(() => {
    fullBackupFile.value = null
  }).onOk(async () => {
    if (fullBackupImporting.value) return

    fullBackupImporting.value = true

    try {
      // Sicherheitsnetz: aktueller Stand geht als eigene Datei raus,
      // BEVOR irgendetwas überschrieben wird (Bevorzugt Backup-Ordner,
      // sonst Browser-Download).
      const { filename, savedToFolder } = await createPreImportSafetyBackup(
        '-preimport'
      )

      // Auf dem Handy landet der Download unsichtbar in Downloads –
      // dort gibt es vor dem Weitermachen eine sichtbare Rückfrage.
      // Am PC zeigt der Browser den Download ohnehin an.
      if ($q.platform.is.mobile && !savedToFolder) {
        const proceed = await new Promise((resolve) => {
          Dialog.create({
            title: t('settings.sync.backupImport.safetyStartedTitle'),
            message: t('settings.sync.backupImport.safetyStartedMessage', {filename}),
            cancel: { label: t('global.label.cancel'), flat: true },
            ok: { label: t('settings.sync.backupImport.continueImport'), color: 'negative' },
            persistent: true,
          })
            .onOk(() => resolve(true))
            .onCancel(() => resolve(false))
        })

        if (!proceed) {
          Notify.create({
            type: 'info',
            message: t('settings.sync.backupImport.cancelled'),
            icon: 'info',
            position: 'top',
            timeout: 2500,
          })
          return
        }
      }

      const result = await importFullBackup(file)

      settingsMenuOpen.value = false

      Dialog.create({
        title: t('settings.sync.backupImport.importedTitle'),
        message:
          t('settings.sync.backupImport.importedCount', {
            count: result.importedKeys.length
          }) +
          (result.removedKeys.length > 0
            ? t('settings.sync.backupImport.removedSuffix', {
              count: result.removedKeys.length
            })
            : t('settings.sync.backupImport.removedNone')) +
          t('settings.sync.backupImport.previousState', {filename}) +
          t('settings.sync.backupImport.restarting'),
        ok: { label: t('settings.sync.backupImport.restart') },
        persistent: true,
      }).onOk(() => {
        $router.go(0)
      })
    } catch (error) {
      Dialog.create({
        title: t('settings.sync.backupImport.failedTitle'),
        message: error instanceof Error
          ? error.message
          : t('settings.sync.backupImport.failedFallback'),
        ok: { label: t('global.label.close'), flat: true },
      })
    } finally {
      fullBackupImporting.value = false
      fullBackupFile.value = null
    }
  })
}

// endregion

// region FUNCTIONS - CLOUD SYNC (V0.4)

/**
 * Baut einen Protokoll-Eintrag für das Sync-Log. Die UI rendert
 * daraus Icon, Bereichsname und Klartext (Richtung + Zählstand).
 *
 * @param {{key: string, label: string}} store Sync-Bereich
 * @param {'up'|'down'|'both'|'none'|'attention'|'error'} action
 * @param {number|null} revision Server-Zählstand
 * @param {string} text Kurztext
 * @param {number|null} [at] Zeitpunkt (Default: jetzt)
 * @returns {Object} Log-Eintrag
 */
function makeSyncLogEntry(store, action, revision, text, at = Date.now()) {
  const icon = SYNC_LOG_ICONS[action] ?? SYNC_LOG_ICONS.none

  return {
    key: store.key,
    label: store.label,
    action,
    revision: revision ?? null,
    at: at ?? null,
    text,
    icon: icon.name,
    iconClass: icon.class,
  }
}

/**
 * Ersetzt den Eintrag eines Bereichs (gleicher key) oder hängt ihn
 * an. So bleibt das Protokoll live, ohne pro Lauf zu wachsen.
 *
 * @param {Object} entry Eintrag aus makeSyncLogEntry
 */
function upsertSyncLogEntry(entry) {
  const index = syncLogEntries.value.findIndex(
    item => item.key === entry.key
  )

  const next = syncLogEntries.value.slice()

  if (index >= 0) {
    next[index] = {...next[index], ...entry}
  } else {
    next.push(entry)
  }

  syncLogEntries.value = next
}

/**
 * Formatiert den gespeicherten Sync-Stand kompakt für das Protokoll.
 * Die ausführliche Merge-Zusammenfassung bleibt im Merge-Dialog; hier
 * zählt nur Richtung + Zählstand.
 *
 * @param {string|null} summary lastSyncSummary
 * @param {number|null} revision lastSyncedRevision
 * @returns {string} Kurztext
 */
function formatPersistedSyncText(summary, revision) {
  const text = String(summary ?? '')
  const count = revision ?? '–'

  if (text.startsWith('Hochgeladen')) {
    return t('settings.sync.logUploaded', {count})
  }

  if (text.startsWith('Runtergeladen')) {
    return t('settings.sync.logDownloaded', {count})
  }

  if (text.startsWith('Zusammengeführt')) {
    return t('settings.sync.logMerged', {count})
  }

  if (text.startsWith('Inhalte identisch')) {
    return t('settings.sync.logIdentical', {count})
  }

  return revision !== null
    ? t('settings.sync.logRevision', {count})
    : t('settings.sync.logNever')
}

/**
 * Hover-Tooltip je Protokoll-Zeile: Migrationsversion der Hülle und –
 * falls der Store ein eigenes Datenmodell trägt (Skilltrees) – dessen
 * Version. So ist nach der Migration direkt sichtbar, ob der neue
 * Stand (z. B. Skilltree-Datenmodell 3) bereits gespeichert ist.
 *
 * @param {Object} entry Protokoll-Eintrag
 * @returns {string}
 */
function syncStoreMigrationText(entry) {
  const meta = syncStoreMeta.value[entry.key]

  if (!meta) {
    return t('settings.sync.logMigrationUnknown')
  }

  const parts = [
    t('settings.sync.logMigration', {version: meta.schemaVersion})
  ]

  if (meta.dataVersion !== null) {
    parts.push(t('settings.sync.logDataVersion', {
      version: meta.dataVersion
    }))
  }

  return parts.join(' · ')
}

/**
 * Kompakte Marke in der Protokoll-Zeile: Hülle, bei eigenem
 * Datenmodell zusätzlich dessen Version (Skilltrees: `5·3`).
 *
 * @param {Object} entry Protokoll-Eintrag
 * @returns {string}
 */
function syncStoreBadgeText(entry) {
  const meta = syncStoreMeta.value[entry.key]

  if (!meta) {
    return '–'
  }

  return meta.dataVersion !== null
    ? `${meta.schemaVersion}·${meta.dataVersion}`
    : String(meta.schemaVersion)
}

/**
 * Leitet aus der gespeicherten Sync-Zusammenfassung die Richtung
 * für das Icon ab.
 *
 * @param {string|null|undefined} summary lastSyncSummary
 * @returns {'up'|'down'|'both'|'none'}
 */
function classifySyncSummary(summary) {
  const text = String(summary ?? '')

  if (text.startsWith('Hochgeladen')) return 'up'
  if (text.startsWith('Runtergeladen')) return 'down'
  if (text.startsWith('Zusammengeführt')) return 'both'

  return 'none'
}

/**
 * Aktualisiert Anmelde-Status und das Sync-Protokoll aus den
 * gespeicherten Sync-Hüllen (nur lesen). Wird beim Öffnen der
 * Cloud-Sektion aufgerufen; ein laufender Auto-/Manuell-Lauf
 * überschreibt die Einträge anschließend live.
 */
async function refreshSyncStatus() {
  try {
    syncUserEmail.value = await getSessionEmail()

    if (!syncUserEmail.value) {
      syncLogEntries.value = []
      syncStoreMeta.value = {}
      syncLogLine.value = ''
      return
    }

    const entries = []
    const storeMeta = {}
    let latest = 0

    for (const store of SYNC_STORES) {
      const info = await storageService.getSyncInfo(store.key)
      const meta = await storageService.getStoreMeta(store.key)
      const revision = info?.lastSyncedRevision ?? null
      const summary = info?.lastSyncSummary ?? null
      const pending = pendingMergeStore.get(store.key)

      if (meta) {
        storeMeta[store.key] = meta
      }

      if (pending) {
        entries.push(makeSyncLogEntry(
          store,
          'attention',
          revision,
          t('settings.sync.logPending'),
          pending.startedAt ?? info?.lastSyncedAt ?? null
        ))
      } else {
        entries.push(makeSyncLogEntry(
          store,
          classifySyncSummary(summary),
          revision,
          formatPersistedSyncText(summary, revision),
          info?.lastSyncedAt ?? null
        ))
      }

      if (info?.lastSyncedAt) {
        latest = Math.max(latest, info.lastSyncedAt)
      }
    }

    syncLogEntries.value = entries
    syncStoreMeta.value = storeMeta

    // Live-Zeile eines Laufs nicht überschreiben; nur beim ersten
    // Öffnen (oder nach Reload) den letzten Stand zeigen.
    if (!syncLogLine.value && latest) {
      syncLogLine.value = t('settings.sync.last', {
        time: new Date(latest).toLocaleString(uiLocale(), {
          dateStyle: 'short',
          timeStyle: 'short'
        })
      })
    }
  } catch {
    // Statuszeile ist reine Anzeige – Fehler bleiben ohne Folgen.
  }
}

/**
 * Zeigt einen Fehlerdialog mit Nutzer-Text UND loggt die
 * vollständige Fehlerkette (cause) in die Konsole – damit bei
 * Serverproblemen der technische Grund sichtbar bleibt.
 *
 * @param {string} title Dialogtitel
 * @param {*} error Gefangener Fehler
 * @param {string} fallback Text, wenn kein Error-Objekt vorliegt
 */
function showSyncError(title, error, fallback) {
  console.error(`${title}:`, error)

  const message = error instanceof Error ? error.message : fallback
  const technical = error?.cause?.message ?? null

  Dialog.create({
    title,
    message: technical
      ? t('settings.sync.status.technicalReason', {message, technical})
      : message,
    ok: {label: t('global.label.close'), flat: true},
  })
}

async function handleSyncLogin() {
  const email = syncEmail.value.trim().toLowerCase()
  const password = syncPassword.value

  if (!email || !password) {
    Dialog.create({
      title: t('settings.account.loginTitle'),
      message: t('settings.account.missing'),
      ok: {label: t('global.label.close'), flat: true},
    })
    return
  }

  if (syncBusy.value) return

  syncBusy.value = true

  try {
    await signInOrSignUp(email, password)

    syncEmail.value = email
    syncPassword.value = ''

    await refreshSyncStatus()

    showAccountDialog.value = false

    if (showAdminDialog.value) {
      await refreshAdminAccess()
    }

    Notify.create({
      type: 'positive',
      message: t('settings.account.signedIn'),
      icon: 'check_circle',
      position: 'top',
      timeout: 2500,
    })
  } catch (error) {
    showSyncError(
      t('settings.account.failed'),
      error,
      t('settings.account.unknownError')
    )
  } finally {
    syncBusy.value = false
  }
}

async function handleSyncLogout() {
  // Auto-Sync zuerst stoppen – ohne Sitzung läuft nichts mehr.
  autoSync.stop()
  syncAuto.value = false

  await signOut()
  await refreshSyncStatus()

  showAccountDialog.value = false

  Notify.create({
    type: 'info',
    message: t('settings.account.signedOut'),
    icon: 'info',
    position: 'top',
    timeout: 2500,
  })
}

/**
 * Auto-Sync-Status aus dem Service in die UI spiegeln. Bei einem
 * beendeten Lauf werden die Statuszeilen aktualisiert (stiller Lauf
 * hat die Metadaten der Bereiche verändert).
 *
 * V0.5++: hat ein stiller Lauf lokal etwas ersetzt (Pull/Merge),
 * werden die betroffenen In-Memory-Stores nachgeladen – der Nutzer
 * sieht die Änderung OHNE manuellen Reload. Offene Ansichten, die
 * ihre Kopie nicht vom Store beziehen, aktualisieren sich weiter
 * erst beim nächsten Öffnen (bewusst kein harter Neustart wie beim
 * manuellen Sync, der würde mitten im Arbeiten unterbrechen).
 *
 * @param {Object} info Status-Objekt aus autoSync
 */
function handleAutoSyncState(info) {
  syncAutoRunning.value = Boolean(info?.started) && !info?.finished &&
    !info?.failed

  if (info?.started) {
    syncLogRunAt.value = Date.now()
    syncLogLine.value = t('settings.sync.autoRunning')
  }

  if (info?.skipped === 'no-session') {
    syncLogLine.value = t('settings.sync.autoPaused')
  }

  if (info?.finished) {
    syncAutoRunning.value = false

    const result = info.result ?? {}
    const failures = result.failures ?? []
    const needsAttention = result.needsAttention ?? []
    const time = new Date().toLocaleTimeString(uiLocale())

    // Kurzzeile: zeigt, DASS der Auto-Sync lebt und wann er zuletzt
    // lief – die eigentliche Prüfhilfe beim Test.
    syncLogLine.value = failures.length
      ? t('settings.sync.autoFailedAreas', {time, count: failures.length})
      : result.revised
        ? t('settings.sync.autoApplied', {time})
        : t('settings.sync.autoChecked', {time})

    // Live-Protokoll: ein Eintrag je Bereich (hoch/runter + Zählstand).
    if (Array.isArray(result.entries)) {
      for (const entry of result.entries) {
        upsertSyncLogEntry(makeSyncLogEntry(
          entry,
          entry.action,
          entry.revision,
          entry.text
        ))
      }
    }

    if (failures.length) {
      // Gebündelt statt pro Store; Quasar ersetzt dieselbe Gruppe,
      // damit wiederholte Läufe nicht den Bildschirm zupflastern.
      Notify.create({
        group: 'auto-sync-store-error',
        type: 'warning',
        message: t('settings.sync.autoFailedStores', {count: failures.length}),
        caption: failures.map(failure => failure.label).join(', '),
        position: 'top',
        timeout: 5000,
      })
    }

    if (needsAttention.length) {
      // Bootstrap/Conflict/unterbrochener Merge: braucht eine
      // Nutzerentscheidung. Der stille Lauf hat nichts überschrieben.
      Notify.create({
        group: 'auto-sync-attention',
        type: 'warning',
        message: t('settings.sync.autoNeedsAttention', {
          count: needsAttention.length
        }),
        caption: t('settings.sync.autoNeedsAttentionCaption', {
          labels: needsAttention.join(', ')
        }),
        icon: 'sync_problem',
        position: 'top',
        timeout: 6000,
      })
    }

    if (result.revised) {
      void reloadRevisedStores(result.revisedKeys ?? [])
    }
  }

  if (info?.failed) {
    syncAutoRunning.value = false
    syncLogLine.value = t('settings.sync.autoFailed')
  }
}

/**
 * Lädt die In-Memory-Stores nach, die ein stiller Lauf verändert hat.
 * Deckt alle Sync-Bereiche ab – alle haben loadStore(), das die
 * Daten nur aus localStorage liest (kein Netzwerk).
 *
 * @param {string[]} keys Betroffene Store-Keys (STORAGE_KEYS)
 */
async function reloadRevisedStores(keys) {
  const reloads = {
    [STORAGE_KEYS.workouts]: () => workoutsStore.loadStore(),
    [STORAGE_KEYS.workoutStatistics]: () => workoutStatisticsStore.loadStore(),
    [STORAGE_KEYS.questStatistics]: () => questStatisticsStore.loadStore(),
    [STORAGE_KEYS.sleep]: () => sleepStore.loadStore(),
    [STORAGE_KEYS.rlgPage]: () => rlgPagesStore.loadStore(),
    [STORAGE_KEYS.rlgPages]: () => rlgPagesStore.loadStore(),
    [STORAGE_KEYS.dailiesPage]: () => dailiesPageStore.loadStore(),
    [STORAGE_KEYS.rlgSettings]: () => rlgSettingsStore.loadStore(),
    [STORAGE_KEYS.nutrition]: () => nutritionStore.loadStore(),
    [STORAGE_KEYS.statisticsGoals]: () => statisticsGoalsStore.loadStore(),
    [STORAGE_KEYS.skilltrees]: () => skillTreeStore.loadStore(),
    [STORAGE_KEYS.skilltreeSettings]: () => skillTreeSettingsStore.loadStore(),
    [STORAGE_KEYS.sources]: () => sourcesStore.loadStore(),
    [STORAGE_KEYS.fileLinks]: () => fileLinksStore.reloadStore(),
  }

  for (const key of keys) {
    const reload = reloads[key]

    if (!reload) continue

    try {
      await reload()
    } catch (error) {
      console.error('Store-Nachladen nach Auto-Sync fehlgeschlagen:', error)
    }
  }
}

/**
 * Einmalige Meldung nach einem STILLEN Merge: er verändert Daten,
 * das soll der Nutzer wissen (die Statuszeile zeigt sonst nichts
 * Aufdringliches).
 *
 * @param {Object} result Ergebnis aus runSilentSync
 */
function handleAutoSyncMerged(result) {
  const labels = result.merged.map(entry => entry.label).join(', ')

  Notify.create({
    type: 'info',
    message: t('settings.sync.autoMerged'),
    caption: t('settings.sync.autoMergedCaption', {labels}),
    icon: 'merge_type',
    position: 'top',
    timeout: 4000,
  })
}

/**
 * Der eine Sync-Knopf (V0.5.1): bewertet ALLE Sync-Bereiche
 * (Workout-Statistiken, RLG-Seite, RLG-Einstellungen) und führt
 * je Bereich die sichere Aktion aus. Es gibt keinen Pfad, auf dem
 * Daten still überschrieben werden.
 *
 * Ablauf bewusst dreistufig:
 * 1. BEWERTEN (nur lesen) – alle Bereiche werden eingeteilt.
 * 2. AUSFÜHREN – automatische Aktionen laufen sofort; lokal
 *    veränderte Stores werden direkt hot-reloaded.
 * 3. ENTSCHEIDEN – alle offenen Bereiche landen in EINER Queue;
 *    danach ein weiterer Hot-Reload. Kein Seiten-Reload nötig.
 */
async function handleSyncRun() {
  if (syncBusy.value) return

  syncBusy.value = true
  syncActivity.value = true
  syncLogRunAt.value = Date.now()
  syncLogLine.value = t('settings.sync.manualRunning')

  // Ergebnisdialog: live pro Bereich Server-/Lokal-Zählstand + Aktion.
  syncResultEntries.value = createSyncResultEntries()
  showSyncResultDialog.value = true

  try {
    const run = createSyncRun()

    // Tabübergreifende Sperre: kein zweiter Tab darf parallel mergen.
    await withSyncLock(async () => {
      for (const store of SYNC_STORES) {
        try {
          const result = await evaluateSync(store.key)

          await applySyncResult(run, store, result)
        } catch (error) {
          // Ein Bereich darf die übrigen nicht blockieren.
          console.error(`[Sync] ${store.label} fehlgeschlagen:`, error)

          run.errors.push({
            label: store.label,
            message: error?.message ?? String(error)
          })
          run.lines.push(t('settings.sync.status.syncLineFailed', {label: store.label}))

          setSyncResultEntry(store.key, {
            status: 'error',
            text: t('settings.sync.status.failedWith', {
              message: error?.message ?? String(error)
            })
          })

          upsertSyncLogEntry(makeSyncLogEntry(
            store,
            'error',
            null,
            t('settings.sync.status.failedShort')
          ))
        }
      }
    })

    // Automatisch übernommene Stände sofort in die In-Memory-Stores
    // spiegeln – statt die Seite neu zu laden.
    if (run.revisedKeys.length) {
      await reloadRevisedStores([...new Set(run.revisedKeys)])
    }

    finishSyncRun(run)

    // Alle offenen Bereiche in EINEM Dialog entscheiden.
    if (run.manualItems.length) {
      openDecisionQueue(run.manualItems)
    }
  } catch (error) {
    showSyncError(
      t('settings.sync.syncFailedTitle'),
      error,
      t('settings.sync.syncFailedFallback')
    )
  } finally {
    syncActivity.value = false
    syncBusy.value = false
  }
}

/**
 * Sammelbehälter eines Sync-Durchlaufs über alle Bereiche: merkt
 * sich die Ergebnisse in Klartext und ob am Ende ein Neustart nötig
 * ist (irgendwo wurde lokal etwas ersetzt/zusammengeführt).
 *
 * @returns {Object} Lauf-Objekt
 */
function createSyncRun() {
  return {
    lines: [],        // Klartext-Zeilen für die Zusammenfassung
    merged: [],       // Bereiche mit Dreier-Merge (für den Bericht)
    errors: [],       // Bereiche, die in diesem Lauf fehlgeschlagen sind
    revisedKeys: [],  // lokal veränderte Stores (für den Hot-Reload)
    manualItems: [],  // offene Bereiche für die Entscheidungs-Queue
    restartNeeded: false, // mind. ein Bereich hat lokal Daten geändert
    manual: 0,        // Bereiche, die eine Entscheidung brauchen
    any: false        // überhaupt etwas passiert?
  }
}

/**
 * Führt die Aktion EINES Bereichs aus und schreibt das Ergebnis in
 * den Lauf. Automatische Aktionen (push/pull/merge/uptodate) laufen
 * sofort; bootstrap/conflict/pendingMerge werden für die gemeinsame
 * Entscheidungs-Queue gesammelt und nur gezählt.
 *
 * @param {Object} run Lauf-Objekt aus createSyncRun
 * @param {{key: string, label: string}} store Sync-Eintrag
 * @param {Object} result Ergebnis aus evaluateSync
 */
async function applySyncResult(run, store, result) {
  setSyncResultEntry(store.key, {
    serverBefore: result.server?.revision ?? null,
    serverEntriesBefore: countStoreEntries(
      store.key,
      result.server?.payload?.data
    ),
    localBefore: result.localEntries ?? null,
    status: 'pending',
    text: t('settings.sync.status.processing')
  })

  switch (result.action) {
    case 'uptodate': {
      const revision = result.revision ?? null

      run.any = true
      run.lines.push(
        revision === null
          ? t('settings.sync.status.syncLineNoData', {label: store.label})
          : t('settings.sync.status.syncLineCurrent', {label: store.label, revision})
      )
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'none',
        revision,
        revision === null
          ? t('settings.sync.logNothing')
          : t('settings.sync.logCurrent', {count: revision})
      ))
      setSyncResultEntry(store.key, {
        status: 'unchanged',
        revisionAfter: revision,
        text: revision === null
          ? t('settings.sync.status.noData')
          : t('settings.sync.status.currentShort')
      })

      // Altbestand ohne Konto-ID: jetzt dem aktuellen Konto zuordnen,
      // damit der Account-Guard beim nächsten Wechsel greift.
      await stampSyncAccount(store.key)
      break
    }

    case 'push': {
      const revision = await pushStore(store.key, {
        expectedRevision: result.server?.revision ?? 0
      })

      run.any = true
      run.lines.push(t('settings.sync.status.syncLineUploaded', {
        label: store.label,
        revision
      }))
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'up',
        revision,
        t('settings.sync.logUploaded', {count: revision})
      ))
      setSyncResultEntry(store.key, {
        status: 'uploaded',
        revisionAfter: revision,
        text: t('settings.sync.logUploaded', {count: revision})
      })
      break
    }

    case 'pull': {
      await pullStore(store.key, result.server, {
        expectedLocalUpdatedAt: result.localUpdatedAt
      })

      const revision = result.server.revision

      run.any = true
      run.restartNeeded = true
      run.revisedKeys.push(store.key)
      run.lines.push(t('settings.sync.status.syncLineServerApplied', {label: store.label}))
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'down',
        revision,
        t('settings.sync.logDownloaded', {count: revision})
      ))
      setSyncResultEntry(store.key, {
        status: 'downloaded',
        revisionAfter: revision,
        text: t('settings.sync.logDownloaded', {count: revision})
      })
      break
    }

    case 'merge': {
      const mergeResult = await mergeAndPush(
        store.key,
        result.server,
        {expectedLocalUpdatedAt: result.localUpdatedAt}
      )

      run.any = true
      run.merged.push({store, mergeResult})

      if (mergeResult.localChanged) {
        run.restartNeeded = true
        run.revisedKeys.push(store.key)
      }

      run.lines.push(
        `${store.label}: ` +
        (mergeResult.adopted
          ? t('settings.sync.status.identicalComma')
          : t('settings.sync.status.mergedUploaded'))
      )
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        mergeResult.adopted ? 'none' : 'both',
        mergeResult.revision,
        mergeResult.adopted
          ? t('settings.sync.logIdentical', {count: mergeResult.revision})
          : t('settings.sync.logMergedUploaded', {count: mergeResult.revision})
      ))
      setSyncResultEntry(store.key, {
        status: mergeResult.adopted ? 'unchanged' : 'merged',
        revisionAfter: mergeResult.revision,
        text: mergeResult.adopted
          ? t('settings.sync.status.identicalOnlyRev')
          : t('settings.sync.logMergedUploaded', {count: mergeResult.revision})
      })
      break
    }

    case 'accountChanged':
      run.any = true
      run.manual++
      run.manualItems.push({
        storeKey: store.key,
        storeLabel: store.label,
        kind: 'accountChanged',
        serverDoc: result.server,
        localEntries: result.localEntries ?? 0,
        localUpdatedAt: result.localUpdatedAt ?? null,
        hint: t('settings.sync.status.hintAccountChanged')
      })
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'attention',
        result.server?.revision ?? null,
        t('settings.sync.status.logAccountChanged')
      ))
      setSyncResultEntry(store.key, {
        status: 'waiting',
        text: t('settings.sync.status.statusAccountChanged')
      })
      break

    case 'pendingMerge':
      run.any = true
      run.manual++
      run.manualItems.push({
        storeKey: store.key,
        storeLabel: store.label,
        kind: 'pendingMerge',
        serverDoc: result.server,
        pendingMerge: result.pendingMerge,
        localEntries: result.localEntries ?? 0,
        localUpdatedAt: result.localUpdatedAt ?? null,
        canRetry: canRetryPendingMerge(result.pendingMerge, result.server),
        hint: t('settings.sync.status.hintPendingMerge')
      })
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'attention',
        result.server?.revision ?? null,
        t('settings.sync.status.logPendingMerge')
      ))
      setSyncResultEntry(store.key, {
        status: 'waiting',
        text: t('settings.sync.status.statusPendingMerge')
      })
      break

    case 'bootstrap':
      run.any = true
      run.manual++
      run.manualItems.push({
        storeKey: store.key,
        storeLabel: store.label,
        kind: 'bootstrap',
        serverDoc: result.server,
        localEntries: result.localEntries ?? 0,
        localUpdatedAt: result.localUpdatedAt ?? null,
        hint: t('settings.sync.status.hintBootstrap')
      })
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'attention',
        result.server.revision,
        t('settings.sync.logWaiting')
      ))
      setSyncResultEntry(store.key, {
        status: 'waiting',
        text: t('settings.sync.status.statusBootstrap')
      })
      break

    case 'conflict':
      run.any = true
      run.manual++
      run.manualItems.push({
        storeKey: store.key,
        storeLabel: store.label,
        kind: 'conflict',
        serverDoc: result.server,
        localEntries: result.localEntries ?? 0,
        localUpdatedAt: result.localUpdatedAt ?? null,
        hint: t('settings.sync.status.hintConflict')
      })
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'attention',
        result.server?.revision ?? null,
        t('settings.sync.logWaiting')
      ))
      setSyncResultEntry(store.key, {
        status: 'waiting',
        text: t('settings.sync.status.statusConflict')
      })
      break
  }
}

/**
 * Eine Zusammenfassung am Ende statt einer Meldung je Bereich.
 * - Nur ein Bereich & nur "aktuell"/nichts: kurze Notify (wie V0.4).
 * - Merge-Bericht(e): eigener Dialog mit Neustart (V0.5-Logik).
 * - Sonst: Notify mit allen Zeilen als caption.
 *
 * @param {Object} run Lauf-Objekt aus createSyncRun
 */
function finishSyncRun(run) {
  const time = new Date().toLocaleTimeString('de-DE')

  // Bereiche, die nach einem offenen Dialog nicht mehr geprüft wurden,
  // klar als "nicht geprüft" markieren (kein stiller pending-Zustand).
  syncResultEntries.value = syncResultEntries.value.map(entry => {
    if (entry.status !== 'pending') {
      return entry
    }

    return {
      ...entry,
      text: t('settings.sync.entryNotChecked')
    }
  })

  // Live-Zeile: was ist in diesem manuellen Lauf passiert?
  if (run.errors.length > 0) {
    syncLogLine.value = t('settings.sync.manualFailedAreas', {
      time,
      count: run.errors.length
    })
  } else if (run.manual > 0) {
    syncLogLine.value = t('settings.sync.manualWaiting', {time})
  } else if (run.restartNeeded) {
    syncLogLine.value = t('settings.sync.manualApplied', {time})
  } else {
    syncLogLine.value = t('settings.sync.manualChecked', {time})
  }

  // Fehler einzelner Bereiche melden – auch wenn zusätzlich Dialoge
  // für Erst-Sync/Konflikt warten.
  if (run.errors.length > 0) {
    Notify.create({
      group: 'sync-store-error',
      type: 'negative',
      message: t('settings.sync.syncErrorsNotify', {count: run.errors.length}),
      caption: run.errors
        .map(error => `${error.label}: ${error.message}`)
        .join(' • '),
      position: 'top',
      timeout: 8000,
    })
  }

  // Es warten noch Dialoge (Erst-Sync/Konflikt) – die melden sich
  // selbst, hier keine zusätzliche Zusammenfassung.
  if (run.manual > 0) return

  // refreshSyncStatus() bewusst NICHT hier: die Live-Einträge sind
  // genauer (z.B. "aktuell" statt der letzten gespeicherten
  // Zusammenfassung). Beim nächsten Öffnen wird ohnehin neu gelesen.

  // Ein Bereich war schon "aktuell": nichts weiter zu melden ist ok,
  // bei mehreren Bereichen aber soll der Nutzer sehen, dass alle
  // geprüft wurden.
  if (run.merged.length > 0) {
    showMergeDoneDialog(run.merged)
    return
  }

  if (!run.any) return

  // Der Ergebnisdialog zeigt jede Zeile bereits an – keine doppelte
  // Meldung zusätzlich.
  if (showSyncResultDialog.value) return

  const caption = run.lines.join(' • ')

  Notify.create({
    type: 'positive',
    message: t('settings.sync.synced'),
    caption,
    icon: 'done_all',
    position: 'top',
    timeout: 4000,
  })
}

/**
 * Einstieg für JEDE Ersetzung (lokal wird durch Serverstand
 * ersetzt, bootstrap wie conflict). V0.5 kennt zwei Modi:
 * - Einstellung AN (Default): extra Auswahldialog mit
 *   [Ja, sichern & laden / Nein, direkt laden / Abbrechen]
 * - Einstellung AUS: die Entscheidung kam als Häkchen im
 *   aufrufenden Dialog (inlineBackupWanted)
 * Saubere Syncs (push/pull/merge) laufen nie über diesen Weg.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Serverzeile aus evaluateSync
 */
function requestServerReplace(storeKey, serverDoc) {
  if (syncBusy.value || !serverDoc) return

  if (syncBackupAsk.value) {
    backupChoiceContext.value = {storeKey, serverDoc}
    showBackupChoiceDialog.value = true
    return
  }

  return performServerReplace(storeKey, serverDoc, inlineBackupWanted.value)
}

/**
 * "Serverstand laden" im Erst-Sync-Dialog – mit Guard, weil der
 * Button außerhalb des v-if des Dialoginhalts liegt.
 */
function requestBootstrapReplace() {
  if (!bootstrapContext.value) return

  return requestServerReplace(
    bootstrapContext.value.storeKey,
    bootstrapContext.value.serverDoc
  )
}

/**
 * Auflösung des Backup-Wahl-Dialogs (siehe requestServerReplace).
 *
 * @param {boolean} withBackup lokales Backup vorher als Datei?
 */
function resolveBackupChoice(withBackup) {
  const context = backupChoiceContext.value

  showBackupChoiceDialog.value = false
  backupChoiceContext.value = null

  if (!context) return

  return performServerReplace(context.storeKey, context.serverDoc, withBackup)
}

/**
 * Gemeinsamer Weg "lokal ersetzen": optional den lokalen Stand
 * vorher als Datei sichern (Sicherheitsnetz wie beim
 * Backup-Import), dann den Serverstand laden, dann Neustart.
 *
 * @param {string} storeKey Eintrag aus STORAGE_KEYS
 * @param {Object} serverDoc Serverzeile aus evaluateSync
 * @param {boolean} withBackup lokales Backup vorher als Datei?
 */
async function performServerReplace(storeKey, serverDoc, withBackup) {
  if (syncBusy.value) return

  syncBusy.value = true
  syncActivity.value = true

  try {
    let filename = null

    if (withBackup) {
      const result = await downloadFullBackup({suffix: '-prepul'})
      filename = result.filename
    }

    await pullStore(storeKey, serverDoc)

    const store = SYNC_STORES.find(entry => entry.key === storeKey)

    if (store) {
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'down',
        serverDoc.revision,
        t('settings.sync.logDownloaded', {count: serverDoc.revision})
      ))
      setSyncResultEntry(storeKey, {
        status: 'downloaded',
        revisionAfter: serverDoc.revision,
        text: t('settings.sync.logDownloaded', {count: serverDoc.revision})
      })
    }

    syncLogLine.value = t('settings.sync.serverApplied', {
      time: new Date().toLocaleTimeString(uiLocale())
    })

    showBootstrapDialog.value = false
    showConflictDialog.value = false

    // Kein Full-Reload: den betroffenen Store direkt nachladen.
    await reloadRevisedStores([storeKey])

    Notify.create({
      type: 'positive',
      message: t('settings.sync.status.serverAppliedShort'),
      caption: filename
        ? t('settings.sync.status.previousState', {filename})
        : t('settings.sync.status.areaReloaded'),
      icon: 'cloud_download',
      position: 'top',
      timeout: 5000,
    })
  } catch (error) {
    showSyncError(
      t('settings.sync.status.applyFailedTitle'),
      error,
      t('settings.sync.status.applyFailedFallback')
    )
  } finally {
    syncActivity.value = false
    syncBusy.value = false
  }
}

/**
 * Erst-Sync-Wahl: lokalen Stand behalten & hochladen.
 * Sicherheitsnetz: DER SERVERSTAND geht vorher als Backup-Datei
 * raus – gleiche Dateiform wie das Vollbackup, also jederzeit
 * über "Vollständiges Backup einspielen" zurückholbar.
 */
async function applyBootstrapLocal() {
  if (syncBusy.value || !bootstrapContext.value) return

  syncBusy.value = true
  syncActivity.value = true

  try {
    const {storeKey, serverDoc} = bootstrapContext.value

    const filename = downloadStoresAsBackup(
      {[storeKey]: serverDoc.payload.data},
      {
        suffix: '-serversync',
        schemaVersion: serverDoc.payload.schemaVersion
      }
    )

    const revision = await pushStore(storeKey, {
      expectedRevision: serverDoc.revision
    })

    const store = SYNC_STORES.find(entry => entry.key === storeKey)

    if (store) {
      upsertSyncLogEntry(makeSyncLogEntry(
        store,
        'up',
        revision,
        t('settings.sync.logUploaded', {count: revision})
      ))
      setSyncResultEntry(storeKey, {
        status: 'uploaded',
        revisionAfter: revision,
        text: t('settings.sync.logUploaded', {count: revision})
      })
    }

    syncLogLine.value = t('settings.sync.localUploaded', {
      time: new Date().toLocaleTimeString(uiLocale())
    })

    showBootstrapDialog.value = false

    await refreshSyncStatus()

    Notify.create({
      type: 'positive',
      message: t('settings.sync.status.localUploadedShort'),
      caption: t('settings.sync.status.localUploadedCaptionRev', {
        revision,
        filename
      }),
      icon: 'cloud_upload',
      position: 'top',
      timeout: 5000,
    })
  } catch (error) {
    showSyncError(
      t('settings.sync.status.uploadFailedTitle'),
      error,
      t('settings.sync.status.uploadFailedFallback')
    )
  } finally {
    syncActivity.value = false
    syncBusy.value = false
  }
}

/**
 * Pending-Merge: Serverstand laden.
 * Nutzt den vorhandenen Ersetzen-Weg inkl. Backup-Wahl.
 */
function pendingMergeLoadServer() {
  const ctx = pendingMergeContext.value

  if (!ctx?.serverDoc) {
    return
  }

  showPendingMergeDialog.value = false

  return requestServerReplace(ctx.storeKey, ctx.serverDoc)
}

/**
 * Pending-Merge: lokalen Stand bewusst hochladen (überschreibt den
 * Serverstand). Nur nach ausdrücklicher Bestätigung.
 */
async function pendingMergeKeepLocal() {
  const ctx = pendingMergeContext.value

  if (!ctx || !ctx.localEntries || pendingMergeBusy.value) {
    return
  }

  pendingMergeBusy.value = true
  syncActivity.value = true

  try {
    await withSyncLock(async () => {
      const revision = await pushStore(ctx.storeKey, {
        expectedRevision: ctx.serverDoc?.revision ?? 0
      })
      pendingMergeStore.clear(ctx.storeKey)
      setSyncResultEntry(ctx.storeKey, {
        status: 'uploaded',
        revisionAfter: revision,
        text: t('settings.sync.logUploaded', {count: revision})
      })
    })

    showPendingMergeDialog.value = false
    await refreshSyncStatus()
    void reloadRevisedStores([ctx.storeKey])

    Notify.create({
      type: 'positive',
      message: t('settings.sync.status.localUploadedShort'),
      caption: t('settings.sync.status.localUploadedCaptionPending'),
      icon: 'cloud_upload',
      position: 'top',
      timeout: 5000,
    })
  } catch (error) {
    showSyncError(
      t('settings.sync.status.localUploadFailedTitle'),
      error,
      t('settings.sync.status.localUploadFailedFallback')
    )
  } finally {
    syncActivity.value = false
    pendingMergeBusy.value = false
  }
}

/**
 * Pending-Merge: erneut zusammenführen. Nur wenn der Server-Zählstand
 * noch dem Stand VOR dem unterbrochenen Push entspricht.
 */
async function pendingMergeRetry() {
  const ctx = pendingMergeContext.value

  if (
    !ctx?.serverDoc ||
    !pendingMergeCanRetry.value ||
    pendingMergeBusy.value
  ) {
    return
  }

  pendingMergeBusy.value = true
  syncActivity.value = true

  try {
    await withSyncLock(async () => {
      const mergeResult = await mergeAndPush(ctx.storeKey, ctx.serverDoc)
      setSyncResultEntry(ctx.storeKey, {
        status: mergeResult.adopted ? 'unchanged' : 'merged',
        revisionAfter: mergeResult.revision,
        text: mergeResult.adopted
          ? t('settings.sync.status.identicalOnlyRev')
          : t('settings.sync.logMergedUploaded', {count: mergeResult.revision})
      })
    })

    showPendingMergeDialog.value = false
    await refreshSyncStatus()
    void reloadRevisedStores([ctx.storeKey])

    Notify.create({
      type: 'positive',
      message: t('settings.sync.status.mergeDone'),
      caption: t('settings.sync.status.mergeDoneCaption'),
      icon: 'merge_type',
      position: 'top',
      timeout: 5000,
    })
  } catch (error) {
    showSyncError(
      t('settings.sync.status.mergeFailedTitle'),
      error,
      t('settings.sync.status.mergeFailedFallback')
    )
  } finally {
    syncActivity.value = false
    pendingMergeBusy.value = false
  }
}

/**
 * "Serverstand laden" im Konfliktdialog – ersetzt den lokalen
 * Stand nach der Backup-Entscheidung (siehe requestServerReplace).
 */
function requestConflictReplace() {
  if (!conflictServer.value) return

  const storeKey = conflictContext.value?.key ?? SYNC_STORE

  showConflictDialog.value = false

  return requestServerReplace(storeKey, conflictServer.value)
}

/**
 * Baut die Klartext-Zeilen des Merge-Berichts – nur nicht-leere
 * Zählwerte, verständlich statt technisch.
 *
 * @param {Object} Report aus mergeStoreData
 * @returns {string[]} Zeilen für den Dialog
 */
function buildMergeLines(report) {
  const lines = []

  if (report.fromServer) {
    lines.push(t('settings.sync.mergeReport.fromServer', {count: report.fromServer}))
  }

  if (report.localNew) {
    lines.push(t('settings.sync.mergeReport.localNew', {count: report.localNew}))
  }

  if (report.combined) {
    lines.push(t('settings.sync.mergeReport.combined', {count: report.combined}))
  }

  if (report.counters) {
    lines.push(t('settings.sync.mergeReport.counters', {count: report.counters}))
  }

  if (report.lwwFields) {
    lines.push(t('settings.sync.mergeReport.lwwFields', {count: report.lwwFields}))
  }

  if (report.deleted) {
    lines.push(t('settings.sync.mergeReport.deleted', {count: report.deleted}))
  }

  if (!lines.length) {
    lines.push(t('settings.sync.mergeReport.none'))
  }

  return lines
}

/**
 * Merge-Bericht nach einem erfolgreichen Sync: zeigt, was
 * zusammengeführt wurde – bewusst pro Sync, kein Dauer-Log.
 *
 * V0.5.1: fasst die Merges ALLER Bereiche in EINEM Dialog zusammen
 * (Bereichsname als Präfix). Ein Neustart wird nur angeboten, wenn
 * irgendwo lokale Daten geändert wurden.
 *
 * @param {Array<{store: Object, mergeResult: Object}>} merges
 *   Bereiche mit Dreier-Merge
 */
function showMergeDoneDialog(merges) {
  const blocks = merges.map(({store, mergeResult}) => {
    const lines = buildMergeLines(mergeResult.report)

    return `${store.label}: ${lines.join(' • ')}`
  })

  Dialog.create({
    title: t('settings.sync.mergeReport.doneTitle'),
    message: t('settings.sync.mergeReport.doneMessage', {
      blocks: blocks.join('\n')
    }),
    ok: {label: t('global.label.close')},
  })
}

// V0.5: Einstellung "Vor dem Ersetzen nach Backup fragen" laden
// (Default: an) und bei Änderung sofort gerätespezifisch speichern.
async function loadSyncSettings() {
  const settings = await storageService.load(STORAGE_KEYS.syncSettings)

  syncBackupAsk.value = settings?.backupAskBeforeReplace ?? true
  syncAuto.value = settings?.autoSync === true
  syncAutoInterval.value = LOCAL_BACKUP_INTERVALS.some(
    item => item.id === settings?.autoSyncInterval
  )
    ? settings.autoSyncInterval
    : '5m'
}

watch(syncBackupAsk, async () => {
  // WICHTIG: andere Felder derselben Einstellungsdatei erhalten
  // (z.B. autoSync) - sonst würde ein Schalter den anderen löschen.
  const existing = await storageService.load(STORAGE_KEYS.syncSettings)

  storageService.save(STORAGE_KEYS.syncSettings, {
    ...(existing ?? {}),
    backupAskBeforeReplace: syncBackupAsk.value
  })
})

// Die Backup-Wahl in der Entscheidungs-Queue ist die einzige sichtbare
// Stelle dafür. Sie aktualisiert die gemerkte Voreinstellung, damit
// der nächste Sync-Dialog dieselbe Wahl vorauswählt.
watch(queueBackupWanted, (value) => {
  syncBackupAsk.value = value
})

// Auto-Sync-Schalter (V0.5+): der Service übernimmt das Speichern
// der Einstellung und alle Netze – die UI spiegelt nur den Zustand.
watch(syncAuto, (value) => {
  void autoSync.setEnabled(value)
})

watch(syncAutoInterval, (value) => {
  void autoSync.setInterval(value)
})

// Beim Start der App den Anmelde-/Sync-Status und die
// Sync-Einstellungen ermitteln (beim Öffnen der Sektion
// zusätzlich über @show).
onMounted(async () => {
  autoSync.setHandlers({
    onState: handleAutoSyncState,
    onMerged: handleAutoSyncMerged,
  })

  document.addEventListener('visibilitychange', handleUnreadVisibility)
  unreadTimer = setInterval(refreshUnreadBadges, 20000)
  void friendsStore.loadStore()

  // Verlauf-Länge (Skilltree/Storyline) braucht den geladenen Settings-Store,
  // sonst würde eine Änderung hier nicht persistiert (Store-Watcher).
  void skillTreeSettingsStore.loadStore()

  await loadSyncSettings()
  await refreshSyncStatus()

  // Gespeicherte Einstellung greifen lassen (startet bei "an" sofort
  // einen stillen Lauf - Netz 3).
  await autoSync.init()
  syncAuto.value = autoSync.isEnabled()

  // Lokales Auto-Backup + Auto-Sync to Local (FSA) initialisieren.
  await localBackup.init()
  await localFileSync.init()
})

// PWA-Update: Ergebnis der manuellen Prüfung anzeigen.
onMounted(() => {
  window.addEventListener(PWA_CHECK_RESULT_EVENT, handlePwaCheckResult)
})

onUnmounted(() => {
  window.removeEventListener(PWA_CHECK_RESULT_EVENT, handlePwaCheckResult)
  document.removeEventListener('visibilitychange', handleUnreadVisibility)
  clearInterval(unreadTimer)
  unreadTimer = null
  publishPrimaryColor.flush()
})

// endregion
</script>

<style scoped>
.layout-settings__header {
  padding-top: 8px;
  padding-bottom: 8px;
}

/* Dünne Toolbar-Zeile über „Design" */
.layout-settings__topbar {
  display: flex;
  gap: 4px;
  padding: 4px 8px;
}

.layout-settings__profile-button {
  min-height: 40px;
  padding: 0 16px;
  font-weight: 500;
}

.layout-settings__topbar .layout-settings__profile-button {
  flex: 1 1 0;
  min-width: 0;
  padding: 0 8px;
  white-space: nowrap;
}

.layout-settings__topbar .layout-settings__profile-button :deep(.q-btn__content) {
  flex-wrap: nowrap;
  white-space: nowrap;
}

.layout-settings__profile-content {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

/* Gleiche Kantenlänge wie das frühere Button-Icon (1.715em = QBtn-Line-Height). */
.layout-settings__profile-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  width: 1.715em;
  height: 1.715em;
  overflow: hidden;
  border-radius: 50%;
}

.layout-settings__profile-avatar-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  transform-origin: center center;
}

.layout-settings__profile-initial {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: #fff;
  font-size: 0.8em;
  font-weight: 700;
  line-height: 1;
  background: linear-gradient(
    135deg,
    var(--q-primary),
    color-mix(in srgb, var(--q-primary) 45%, #111)
  );
}

/*
 * Zweite Zeile unter Profil/Freunde/Konto: zwei gleich breite Buttons,
 * die sich in der Mitte treffen. Kein Außenabstand – die Trennlinien
 * darüber/darunter übernehmen die Abgrenzung, die Zeilenhöhe bleibt
 * die einer `dense`-Reihe.
 */
.layout-settings__quickbar {
  display: flex;
  align-items: stretch;
}

.layout-settings__quickbar-btn {
  position: relative;

  flex: 1 1 0;
  min-width: 0;
  border-radius: 0;
}

/* Kleiner grauer F11-Hinweis in der Ecke des Vollbild-Buttons. */
.layout-settings__f11 {
  position: absolute;
  right: 4px;
  bottom: 2px;

  font-size: 8px;
  line-height: 1;

  opacity: 0.45;

  pointer-events: none;
}

/* Fußzeile im Settings-Menü: Update-Prüfung links, Version rechts */
.layout-settings__footer {
  display: flex;
  align-items: center;
  min-height: 30px;
}

/* Daten-&-Sync-Section: gleiche Außenkante (16 px) und gleichmäßige
   kleine vertikale/horizontale Abstände wie die übrigen Settings-Listen. */
.layout-settings__sync {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 4px 16px 10px;
}

.layout-settings__sync > .q-separator {
  margin: 0;
}

.sync-layer-row {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  min-height: 28px;
  min-width: 0;
}

.sync-layer-row > .col {
  min-width: 0;
}

.sync-log-open-btn :deep(.btn-wrapper__label) {
  font-size: 11px;
  font-weight: 300;
  opacity: 0.8;
}

.sync-settings-menu {
  min-width: 230px;
  padding: 10px 12px;
}

/*
 * Nur der Update-Button wird leicht nach links gezogen, damit sein Icon mit
 * der Textkante fluchtet. Auf alle Buttons angewandt würde es die
 * rechtsbündige Build-Nummer (margin-left: auto) wieder nach links ziehen.
 */
.layout-settings__footer .layout-settings__footer-check {
  margin-left: -8px;
}

/*
 * Build-Nummer bleibt exakt am rechten Rand wie zuvor als Text: ohne
 * rechtes Innenpadding sitzt die Zahl bündig an der Container-Kante.
 */
.build-info-btn {
  height: 22px;
  min-height: 0;
  padding: 0 0 0 4px;
  font-size: 12px;
  line-height: 1;
}

.build-info-btn :deep(.q-btn__content) {
  line-height: 1;
}

/* Tooltip-Trigger im Sync-Info-Dialog (Store-Liste) */
.sync-data-term {
  text-decoration: underline dotted;
  text-underline-offset: 2px;
  cursor: help;
  font-weight: 500;
}


.layout-settings__option {
  min-height: 28px;
  padding: 4px 16px;
}

.layout-settings__appearance {
  padding: 2px 12px 6px;
}

.layout-settings__appearance-radio {
  min-width: 0;
  min-height: 24px;
}

.layout-settings__appearance-radio :deep(.q-radio__label) {
  padding-left: 4px;

  font-size: 0.8rem;
  white-space: nowrap;
}

/* Farbchip für die Header-Verlauf-Presets (Select + Dropdown) */
.gradient-swatch {
  display: inline-block;
  width: 28px;
  height: 16px;
  border-radius: 4px;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
}

.admin-button {
  width: 32px;
  padding: 0;
  opacity: 0;
  cursor: default;
  pointer-events: auto;

  &:hover,
  &:focus,
  &:active {
    background: transparent !important;
    box-shadow: none !important;
    outline: none !important;
  }

  &::before {
    display: none !important;
  }
}
</style>
