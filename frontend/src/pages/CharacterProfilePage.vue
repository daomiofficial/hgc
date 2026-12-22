<template>
  <q-page class="character-profile">
    <wrapper-card>
      <wrapper-header :title="profileTitle">
        <template #actions>
          <BtnWrapper
            class="profile-settings-btn"
            icon="mdi-cog-outline"
            :size="36"
            :aria-label="$t('profilePage.settingsLabel')"
            @click="settingsMenuOpen = !settingsMenuOpen"
          >
            <q-tooltip>{{ $t('profilePage.settingsLabel') }}</q-tooltip>

            <QMenuWrapper
              v-model="settingsMenuOpen"
              no-parent-event
              anchor="bottom right"
              self="top right"
            >
              <div class="profile-settings-menu q-pa-sm">
                <QSelectWrapper
                  v-model="labelWord"
                  :options="labelWordOptions"
                  emit-value
                  map-options
                  :label="$t('profilePage.labelSelect')"
                />
              </div>
            </QMenuWrapper>
          </BtnWrapper>
        </template>
        <template #info>
          <div class="q-gutter-sm">
            <p class="q-mb-sm">
              <strong>{{ $t('profilePage.demo') }}</strong> – {{ $t('profilePage.infoText1') }}
            </p>
            <p class="q-mb-sm">
              {{ $t('profilePage.infoText2') }}
            </p>
            <p class="q-mb-none">
              {{ $t('profilePage.infoText3') }}
            </p>
          </div>
        </template>
      </wrapper-header>

      <!-- SECTION: Profilkopf -->
      <div class="profile-hero">
        <q-avatar
          size="112px"
          class="profile-hero__avatar"
          :style="avatarStyle"
        >
          <img
            v-if="store.profile.avatar"
            :src="store.profile.avatar"
            :alt="$t('profilePage.avatarAlt')"
            class="profile-avatar-image"
            :style="avatarImageStyle"
          >

          <span
            v-else
            class="profile-hero__initials"
          >
            {{ initials }}
          </span>
        </q-avatar>

        <div class="profile-hero__info">
          <div class="profile-hero__eyebrow">
            {{ $t('profilePage.eyebrow') }}
            <q-badge
              color="primary"
              outline
              :label="$t('profilePage.demo')"
              class="profile-demo-badge q-ml-xs"
            />
          </div>

          <div class="profile-hero__name">
            {{ store.profile.name }}
          </div>

          <div
            v-if="store.profile.title"
            class="profile-hero__title"
          >
            {{ store.profile.title }}
          </div>

          <div
            v-if="store.profile.motto"
            class="profile-hero__motto"
          >
            „{{ store.profile.motto }}“
          </div>

          <div class="profile-hero__chips">
            <q-chip
              dense
              icon="mdi-star-four-points-outline"
              class="profile-chip"
            >
              {{ $t('profilePage.level', {level: stats.level}) }}
            </q-chip>

            <q-chip
              dense
              icon="mdi-calendar-check-outline"
              class="profile-chip"
            >
              {{ $t('profilePage.activeDays', {count: stats.activeDays}) }}
            </q-chip>

            <q-chip
              dense
              icon="mdi-cake-variant-outline"
              class="profile-chip"
            >
              {{ $t('profilePage.joinedSince', {date: joinedLabel}) }}
            </q-chip>
          </div>
        </div>

        <div class="profile-hero__actions">
          <q-btn
            class="profile-hero__action toolbar-btn"
            flat
            round
            dense
            icon="mdi-pencil-outline"
            :aria-label="$t('profilePage.editProfile')"
            @click="openEditor"
          >
            <q-tooltip>{{ $t('profilePage.editProfile') }}</q-tooltip>
          </q-btn>

          <q-btn
            class="profile-hero__action toolbar-btn"
            flat
            round
            dense
            icon="mdi-account-group"
            :aria-label="$t('profilePage.openFriends')"
            @click="friendsOpen = true"
          >
            <q-tooltip>{{ $t('settings.menu.friends') }}</q-tooltip>
          </q-btn>

          <q-btn
            class="profile-hero__action toolbar-btn"
            flat
            round
            dense
            icon="mdi-link-variant"
            :aria-label="$t('profilePage.openLinks')"
            to="/shares"
          >
            <q-tooltip>{{ $t('profilePage.myLinks') }}</q-tooltip>
          </q-btn>

          <!-- Tracking-Punkte: zentrale Raten für XP/Mastery -->
          <TrackingPointsButton class="profile-hero__action"/>
        </div>
      </div>

      <div class="profile-xp">
        <div class="profile-xp__top">
          <div class="profile-xp__rank">
            <div class="profile-xp__rank-copy">
              <span class="profile-xp__rank-caption">{{ $t('profilePage.characterLevel') }}</span>
              <span class="profile-xp__rank-value">{{ $t('profilePage.level', {level: stats.level}) }}</span>
            </div>
          </div>

          <div class="profile-xp__meta">
            <span class="profile-xp__percent">{{ xpPercentText }}</span>
            <span class="profile-xp__next">
              {{ $t('profilePage.xpToNext', {xp: xpToNextText, level: stats.level + 1}) }}
            </span>
          </div>
        </div>

        <div
          class="profile-xp__track"
          role="progressbar"
          :aria-valuemin="0"
          :aria-valuemax="stats.xpPerLevel"
          :aria-valuenow="stats.levelXp"
          :aria-label="$t('profilePage.xpAria', {level: stats.level, xp: levelXpText})"
        >
          <div class="profile-xp__rail">
            <div
              class="profile-xp__fill"
              :style="{width: `${xpProgressPercent}%`}"
            >
              <span class="profile-xp__fill-stripes" aria-hidden="true"/>
              <span class="profile-xp__shine" aria-hidden="true"/>
            </div>
          </div>

          <span class="profile-xp__sparkles" aria-hidden="true">
            <span
              v-for="spark in 6"
              :key="spark"
              class="profile-xp__sparkle"
            />
          </span>

          <span class="profile-xp__text">{{ levelXpText }}</span>
        </div>
      </div>

      <q-separator/>

      <!-- SECTION: Anzeigefelder -->
      <div class="profile-fields">
        <div class="profile-fields__head">
          <div>
            <div class="text-subtitle1 text-weight-medium">
              {{ $t('profilePage.fieldsTitle') }}
            </div>

            <div class="text-caption text-grey-7">
              {{ $t('profilePage.fieldsSubtitle') }}
            </div>
          </div>

          <q-badge
            color="grey-7"
            outline
            :label="$t('profilePage.cardsCount', {count: store.fields.length})"
          />
        </div>

        <ProfileFieldCard
          v-for="field in store.fields"
          :key="field.id"
          :field="field"
          :stats="stats"
          :values="characterPointValues"
          @update-type="type => store.updateFieldType(field.id, type)"
          @update-points="points => store.updateFieldPoints(field.id, points)"
          @remove="store.removeField(field.id)"
        />

        <!-- Immer die letzte Karte: neues Feld hinzufügen -->
        <q-btn
          flat
          no-caps
          class="profile-add"
          :aria-label="$t('profilePage.addFieldAria')"
        >
          <div class="profile-add__content">
            <q-icon name="add" size="28px" />

            <div>
              <div class="profile-add__title">
                {{ $t('profilePage.addFieldTitle') }}
              </div>
              <div class="profile-add__caption">
                {{ $t('profilePage.addFieldCaption') }}
              </div>
            </div>
          </div>

          <q-menu
            anchor="bottom middle"
            self="top middle"
            :offset="[0, 8]"
          >
            <q-list style="min-width: 280px; max-width: 340px;">
              <q-item-label header>
                {{ $t('profilePage.chooseView') }}
              </q-item-label>

              <q-item
                v-for="type in PROFILE_FIELD_TYPES"
                :key="type.id"
                clickable
                v-close-popup
                @click="store.addField(type.id)"
              >
                <q-item-section avatar>
                  <q-icon :name="type.icon" />
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ fieldTypeLabel(type.id) }}</q-item-label>
                  <q-item-label caption>
                    {{ fieldTypeDescription(type.id) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </wrapper-card>

    <!-- DIALOG: Profil bearbeiten -->
    <q-dialog v-model="showEditor">
      <q-card class="profile-editor">
        <q-card-section class="row items-center">
          <div>
            <div class="text-h6">{{ $t('profilePage.editorTitle') }}</div>
            <div class="text-caption text-grey-7">
              {{ $t('profilePage.editorCaption') }}
            </div>
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            :aria-label="$t('global.label.close')"
            @click="showEditor = false"
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="q-gutter-md">
          <div class="profile-editor__avatar-row">
            <div class="profile-editor__avatar-column">
              <div
                ref="avatarEditorRef"
                class="profile-editor__avatar-preview"
                :class="{
                  'profile-editor__avatar-preview--editable': draft.avatar
                }"
                @pointerdown="startAvatarDrag"
                @pointermove="moveAvatarDrag"
                @pointerup="endAvatarDrag"
                @pointercancel="endAvatarDrag"
                @wheel.prevent="handleAvatarWheel"
              >
                <q-avatar
                  size="112px"
                  class="profile-hero__avatar"
                  :style="draftAvatarStyle"
                >
                  <img
                    v-if="draft.avatar"
                    :src="draft.avatar"
                    :alt="$t('profilePage.avatarAlt')"
                    class="profile-avatar-image"
                    :style="draftAvatarImageStyle"
                  >

                  <span
                    v-else
                    class="profile-hero__initials"
                  >
                    {{ draftInitials }}
                  </span>
                </q-avatar>
              </div>

              <div
                v-if="draft.avatar"
                class="text-caption text-grey-7 text-center"
              >
                {{ $t('profilePage.avatarHint') }}
              </div>
            </div>

            <div class="col">
              <q-file
                v-model="avatarFile"
                accept="image/*"
                dense
                outlined
                clearable
                :label="$t('profilePage.avatarLabel')"
                @update:model-value="handleAvatarFile"
              >
                <template #prepend>
                  <q-icon name="mdi-image-outline" />
                </template>
              </q-file>

              <div class="text-caption text-grey-7 q-mt-xs">
                {{ $t('profilePage.avatarResizeHint') }}
              </div>

              <div
                v-if="draft.avatar"
                class="profile-editor__zoom"
              >
                <q-icon name="mdi-magnify-minus-outline" size="16px" />

                <q-slider
                  :model-value="draftAvatarFit.scale"
                  :min="AVATAR_SCALE_MIN"
                  :max="AVATAR_SCALE_MAX"
                  :step="0.01"
                  dense
                  color="primary"
                  class="col"
                  :aria-label="$t('profilePage.avatarZoomAria')"
                  @update:model-value="setDraftAvatarScale"
                />

                <q-icon name="mdi-magnify-plus-outline" size="16px" />
              </div>
            </div>
          </div>

          <div
            v-if="draft.avatar"
            class="row justify-end q-gutter-sm"
          >
            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              icon="mdi-crop-free"
              :label="$t('profilePage.resetCrop')"
              @click="resetAvatarFit"
            />

            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              color="negative"
              icon="mdi-image-off-outline"
              :label="$t('profilePage.removeImage')"
              @click="removeAvatar"
            />
          </div>

          <q-input
            v-model="draft.name"
            dense
            outlined
            :label="$t('profilePage.displayName')"
            :hint="$t('profilePage.displayNameHint')"
            maxlength="40"
          />

          <q-input
            v-model="draft.title"
            dense
            outlined
            :label="$t('profilePage.titleLabel')"
            maxlength="80"
            :hint="$t('profilePage.titleHint')"
          />

          <q-input
            v-model="draft.motto"
            dense
            outlined
            autogrow
            :label="$t('profilePage.motto')"
            maxlength="180"
          />
        </q-card-section>

        <q-separator/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            :label="$t('global.label.cancel')"
            @click="showEditor = false"
          />

          <q-btn
            class="toolbar-btn"
            unelevated
            color="primary"
            no-caps
            :label="$t('global.label.save')"
            :loading="savingProfile"
            :disable="savingProfile"
            @click="saveProfile"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- DIALOG: Freunde (teilt sich die Inhalte mit dem Challenges-Tab) -->
    <FriendsDialog
      v-model="friendsOpen"
      @challenge="openFriendChallenge"
      @chat="openFriendChat"
    />

    <!-- DIALOG: Challenge direkt aus dem Freunde-Dialog -->
    <CloudChallengeDialog
      v-model="friendChallengeOpen"
      :friend="friendChallengeTarget"
      @saved="handleFriendChallengeSaved"
      @go-friends="handleChallengeGoFriends"
    />

    <!-- FENSTER: Demo-Chat mit einem Freund -->
    <FriendChatWindow
      v-model="friendChatOpen"
      :friend="friendChatTarget"
    />
  </q-page>
</template>

<script setup>
import {computed, onMounted, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import TrackingPointsButton from '@/components/general/TrackingPointsButton.vue'
import ProfileFieldCard from '@/components/profile/ProfileFieldCard.vue'
import FriendsDialog from '@/components/challenges/FriendsDialog.vue'
import CloudChallengeDialog from '@/components/challenges/CloudChallengeDialog.vue'
import FriendChatWindow from '@/components/challenges/FriendChatWindow.vue'

import {
  AVATAR_SCALE_MAX,
  AVATAR_SCALE_MIN,
  DEFAULT_AVATAR_FIT,
  normalizeAvatarFit,
  useCharacterProfileStore
} from '@/stores/profile/storeCharacterProfile'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {calculateCharacterPointTotals} from '@/utils/skilltree/skillPoints'
import {withTreeMasteryCaps} from '@/utils/skilltree/skillProgress'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {PROFILE_FIELD_TYPES} from '@/data/profile/profileFieldTypes'
import {
  pushPublicProfile,
  syncPublicProfile
} from '@/services/profile/publicProfile'
import {useFriendsStore} from '@/stores/challenges/storeFriends'

const {t, locale} = useI18n()

const store = useCharacterProfileStore()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const questStatisticsStore = useStoreQuestStatistics()
const nutritionStore = useStoreNutrition()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const friendsStore = useFriendsStore()

const {stats} = useCharacterStats()

const characterPointValues = computed(() => {
  const catalog = buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettingsStore.customSkillTrees ?? {},
    skillTreeTitles: skillTreeSettingsStore.skillTreeTitles ?? {},
    skillTreeOrder: skillTreeSettingsStore.skillTreeOrder ?? [],
    removedSeedTrees: skillTreeSettingsStore.removedSeedTrees ?? [],
  })

  return calculateCharacterPointTotals({
    trees: withTreeMasteryCaps(
      skillTreeStore.savedTrees?.trees ?? {},
      catalog
    ),
    treePointStats: skillTreeSettingsStore.skillTreePointStats,
    masteryDefaultDisplay:
      skillTreeSettingsStore.skillProgressDefaultDisplay
  })
})

