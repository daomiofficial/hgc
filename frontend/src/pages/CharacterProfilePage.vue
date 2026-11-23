<template>
  <q-page class="character-profile">
    <wrapper-card>
      <wrapper-header title="Charakter-Profil">
        <template #info>
          <div class="q-gutter-sm">
            <p class="q-mb-sm">
              <strong>Demo 0.1</strong> – das Profil verbindet persönliche
              Angaben mit Live-Zahlen aus deinen Tools.
            </p>
            <p class="q-mb-sm">
              Unter „Anzeigefelder“ kannst du beliebig viele Karten
              hinzufügen. Jede Karte hat oben links eine eigene Ansicht
              (Statistiken, Werte, Fokus-Skilltrees, Erfolge).
            </p>
            <p class="q-mb-none">
              Profil, Werte und Karten liegen lokal im Browser und laufen
              über denselben Speicher wie die übrigen HGC-Bereiche.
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
            alt="Profilbild"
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
            Charakterprofil
            <q-badge
              color="primary"
              outline
              label="Demo 0.1"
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
              Stufe {{ stats.level }}
            </q-chip>

            <q-chip
              dense
              icon="mdi-calendar-check-outline"
              class="profile-chip"
            >
              {{ stats.activeDays }} aktive Tage
            </q-chip>

            <q-chip
              dense
              icon="mdi-cake-variant-outline"
              class="profile-chip"
            >
              Dabei seit {{ joinedLabel }}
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
            aria-label="Profil bearbeiten"
            @click="openEditor"
          >
            <q-tooltip>Profil bearbeiten</q-tooltip>
          </q-btn>

          <q-btn
            class="profile-hero__action toolbar-btn"
            flat
            round
            dense
            icon="mdi-account-group"
            aria-label="Freunde öffnen"
            @click="friendsOpen = true"
          >
            <q-tooltip>Freunde</q-tooltip>
          </q-btn>

          <q-btn
            class="profile-hero__action toolbar-btn"
            flat
            round
            dense
            icon="mdi-link-variant"
            aria-label="Meine Links öffnen"
            to="/shares"
          >
            <q-tooltip>Meine Links</q-tooltip>
          </q-btn>

          <!-- Tracking-Punkte: zentrale Raten für XP/Mastery -->
          <q-btn
            class="profile-hero__action toolbar-btn"
            flat
            round
            dense
            icon="mdi-star-four-points"
            aria-label="Tracking-Punkte einstellen"
          >
            <q-tooltip>Tracking-Punkte</q-tooltip>

            <q-menu
              v-model="trackingMenuOpen"
              anchor="bottom right"
              self="top right"
              class="profile-tracking-menu"
              @before-show="loadTrackingDraft"
            >
              <div
                class="q-pa-md"
                style="width: 340px; max-width: 88vw"
              >
                <div class="row items-center q-mb-xs">
                  <q-icon
                    name="mdi-star-four-points"
                    color="primary"
                    size="20px"
                    class="q-mr-sm"
                  />

                  <div class="text-subtitle1">
                    Tracking-Punkte
                  </div>
                </div>

                <div class="text-caption text-grey-7 q-mb-md">
                  Gilt für neue Buchungen. Bereits geloggte Einträge
                  behalten ihren Wert.
                </div>

                <q-input
                  v-model="trackingDraft.pointsPerMinute"
                  type="number"
                  dense
                  outlined
                  min="0"
                  max="999"
                  step="1"
                  label="Punkte pro Minute"
                  hint="Wissen = XP · Workout = Mastery · Rezept = 1 Minute"
                  class="q-mb-sm"
                  @blur="normalizeTrackingField('pointsPerMinute')"
                />

                <q-input
                  v-model="trackingDraft.pointsPerRep"
                  type="number"
                  dense
                  outlined
                  min="0"
                  max="999"
                  step="1"
                  label="Punkte pro Rep"
                  hint="Reps = Mastery · Food-Eintrag = 1 Rep"
                  @blur="normalizeTrackingField('pointsPerRep')"
                />

                <div class="text-caption text-grey-7 q-mt-xs">
                  Nutrition: ein Lebensmittel-Eintrag zählt wie 1 Rep, ein
                  Rezept wie 1 Minute.
                </div>

                <div class="text-caption text-grey-7">
                  Nur ganze Zahlen (0–999).
                </div>

                <q-checkbox
                  v-model="trackingDraft.animateIndividually"
                  dense
                  class="q-mt-md"
                  label="Skillpunkte einzeln animieren"
                />

                <div class="text-caption text-grey-7">
                  Aktiv: 20 XP erscheinen als 20 × „+1 XP“. Aus: eine
                  gesammelte Zahl „+20 XP“.
                </div>

                <q-toggle
                  v-model="trackingDraft.trackCharacterPoints"
                  dense
                  class="q-mt-md"
                  label="Charakterpunkte tracken"
                />

                <div class="text-caption text-grey-7">
                  An: Videos öffnen „Fortschritt loggen“ (Duration, Video-
                  Dauer vorbelegt). Aus: einfacher Video-Track mit
                  Nutzung/Kategorie.
                </div>

                <div class="row items-center q-mt-md">
                  <q-btn
                    flat
                    dense
                    no-caps
                    color="primary"
                    :label="`Standard (${DEFAULT_POINTS_PER_MINUTE} / ${DEFAULT_POINTS_PER_REP})`"
                    @click="resetTrackingDraft"
                  />

                  <q-space/>

                  <q-btn
                    flat
                    dense
                    no-caps
                    label="Abbrechen"
                    @click="trackingMenuOpen = false"
                  />

                  <q-btn
                    unelevated
                    dense
                    no-caps
                    color="primary"
                    label="Speichern"
                    :loading="savingTrackingSettings"
                    @click="saveTrackingSettings"
                  />
                </div>
              </div>
            </q-menu>
          </q-btn>
        </div>
      </div>

      <div class="profile-xp">
        <div class="profile-xp__head">
          <span>Level {{ stats.level }}</span>
          <span>{{ stats.levelXp }} / {{ stats.xpPerLevel }} XP</span>
        </div>

        <q-linear-progress
          :value="stats.levelProgress"
          color="primary"
          size="10px"
          rounded
          track-color="transparent"
          class="profile-xp__bar"
        />
      </div>

      <q-separator/>

      <!-- SECTION: Anzeigefelder -->
      <div class="profile-fields">
        <div class="profile-fields__head">
          <div>
            <div class="text-subtitle1 text-weight-medium">
              Anzeigefelder
            </div>

            <div class="text-caption text-grey-7">
              Deine Profilkarten – frei kombinierbar.
            </div>
          </div>

          <q-badge
            color="grey-7"
            outline
            :label="`${store.fields.length} Karten`"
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
          aria-label="Anzeigefeld hinzufügen"
        >
          <div class="profile-add__content">
            <q-icon name="add" size="28px" />

            <div>
              <div class="profile-add__title">
                Anzeigefeld hinzufügen
              </div>
              <div class="profile-add__caption">
                Statistiken, Werte, Charakterpunkte, Fokus-Skilltrees oder Erfolge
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
                Ansicht wählen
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
                  <q-item-label>{{ type.label }}</q-item-label>
                  <q-item-label caption>
                    {{ type.description }}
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
            <div class="text-h6">Profil bearbeiten</div>
            <div class="text-caption text-grey-7">
              Alles bleibt lokal auf diesem Gerät (und im Cloud-Sync).
            </div>
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Schließen"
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
                    alt="Profilbild"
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
                Bild ziehen · Mausrad oder Slider zum Zoomen
              </div>
            </div>

            <div class="col">
              <q-file
                v-model="avatarFile"
                accept="image/*"
                dense
                outlined
                clearable
                label="Profilbild"
                @update:model-value="handleAvatarFile"
              >
                <template #prepend>
                  <q-icon name="mdi-image-outline" />
                </template>
              </q-file>

              <div class="text-caption text-grey-7 q-mt-xs">
                Wird auf 512 px verkleinert und im Profil gespeichert.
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
                  aria-label="Profilbild zoomen"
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
              label="Ausschnitt zurücksetzen"
              @click="resetAvatarFit"
            />

            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              color="negative"
              icon="mdi-image-off-outline"
              label="Bild entfernen"
              @click="removeAvatar"
            />
          </div>

          <q-input
            v-model="draft.name"
            dense
            outlined
            label="Anzeigename (öffentlich)"
            hint="Gilt für Profil, Freunde, Chat und Challenges."
            maxlength="40"
          />

          <q-input
            v-model="draft.title"
            dense
            outlined
            label="Titel / Klasse"
            maxlength="80"
            hint="z.B. Growth Seeker, Breathwork-Pionier"
          />

          <q-input
            v-model="draft.motto"
            dense
            outlined
            autogrow
            label="Motto"
            maxlength="180"
          />
        </q-card-section>

        <q-separator/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="showEditor = false"
          />

          <q-btn
            class="toolbar-btn"
            unelevated
            color="primary"
            no-caps
            label="Speichern"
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
import {storeToRefs} from 'pinia'
import {Notify} from 'quasar'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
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
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {calculateCharacterPointTotals} from '@/utils/skilltree/skillPoints'
import {PROFILE_FIELD_TYPES} from '@/data/profile/profileFieldTypes'
import {
  pushPublicProfile,
  syncPublicProfile
} from '@/services/profile/publicProfile'
import {
  DEFAULT_POINTS_PER_MINUTE,
  DEFAULT_POINTS_PER_REP,
  getTrackCharacterPoints,
  getTrackingDisplay,
  getTrackingRates,
  normalizeTrackingPoints,
  setTrackCharacterPoints,
  setTrackingDisplay,
  setTrackingRates
} from '@/services/skilltree/trackingRewardSettings'
import {useFriendsStore} from '@/stores/challenges/storeFriends'