const showEditor = ref(false)
const draft = ref({})
const avatarFile = ref(null)
const savingProfile = ref(false)

const friendsOpen = ref(false)
const friendChallengeOpen = ref(false)
const friendChallengeTarget = ref(null)
const friendChatOpen = ref(false)
const friendChatTarget = ref(null)

// Bildausschnitt im Dialog: Pointer-Drag + Mausrad/Slider.
const avatarEditorRef = ref(null)
const avatarDrag = ref(null)

// Beim ersten Ziehen ohne Zoom wird leicht hineingezoomt. Sonst wäre bei
// scale = 1 kein Versatz möglich und der Drag würde unsichtbar bleiben.
const AVATAR_DRAG_ZOOM = 1.4

const initials = computed(() => makeInitials(store.profile.name))

function formatXpNumber(value) {
  return Math.max(0, Number(value) || 0).toLocaleString('de-DE')
}

const levelXpText = computed(
  () => `${formatXpNumber(stats.value.levelXp)} / `
    + `${formatXpNumber(stats.value.xpPerLevel)} XP`
)

const xpToNextText = computed(() => formatXpNumber(Math.max(
  0,
  stats.value.xpPerLevel - stats.value.levelXp
)))

const xpProgressPercent = computed(() => {
  const value = Number(stats.value.levelProgress) || 0

  return Math.min(1, Math.max(0, value)) * 100
})

const xpPercentText = computed(
  () => `${Math.round(xpProgressPercent.value)} %`
)

// Kopfzeile + Main-Layout-Button: Default „Charakter“ (EN „Character“),
// alternative Option „Profil“ (EN „Profile“), wählbar über das Zahnrad.
const profileTitle = computed(() => t(
  store.profile.labelWord === 'profile'
    ? 'settings.menu.profile'
    : 'settings.menu.character'
))

const settingsMenuOpen = ref(false)

const labelWordOptions = computed(() => [
  {label: t('profilePage.labelCharacter'), value: 'character'},
  {label: t('profilePage.labelProfile'), value: 'profile'}
])

const labelWord = computed({
  get: () => store.profile.labelWord === 'profile' ? 'profile' : 'character',
  set: value => {
    const next = value === 'profile' ? 'profile' : 'character'

    void store.updateProfile({labelWord: next}).catch(error => {
      console.warn('Bezeichnung konnte nicht gespeichert werden:', error)
    })
  }
})

const joinedLabel = computed(() => {
  const date = new Date(store.profile.createdAt)

  if (Number.isNaN(date.getTime())) {
    return '–'
  }

  return date.toLocaleDateString(locale.value === 'de' ? 'de-DE' : 'en-US', {dateStyle: 'medium'})
})