const store = useCharacterProfileStore()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const questStatisticsStore = useStoreQuestStatistics()
const nutritionStore = useStoreNutrition()
const skillTreeStore = useSkillTreeStore()
const skillTreeSettingsStore = useSkillTreeSettingsStore()
const friendsStore = useFriendsStore()

const {stats} = useCharacterStats()

const characterPointValues = computed(() =>
  calculateCharacterPointTotals({
    trees: skillTreeStore.savedTrees?.trees ?? {},
    treePointStats: skillTreeSettingsStore.skillTreePointStats,
    masteryDefaultDisplay:
      skillTreeSettingsStore.skillProgressDefaultDisplay
  })
)

const showEditor = ref(false)
const draft = ref({})
const avatarFile = ref(null)
const savingProfile = ref(false)

const friendsOpen = ref(false)
const friendChallengeOpen = ref(false)
const friendChallengeTarget = ref(null)
const friendChatOpen = ref(false)
const friendChatTarget = ref(null)

// Tracking-Punkte: Menü-Zustand liegt im gemeinsamen Store, damit eine
// Questline-Antwort das Profil direkt aufklappen kann.
const {profileTrackingOpen: trackingMenuOpen} = storeToRefs(useStoreUiSurfaces())
const savingTrackingSettings = ref(false)
const trackingDraft = ref({
  pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
  pointsPerRep: DEFAULT_POINTS_PER_REP,
  animateIndividually: false,
  trackCharacterPoints: true
})