function fieldTypeLabel(id) {
  return t(`profilePage.fields.${id}.label`)
}

function fieldTypeDescription(id) {
  return t(`profilePage.fields.${id}.description`)
}

const avatarStyle = computed(() => {
  if (store.profile.avatar) {
    return {}
  }

  return {
    background: 'linear-gradient(135deg, var(--q-primary), '
      + 'color-mix(in srgb, var(--q-primary) 45%, #111))'
  }
})

const draftInitials = computed(() => makeInitials(draft.value.name))

const draftAvatarStyle = computed(() => {
  if (draft.value.avatar) {
    return {}
  }

  return {
    background: 'linear-gradient(135deg, var(--q-primary), '
      + 'color-mix(in srgb, var(--q-primary) 45%, #111))'
  }
})

function avatarImageStyleFor(fit) {
  const normalized = normalizeAvatarFit(fit)

  return {
    transform: `translate(${normalized.x}%, ${normalized.y}%) `
      + `scale(${normalized.scale})`
  }
}

const avatarImageStyle = computed(
  () => avatarImageStyleFor(store.profile.avatarFit)
)

const draftAvatarFit = computed(
  () => normalizeAvatarFit(draft.value.avatarFit)
)

const draftAvatarImageStyle = computed(
  () => avatarImageStyleFor(draftAvatarFit.value)
)

function setDraftAvatarFit(patch) {
  draft.value.avatarFit = normalizeAvatarFit({
    ...draftAvatarFit.value,
    ...(patch ?? {})
  })
}