// Bildausschnitt im Dialog: Pointer-Drag + Mausrad/Slider.
const avatarEditorRef = ref(null)
const avatarDrag = ref(null)

// Beim ersten Ziehen ohne Zoom wird leicht hineingezoomt. Sonst wäre bei
// scale = 1 kein Versatz möglich und der Drag würde unsichtbar bleiben.
const AVATAR_DRAG_ZOOM = 1.4

const initials = computed(() => makeInitials(store.profile.name))

const joinedLabel = computed(() => {
  const date = new Date(store.profile.createdAt)

  if (Number.isNaN(date.getTime())) {
    return '–'
  }

  return date.toLocaleDateString('de-DE', {dateStyle: 'medium'})
})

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

/**
 * Lädt die zentralen Tracking-Raten in den Menü-Entwurf.
 * Wird bei jedem Öffnen des Menüs aufgerufen, damit der Stand frisch ist.
 */
function loadTrackingDraft() {
  trackingDraft.value = {
    ...getTrackingRates(),
    ...getTrackingDisplay(),
    trackCharacterPoints: getTrackCharacterPoints()
  }
}

/**
 * Setzt den Entwurf auf die Standardwerte zurück (noch nicht gespeichert).
 */
function resetTrackingDraft() {
  trackingDraft.value = {
    pointsPerMinute: DEFAULT_POINTS_PER_MINUTE,
    pointsPerRep: DEFAULT_POINTS_PER_REP,
    animateIndividually: false,
    trackCharacterPoints: true
  }
}

/**
 * Erzwingt eine ganze Zahl im Entwurf (0–999).
 *
 * @param {'pointsPerMinute'|'pointsPerRep'} field
 */
function normalizeTrackingField(field) {
  const fallback = field === 'pointsPerMinute'
    ? DEFAULT_POINTS_PER_MINUTE
    : DEFAULT_POINTS_PER_REP

  trackingDraft.value[field] = normalizeTrackingPoints(
    trackingDraft.value[field],
    fallback
  )
}

/**
 * Speichert beide Raten zentral im Skilltree-Settings-Store.
 */
async function saveTrackingSettings() {
  if (savingTrackingSettings.value) {
    return
  }

  savingTrackingSettings.value = true

  try {
    const saved = await setTrackingRates(trackingDraft.value)

    await setTrackingDisplay({
      animateIndividually: trackingDraft.value.animateIndividually
    })

    await setTrackCharacterPoints(trackingDraft.value.trackCharacterPoints)

    trackingDraft.value = {
      ...saved,
      animateIndividually: trackingDraft.value.animateIndividually,
      trackCharacterPoints: trackingDraft.value.trackCharacterPoints
    }
    trackingMenuOpen.value = false

    Notify.create({
      type: 'positive',
      message: `Tracking: ${saved.pointsPerMinute} Punkte/Minute, ` +
        `${saved.pointsPerRep} pro Rep.`,
      timeout: 2600
    })
  } catch (error) {
    console.error('[Profile] Tracking-Raten speichern fehlgeschlagen:', error)

    Notify.create({
      type: 'negative',
      message: 'Die Tracking-Werte konnten nicht gespeichert werden.',
      timeout: 3200
    })
  } finally {
    savingTrackingSettings.value = false
  }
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
    await store.updateProfile(draft.value)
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
      message: 'Profil konnte nicht gespeichert werden',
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
    image.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'))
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
      message: 'Bild konnte nicht verarbeitet werden',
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

.profile-xp {
  padding: 10px 24px 18px;
}

.profile-xp__head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
  font-size: 0.76rem;
  font-variant-numeric: tabular-nums;
  color: color-mix(in srgb, currentColor 65%, transparent);
}

.profile-xp__bar {
  background: color-mix(in srgb, currentColor 12%, transparent);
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