function setDraftAvatarScale(scale) {
  setDraftAvatarFit({scale})
}

function resetAvatarFit() {
  draft.value.avatarFit = {...DEFAULT_AVATAR_FIT}
}

function startAvatarDrag(event) {
  if (!draft.value.avatar) {
    return
  }

  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const element = avatarEditorRef.value

  if (!element) {
    return
  }

  const fit = draftAvatarFit.value

  element.setPointerCapture?.(event.pointerId)

  avatarDrag.value = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: fit.x,
    originY: fit.y
  }

  event.preventDefault()
}

function moveAvatarDrag(event) {
  const drag = avatarDrag.value
  const element = avatarEditorRef.value

  if (!drag || drag.pointerId !== event.pointerId || !element) {
    return
  }

  const rect = element.getBoundingClientRect()

  if (!rect.width || !rect.height) {
    return
  }

  const needsInitialZoom = draftAvatarFit.value.scale <= AVATAR_SCALE_MIN

  setDraftAvatarFit({
    ...(needsInitialZoom ? {scale: AVATAR_DRAG_ZOOM} : {}),
    x: drag.originX + ((event.clientX - drag.startX) / rect.width) * 100,
    y: drag.originY + ((event.clientY - drag.startY) / rect.height) * 100
  })

  event.preventDefault()
}

function endAvatarDrag(event) {
  if (!avatarDrag.value || avatarDrag.value.pointerId !== event.pointerId) {
    return
  }

  if (avatarEditorRef.value?.hasPointerCapture?.(event.pointerId)) {
    avatarEditorRef.value.releasePointerCapture(event.pointerId)
  }

  avatarDrag.value = null
}

function handleAvatarWheel(event) {
  if (!draft.value.avatar) {
    return
  }

  const direction = event.deltaY > 0 ? -1 : 1

  setDraftAvatarFit({
    scale: draftAvatarFit.value.scale + direction * 0.08
  })
}

function makeInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (parts.length === 0) {
    return '?'
  }

  return parts
    .slice(0, 2)
    .map(part => part[0].toUpperCase())
    .join('')
}

/**
 * Öffnet die Challenge-Erstellung für einen Freund aus dem Freunde-Dialog.
 * Der Freunde-Dialog schließt dafür, damit nicht zwei Dialoge übereinander
 * liegen; nach dem Senden öffnet er sich wieder.
 */
function openFriendChallenge(friend) {
  friendsOpen.value = false
  friendChallengeTarget.value = friend
  friendChallengeOpen.value = true
}

/**
 * Öffnet das Demo-Chatfenster für den gewählten Freund.
 *
 * @param {Object} friend Freund aus der Liste
 */
function openFriendChat(friend) {
  friendChatTarget.value = friend
  friendChatOpen.value = true
}

function handleFriendChallengeSaved() {
  friendChallengeTarget.value = null
  friendsOpen.value = true
}

function handleChallengeGoFriends() {
  friendChallengeTarget.value = null
  friendsOpen.value = true
}

function openEditor() {
  draft.value = {
    ...store.profile,
    // Deep Copy: Ziehen/Zoomen im Dialog darf den Store erst beim
    // Speichern verändern.
    avatarFit: {...normalizeAvatarFit(store.profile.avatarFit)}
  }
  avatarFile.value = null
  avatarDrag.value = null
  showEditor.value = true
}

function removeAvatar() {
  draft.value.avatar = ''
  draft.value.avatarFit = {...DEFAULT_AVATAR_FIT}
  avatarFile.value = null
}

async function saveProfile() {
  if (savingProfile.value) {
    return
  }

  savingProfile.value = true

  try {
    // labelWord gehört zur Kopfzeile und nicht in den Editor-Draft: Der
    // zuletzt gültige Stand gewinnt, auch wenn die Bezeichnung währenddessen
    // umgeschaltet wurde.
    await store.updateProfile({
      ...draft.value,
      labelWord: store.profile.labelWord
    })
    showEditor.value = false

    // Lokaler Profilname/Avatar ist die Quelle; Cloud-Profil nachziehen.
    // Fehler (offline/nicht angemeldet) dürfen das lokale Speichern nicht
    // blockieren.
    void pushPublicProfile({
      name: draft.value.name,
      avatar: draft.value.avatar
    }).catch(error => {
      console.warn('Öffentliches Profil konnte nicht aktualisiert werden:', error)
    })
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: t('profilePage.saveFailed'),
      caption: error instanceof Error ? error.message : '',
      icon: 'error',
      position: 'top'
    })
  } finally {
    savingProfile.value = false
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(t('profilePage.imageReadFailed')))
    image.src = src
  })
}

/**
 * Verkleinert ein Bild vor dem Speichern. Profilbilder landen als Data-URL
 * im localStorage – ohne Verkleinerung würde ein Handyfoto den Speicher
 * unnötig aufblähen.
 */
async function resizeImageFile(file, maxSize = 512) {
  const source = await readFileAsDataUrl(file)
  const image = await loadImage(source)
  const scale = Math.min(
    1,
    maxSize / Math.max(image.width, image.height)
  )

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))

  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  return canvas.toDataURL('image/webp', 0.85)
}

async function handleAvatarFile(file) {
  if (!file) {
    return
  }

  try {
    draft.value.avatar = await resizeImageFile(file)
    // Neues Bild startet bewusst mittig und ohne Zoom.
    draft.value.avatarFit = {...DEFAULT_AVATAR_FIT}
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: t('profilePage.imageProcessFailed'),
      caption: error instanceof Error ? error.message : '',
      icon: 'error',
      position: 'top'
    })
  } finally {
    avatarFile.value = null
  }
}

onMounted(async () => {
  await Promise.all([
    store.loadStore(),
    workoutStatisticsStore.loadStore(),
    questStatisticsStore.loadStore(),
    nutritionStore.loadStore(),
    skillTreeStore.loadStore(),
    skillTreeSettingsStore.loadStore()
  ])

  /*
   * Einmaliger Abgleich zwischen lokalem Profilnamen und Cloud-Profil:
   * E-Mail-Platzhalter wird durch den Profilnamen ersetzt, ein bewusst
   * gesetzter Cloud-Name wird lokal übernommen.
   */
  try {
    const pulledName = await syncPublicProfile({
      name: store.profile.name,
      avatar: store.profile.avatar
    })

    if (pulledName && pulledName !== store.profile.name) {
      await store.updateProfile({name: pulledName})
    }
  } catch (error) {
    console.warn('Öffentliches Profil konnte nicht abgeglichen werden:', error)
  }
})

// Nach dem Schließen des Chats die Ungelesen-Zähler aktualisieren.
watch(friendChatOpen, isOpen => {
  if (!isOpen && friendsStore.isLoggedIn) {
    void friendsStore.loadStore()
  }
})
</script>

<style scoped lang="scss">
.character-profile {
  padding-bottom: 32px;
}

/* Header-Zahnrad: Default-Farbe, 50 % Deckkraft, voll bei Hover/Fokus. */
.character-profile .profile-settings-btn {
  opacity: 0.5;
  transition: opacity 0.15s ease;
}

.character-profile .profile-settings-btn:hover,
.character-profile .profile-settings-btn:focus-visible,
.character-profile .profile-settings-btn:active {
  opacity: 1;
}

.profile-settings-menu {
  min-width: 260px;
  max-width: 90vw;
}

/* region HERO */

.profile-hero {
  position: relative;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  padding: 24px;
  background:
    radial-gradient(
      circle at 12% 18%,
      color-mix(in srgb, var(--q-primary) 22%, transparent),
      transparent 42%
    ),
    linear-gradient(
      145deg,
      color-mix(in srgb, var(--q-primary) 8%, transparent),
      transparent 70%
    );
}

.profile-hero__avatar {
  flex: 0 0 auto;
  border: 2px solid color-mix(in srgb, var(--q-primary) 55%, transparent);
  box-shadow:
    0 0 0 6px color-mix(in srgb, var(--q-primary) 10%, transparent),
    0 10px 30px rgba(0, 0, 0, 0.25);
}

/*
 * QAvatar lässt Bild und Inhalt sonst ihre eigene Größe berechnen.
 * Explizit 100 % + Zentrierung verhindert den leichten Versatz nach
 * unten rechts innerhalb des Rings.
 */
.profile-hero__avatar :deep(.q-avatar__content) {
  width: 100%;
  height: 100%;
  line-height: 0;
}

.profile-hero__avatar :deep(.q-avatar__content) > img.profile-avatar-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  transform-origin: center center;
  will-change: transform;
}

.profile-hero__initials {
  font-size: 2.2rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: #fff;
}

.profile-hero__info {
  flex: 1 1 260px;
  min-width: 0;
}

.profile-hero__eyebrow {
  display: flex;
  align-items: center;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--q-primary);
}

.profile-hero__eyebrow .profile-demo-badge {
  min-height: 16px;
  padding: 0 5px;
  font-size: 0.58rem;
  line-height: 16px;
  letter-spacing: 0.03em;
}

.profile-hero__name {
  margin-top: 2px;
  font-size: clamp(1.7rem, 4vw, 2.5rem);
  font-weight: 800;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.profile-hero__title {
  margin-top: 4px;
  font-size: 0.95rem;
  font-weight: 500;
  color: var(--q-primary);
}

.profile-hero__motto {
  margin-top: 8px;
  font-size: 0.9rem;
  font-style: italic;
  line-height: 1.45;
  color: color-mix(in srgb, currentColor 72%, transparent);
}

.profile-hero__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.profile-chip {
  margin: 0;
}

.profile-hero__actions {
  position: absolute;
  top: 14px;
  right: 14px;
  display: flex;
  align-items: center;
  gap: 2px;
}

/* endregion HERO */

/* region XP */

/*
 * Game-HUD: dunkler Rail (in Light + Dark lesbar), leuchtender Primary→Cyan-
 * Fill mit Shimmer/Streifen, schwebende Funken und XP-Wert direkt im Balken.
 * Alle Effekte sind rein dekorativ und respektieren `prefers-reduced-motion`.
 */
.profile-xp {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 24px 20px;
  background:
    radial-gradient(
      circle at 12% 0%,
      color-mix(in srgb, var(--q-primary) 16%, transparent),
      transparent 52%
    ),
    linear-gradient(
      180deg,
      color-mix(in srgb, #21daeb 5%, transparent),
      transparent 75%
    );
}

.profile-xp__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 18px;
}

.profile-xp__rank {
  display: flex;
  align-items: center;
  min-width: 0;
}

.profile-xp__rank-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.profile-xp__rank-caption {
  font-size: 0.62rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  line-height: 1.2;
  text-transform: uppercase;
  color: color-mix(in srgb, currentColor 62%, transparent);
}

.profile-xp__rank-value {
  font-size: clamp(1.35rem, 2.6vw, 1.75rem);
  font-weight: 900;
  letter-spacing: 0.015em;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
  color: var(--q-primary);
  background: linear-gradient(
    100deg,
    var(--q-primary) 0%,
    color-mix(in srgb, var(--q-primary) 55%, #21daeb) 55%,
    #21daeb 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(
    0 0 10px color-mix(in srgb, var(--q-primary) 45%, transparent)
  );
}

.profile-xp__meta {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.profile-xp__percent {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  padding: 3px 9px;
  border: 1px solid color-mix(in srgb, #21daeb 50%, transparent);
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.03em;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  color: #b9fbff;
  background: color-mix(in srgb, #06131d 82%, transparent);
  box-shadow:
    0 0 12px color-mix(in srgb, #21daeb 28%, transparent),
    0 1px 4px rgba(0, 0, 0, 0.25);
}

.profile-xp__next {
  font-size: 0.72rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: color-mix(in srgb, currentColor 68%, transparent);
}

.profile-xp__track {
  position: relative;
  isolation: isolate;
  height: 30px;
  padding: 3px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--q-primary) 52%, transparent);
  border-radius: 999px;
  background:
    linear-gradient(180deg, rgba(217, 246, 255, 0.12), transparent 42%),
    linear-gradient(180deg, #06101a, #0b1d29);
  box-shadow:
    inset 0 2px 6px rgba(0, 0, 0, 0.72),
    inset 0 -1px 0 rgba(255, 255, 255, 0.08),
    0 0 0 1px rgba(255, 255, 255, 0.04),
    0 6px 20px color-mix(in srgb, var(--q-primary) 24%, transparent);
}

.profile-xp__rail {
  position: absolute;
  inset: 3px;
  overflow: hidden;
  border-radius: 999px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent 55%),
    color-mix(in srgb, #030a12 70%, transparent);
}

.profile-xp__fill {
  position: relative;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--q-primary) 72%, #0a3d4a) 0%,
    var(--q-primary) 30%,
    #21daeb 72%,
    #b8fbff 100%
  );
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.55),
    inset 0 -2px 4px rgba(0, 0, 0, 0.28),
    0 0 14px color-mix(in srgb, #21daeb 65%, transparent),
    0 0 26px color-mix(in srgb, var(--q-primary) 42%, transparent);
  transition: width 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.profile-xp__fill-stripes {
  position: absolute;
  top: -10px;
  bottom: -10px;
  left: -30%;
  right: -30%;
  /*
   * Waagerechte Kachel (48 px Periode) + Skew erzeugt die schräge Welle.
   * Die Animation wandert exakt eine Kachelbreite (−48 px) → nahtloser Loop
   * ohne Schnittkante; die überstehenden Ränder werden vom Fill geclippt.
   */
  background-image: linear-gradient(
    90deg,
    transparent 0 10px,
    rgba(255, 255, 255, 0.34) 18px 27px,
    transparent 35px 48px
  );
  background-size: 48px 100%;
  background-repeat: repeat;
  animation: profile-xp-stripes 9s linear infinite;
  filter: blur(1px);
  transform: skewX(-22deg);
  opacity: 0.85;
  pointer-events: none;
}

.profile-xp__shine {
  position: absolute;
  top: -20%;
  bottom: -20%;
  left: -40%;
  width: 38%;
  background: linear-gradient(
    100deg,
    transparent,
    rgba(255, 255, 255, 0.72),
    transparent
  );
  filter: blur(2px);
  transform: skewX(-20deg);
  animation: profile-xp-shine 3.2s ease-in-out infinite;
}

.profile-xp__sparkles {
  position: absolute;
  inset: 3px;
  z-index: 2;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}

.profile-xp__sparkle {
  position: absolute;
  width: 9px;
  height: 9px;
  opacity: 0;
  background: #fff;
  clip-path: polygon(
    50% 0%, 61% 39%, 100% 50%, 61% 61%,
    50% 100%, 39% 61%, 0% 50%, 39% 39%
  );
  filter: drop-shadow(0 0 5px #8ef7ff);
  animation: profile-xp-twinkle 2.8s ease-in-out infinite;
}

.profile-xp__sparkle:nth-child(1) {
  top: 18%;
  left: 14%;
  animation-delay: 0s;
}

.profile-xp__sparkle:nth-child(2) {
  top: 58%;
  left: 29%;
  width: 7px;
  height: 7px;
  animation-delay: 0.7s;
}

.profile-xp__sparkle:nth-child(3) {
  top: 24%;
  left: 45%;
  animation-delay: 1.3s;
}

.profile-xp__sparkle:nth-child(4) {
  top: 60%;
  left: 61%;
  width: 7px;
  height: 7px;
  animation-delay: 0.25s;
}

.profile-xp__sparkle:nth-child(5) {
  top: 20%;
  left: 77%;
  animation-delay: 1.75s;
}

.profile-xp__sparkle:nth-child(6) {
  top: 56%;
  left: 91%;
  width: 6px;
  height: 6px;
  animation-delay: 2.15s;
}

.profile-xp__text {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 14px;
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.045em;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  color: #fff;
  text-shadow:
    0 1px 2px rgba(0, 0, 0, 0.9),
    0 0 10px rgba(0, 0, 0, 0.6);
  white-space: nowrap;
  pointer-events: none;
}

@keyframes profile-xp-stripes {
  from {
    background-position: 0 0;
  }

  to {
    background-position: -48px 0;
  }
}

@keyframes profile-xp-shine {
  0%,
  55% {
    left: -40%;
    opacity: 0;
  }

  62% {
    opacity: 1;
  }

  100% {
    left: 115%;
    opacity: 0;
  }
}

@keyframes profile-xp-twinkle {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }

  45% {
    opacity: 1;
    transform: scale(1.15) rotate(45deg);
  }
}

@media (max-width: 599px) {
  .profile-xp {
    padding: 14px 16px 18px;
  }

  .profile-xp__meta {
    justify-content: flex-start;
  }

  .profile-xp__track {
    height: 28px;
  }

  .profile-xp__text {
    font-size: 0.74rem;
    padding: 0 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .profile-xp__fill-stripes,
  .profile-xp__shine,
  .profile-xp__sparkle {
    animation: none;
  }

  .profile-xp__shine {
    display: none;
  }

  .profile-xp__fill {
    transition: none;
  }
}

/* endregion XP */

/* region FIELDS */

.profile-fields {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 18px 16px 24px;
}

.profile-fields__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.profile-add {
  width: 100%;
  padding: 18px 16px;
  border: 1.5px dashed color-mix(in srgb, currentColor 28%, transparent);
  border-radius: 14px;
  color: color-mix(in srgb, currentColor 72%, transparent);
  background: transparent;
  transition: border-color 0.16s ease, background 0.16s ease;
}

.profile-add:hover {
  border-color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}

/* Die globale Dark-Mode-Regel setzt Buttons einen grauen Rahmen.
   Für die "+"-Karte gewinnt bewusst der gestrichelte Profil-Rahmen. */
body.body--dark .q-page .profile-add {
  border: 1.5px dashed color-mix(in srgb, currentColor 28%, transparent);
}

body.body--dark .q-page .profile-add:hover {
  border-color: var(--q-primary);
}

.profile-add__content {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  text-align: left;
}

.profile-add__title {
  font-weight: 600;
}

.profile-add__caption {
  font-size: 0.74rem;
  color: color-mix(in srgb, currentColor 60%, transparent);
}

/* endregion FIELDS */

/* region EDITOR */

.profile-editor {
  width: min(94vw, 560px);
  max-width: 560px;
}

.profile-editor__avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.profile-editor__avatar-column {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.profile-editor__avatar-preview {
  display: inline-flex;
  border-radius: 50%;
  user-select: none;
}

.profile-editor__avatar-preview--editable {
  cursor: grab;
  touch-action: none;
}

.profile-editor__avatar-preview--editable:active {
  cursor: grabbing;
}

.profile-editor__zoom {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

/* endregion EDITOR */

@media (max-width: 599px) {
  .profile-hero {
    align-items: flex-start;
    padding-top: 52px;
  }

  .profile-hero__actions {
    top: 10px;
    right: 10px;
  }

  .profile-hero__info {
    flex-basis: 100%;
  }
}
</style>
