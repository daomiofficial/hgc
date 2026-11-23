<template>
  <q-dialog
    v-model="open"
    seamless
    position="bottom"
    class="chat-dialog"
  >
    <q-card
      class="chat-window"
      :class="[
        `chat-window--${design}`,
        {'chat-window--transparent': backgroundTransparent}
      ]"
      :style="designStyles"
    >
      <!-- SECTION: Header -->
      <div class="chat-window__header">
        <q-btn
          class="toolbar-btn chat-window__settings-btn"
          flat
          round
          dense
          icon="mdi-cog-outline"
          aria-label="Chat-Design öffnen"
        >
          <q-tooltip>Chat-Design</q-tooltip>

          <q-menu
            anchor="bottom left"
            self="top left"
            :offset="[0, 4]"
          >
            <q-list class="chat-settings">
              <q-item-label header>
                Design
              </q-item-label>

              <q-item>
                <q-select
                  v-model="design"
                  :options="CHAT_BUBBLE_DESIGNS"
                  option-label="label"
                  option-value="id"
                  emit-value
                  map-options
                  dense
                  outlined
                  options-dense
                  class="full-width chat-settings__select"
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
              </q-item>

              <q-item v-if="design === 'custom'">
                <div class="full-width q-gutter-y-sm">
                  <ColorInputField
                    v-model="customOwnColor"
                    label="Eigene Farbe"
                    :default-color="defaultOwnColor"
                    dense
                    @resetColor="resetOwnColor"
                  />

                  <ColorInputField
                    v-model="customFriendColor"
                    label="Farbe Gegenüber"
                    :default-color="DEFAULT_CHAT_BUBBLE_FRIEND_COLOR"
                    dense
                    @resetColor="resetFriendColor"
                  />
                </div>
              </q-item>

              <q-item-label caption class="q-px-sm q-pb-sm">
                E2E-Demo · Schlüssel nur in diesem Browser · Verlauf 30 Tage
              </q-item-label>

              <q-separator spaced />

              <q-item tag="label" class="chat-settings__toggle">
                <q-item-section>
                  <q-item-label>Background transparency</q-item-label>
                  <q-item-label caption>
                    Sterne scheinen im Overlay-Modus durch
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <q-toggle
                    v-model="backgroundTransparent"
                    dense
                    color="primary"
                  />
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

        <q-avatar
          size="34px"
          :color="friendAvatar ? undefined : 'primary'"
          :text-color="friendAvatar ? undefined : 'white'"
          class="chat-window__friend-avatar"
        >
          <img
            v-if="friendAvatar"
            :src="friendAvatar"
            alt=""
            class="chat-window__friend-avatar-image"
          />

          <template v-else>{{ friendInitials }}</template>
        </q-avatar>

        <div class="chat-window__identity">
          <div class="chat-window__name">
            {{ friendName }}
          </div>

          <div class="chat-window__subline">
            <q-icon name="mdi-lock-outline" size="12px" />
            E2E-Demo · 30 Tage
          </div>
        </div>

        <q-space/>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Chat schließen"
          @click="open = false"
        >
          <q-tooltip>Chat schließen</q-tooltip>
        </q-btn>
      </div>

      <q-separator/>

      <!-- SECTION: Messages -->
      <div
        ref="messageListRef"
        class="chat-window__messages"
      >
        <div
          v-if="keyStatus === 'locked'"
          class="chat-window__state"
        >
          <q-icon name="mdi-lock-outline" size="30px" color="warning" />

          <div>
            {{ chatError || 'Chat ist gesperrt.' }}
            <br />
            Gib die Passphrase ein, um fortzufahren.
          </div>

          <q-btn
            class="toolbar-btn"
            flat
            dense
            no-caps
            color="primary"
            icon="mdi-lock-open-outline"
            label="Passphrase eingeben"
            @click="retryChat"
          />
        </div>

        <div
          v-else-if="chatLoading || keyStatus === 'preparing'"
          class="chat-window__state"
        >
          <q-spinner color="primary" size="24px" />
          <span>Chat wird vorbereitet …</span>
        </div>

        <div
          v-else-if="keyStatus === 'friend-key-missing'"
          class="chat-window__state"
        >
          <q-icon name="mdi-key-alert-outline" size="30px" color="warning" />

          <div>
            Dein Freund hat den Chat noch nicht geöffnet.
            Sein Chat-Schlüssel fehlt noch.
          </div>

          <q-btn
            class="toolbar-btn"
            flat
            dense
            no-caps
            color="primary"
            icon="refresh"
            label="Erneut prüfen"
            :loading="chatLoading"
            @click="retryChat"
          />
        </div>

        <div
          v-else-if="keyStatus === 'error'"
          class="chat-window__state"
        >
          <q-icon name="mdi-alert-circle-outline" size="30px" color="negative" />
          <div>{{ chatError || 'Chat konnte nicht geöffnet werden.' }}</div>
        </div>

        <template v-else>
          <div
            v-if="chatError"
            class="chat-window__error"
          >
            {{ chatError }}
          </div>

          <div
            v-if="hasOlderMessages"
            class="chat-window__history"
          >
            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              icon="mdi-history"
              label="Ältere Nachrichten laden"
              :loading="loadingOlder"
              @click="loadOlderMessages"
            />
          </div>

          <div
            v-for="message in displayMessages"
            :key="message.id"
            class="chat-message"
            :class="{
              'chat-message--own': message.own,
              'chat-message--failed': message.decryptFailed
            }"
          >
            <q-avatar
              v-if="!message.own"
              size="28px"
              color="grey-7"
              text-color="white"
              class="chat-message__avatar"
            >
              <q-icon name="mdi-account" size="18px" />
            </q-avatar>

            <div
              class="chat-message__bubble"
              :style="bubbleStyles[message.id]"
            >
              <div
                v-if="message.parsed.text"
                class="chat-message__text"
              >
                <template
                  v-for="(part, partIndex) in linkifyText(message.parsed.text)"
                  :key="partIndex"
                >
                  <a
                    v-if="part.href"
                    :href="part.href"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="chat-message__link"
                  >{{ part.text }}</a>

                  <span v-else>{{ part.text }}</span>
                </template>
              </div>

              <ChatAttachmentChip
                v-if="message.parsed.attachment"
                :attachment="message.parsed.attachment"
                :own="message.own"
                @open="openChallenge(message.parsed.attachment)"
              />
            </div>

            <q-avatar
              v-if="message.own"
              size="28px"
              color="primary"
              text-color="white"
              class="chat-message__avatar"
            >
              <q-icon name="mdi-account" size="18px" />
            </q-avatar>
          </div>

          <div
            v-if="messages.length === 0 && keyStatus === 'ready'"
            class="chat-window__state chat-window__state--empty"
          >
            <q-icon name="mdi-message-text-outline" size="30px" color="grey-6" />

            <div>
              Noch keine Nachrichten.
              Schreib die erste.
            </div>
          </div>
        </template>
      </div>

      <q-separator/>

      <!-- SECTION: Composer -->
      <div class="chat-window__composer">
        <ChatAttachmentChip
          v-if="pendingAttachment"
          :attachment="pendingAttachment"
          removable
          class="chat-window__pending"
          @remove="clearAttachment"
        />

        <div class="chat-window__composer-row">
          <q-btn
            class="toolbar-btn chat-window__tool"
            flat
            round
            dense
            icon="mdi-paperclip"
            aria-label="Anhang hinzufügen"
            :disable="keyStatus !== 'ready'"
          >
            <q-tooltip>Anhang</q-tooltip>

            <q-menu
              anchor="top left"
              self="bottom left"
              :offset="[0, -4]"
            >
              <q-list style="min-width: 230px">
                <q-item-label header>
                  Anhang hinzufügen
                </q-item-label>

                <q-item
                  clickable
                  v-close-popup
                  @click="addDemoAttachment('skilltree')"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-sitemap-outline" />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>Skilltree</q-item-label>
                    <q-item-label caption>
                      Demo-Skilltree anhängen
                    </q-item-label>
                  </q-item-section>
                </q-item>

                <q-item
                  clickable
                  v-close-popup
                  @click="addDemoAttachment('workout')"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-dumbbell" />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>Workout</q-item-label>
                    <q-item-label caption>
                      Demo-Workout anhängen
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>

          <q-input
            v-model="draftMessage"
            type="textarea"
            autogrow
            dense
            borderless
            :maxlength="composerLimit"
            :disable="keyStatus !== 'ready'"
            class="chat-window__input"
            placeholder="Nachricht schreiben …"
            aria-label="Nachricht schreiben"
            @keydown.enter.exact.prevent="sendMessage"
          >
            <template #append>
              <span
                v-if="draftMessage.length > 0"
                class="chat-window__counter"
              >
                {{ draftMessage.length }}/{{ composerLimit }}
              </span>
            </template>
          </q-input>

          <q-btn
            class="toolbar-btn chat-window__tool"
            flat
            round
            dense
            icon="mdi-sword-cross"
            aria-label="Challenge anhängen"
            :disable="keyStatus !== 'ready'"
            @click="challengeOpen = true"
          >
            <q-tooltip>Challenge</q-tooltip>
          </q-btn>

          <q-btn
            class="toolbar-btn chat-window__send"
            unelevated
            round
            dense
            color="primary"
            icon="mdi-send"
            aria-label="Nachricht senden"
            :loading="sending"
            :disable="!canSend"
            @click="sendMessage"
          >
            <q-tooltip>Nachricht senden</q-tooltip>
          </q-btn>
        </div>
      </div>

      <!-- SECTION: Passphrase (Chat-Backup / neues Gerät) -->
      <div
        v-if="passphraseMode"
        class="chat-window__passphrase"
        @keydown.enter.prevent="submitPassphrase"
      >
        <div class="chat-window__passphrase-card">
          <q-icon
            name="mdi-lock-outline"
            size="28px"
            color="primary"
          />

          <div class="chat-window__passphrase-title">
            {{
              passphraseMode === 'setup'
                ? 'Chat-Backup sichern'
                : 'Chat entsperren'
            }}
          </div>

          <p class="chat-window__passphrase-text">
            <template v-if="passphraseMode === 'setup'">
              Lege eine Passphrase fest, damit du den Chat auf anderen
              Geräten entsperren kannst. Sie verlässt dieses Gerät nie.
            </template>

            <template v-else>
              Dieses Gerät kennt den Chat-Schlüssel noch nicht. Gib die
              Passphrase ein, die du auf deinem ersten Gerät festgelegt hast.
            </template>
          </p>

          <q-input
            v-model="passphrase"
            type="password"
            dense
            outlined
            autocomplete="off"
            label="Passphrase"
            class="chat-window__passphrase-input"
            :error="Boolean(passphraseError)"
            :error-message="passphraseError"
          />

          <q-input
            v-if="passphraseMode === 'setup'"
            v-model="passphraseRepeat"
            type="password"
            dense
            outlined
            autocomplete="off"
            label="Passphrase wiederholen"
            class="chat-window__passphrase-input"
          />

          <div class="chat-window__passphrase-actions">
            <q-btn
              class="toolbar-btn"
              flat
              dense
              no-caps
              :label="passphraseMode === 'setup' ? 'Ohne Backup' : 'Abbrechen'"
              @click="cancelPassphrase"
            />

            <q-btn
              class="toolbar-btn"
              color="primary"
              unelevated
              dense
              no-caps
              :label="passphraseMode === 'setup'
                ? 'Sichern & öffnen'
                : 'Entsperren'"
              @click="submitPassphrase"
            />
          </div>
        </div>
      </div>
    </q-card>
  </q-dialog>

  <CloudChallengeDialog
    v-model="challengeOpen"
    :friend="friend"
    draft-only
    @draft="attachChallenge"
  />
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {useRouter} from 'vue-router'
import {Notify} from 'quasar'
import {useI18n} from 'vue-i18n'

import ColorInputField from '@/components/general/ColorInputField.vue'
import ChatAttachmentChip from '@/components/challenges/ChatAttachmentChip.vue'
import CloudChallengeDialog from '@/components/challenges/CloudChallengeDialog.vue'
import {useFriendChat} from '@/composables/useFriendChat'
import {useStoreConfig} from '@/stores/storeConfig'
import {useCloudChallengesStore} from '@/stores/challenges/storeCloudChallenges'
import {
  CHAT_BUBBLE_DESIGNS,
  CHAT_BUBBLE_DESIGN_IDS,
  DEFAULT_CHAT_BUBBLE_DESIGN,
  DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
} from '@/data/challenges/chatBubbleDesigns'
import {
  CHAT_ATTACHMENT_DEMOS,
  chatPayloadOverhead,
  fitChatPayload,
  parseChatPayload
} from '@/data/challenges/chatAttachments'
import {
  CHALLENGE_MODE_COOP,
  CHALLENGE_TYPE_CHECKIN
} from '@/data/challenges/challengeData'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  friend: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['update:modelValue'])

// region CONSTANTS

const MAX_MESSAGE_LENGTH = 2000

// endregion CONSTANTS

// region VARIABLES

const storeConfig = useStoreConfig()
const cloudChallengesStore = useCloudChallengesStore()
const router = useRouter()
const {t} = useI18n()

const {
  messages,
  loading: chatLoading,
  loadingOlder,
  sending,
  error: chatError,
  keyStatus,
  hasMore: hasOlderMessages,
  connect: connectChat,
  disconnect: disconnectChat,
  loadOlderMessages: loadOlderChatMessages,
  send: sendChat
} = useFriendChat()

const draftMessage = ref('')
const messageListRef = ref(null)

const pendingAttachment = ref(null)
// Vollständige Challenge-Konfiguration aus dem Dialog. Sie wird erst beim
// Senden angelegt – Verwerfen bleibt damit folgenlos.
const pendingChallengePayload = ref(null)
// Bereits angelegte Challenge: ein Sendefehler darf keine zweite erzeugen.
const createdChallengeId = ref('')
const sendingChallenge = ref(false)
const challengeOpen = ref(false)

const displayMessages = computed(
  () => messages.value.map(message => ({
    ...message,
    parsed: parseChatPayload(message.text)
  }))
)

const composerLimit = computed(() => {
  if (!pendingAttachment.value) {
    return MAX_MESSAGE_LENGTH
  }

  return Math.max(
    0,
    MAX_MESSAGE_LENGTH - chatPayloadOverhead(pendingAttachment.value)
  )
})

const canSend = computed(
  () => keyStatus.value === 'ready' &&
    (Boolean(draftMessage.value.trim()) || Boolean(pendingAttachment.value))
)

const passphraseMode = ref('')
const passphrase = ref('')
const passphraseRepeat = ref('')
const passphraseError = ref('')

let passphraseResolver = null

const design = computed({
  get: () => CHAT_BUBBLE_DESIGN_IDS.includes(storeConfig.settings.chatBubbleDesign)
    ? storeConfig.settings.chatBubbleDesign
    : DEFAULT_CHAT_BUBBLE_DESIGN,
  set: value => {
    if (CHAT_BUBBLE_DESIGN_IDS.includes(value)) {
      storeConfig.settings.chatBubbleDesign = value
    }
  }
})

const defaultOwnColor = computed(
  () => String(storeConfig.activeColorPrimary || '#7c3aed').trim()
    || '#7c3aed'
)

const customOwnColor = computed({
  get: () => String(
    storeConfig.settings.chatBubbleOwnColor || defaultOwnColor.value
  ),
  set: value => {
    storeConfig.settings.chatBubbleOwnColor = value
  }
})

const customFriendColor = computed({
  get: () => String(
    storeConfig.settings.chatBubbleFriendColor
      || DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
  ),
  set: value => {
    storeConfig.settings.chatBubbleFriendColor = value
  }
})

/**
 * Default ist die solide Fläche; nur ein explizites true schaltet auf
 * den halbtransparenten Modus.
 */
const backgroundTransparent = computed({
  get: () => storeConfig.settings.chatBackgroundTransparent === true,
  set: value => {
    storeConfig.settings.chatBackgroundTransparent = value === true
  }
})

function resetOwnColor() {
  storeConfig.settings.chatBubbleOwnColor = defaultOwnColor.value
}

function resetFriendColor() {
  storeConfig.settings.chatBubbleFriendColor = DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
}

/**
 * Einfache Hex-Verarbeitung für Custom-Farben (3/6/8 Stellen).
 * Kein vollständiger CSS-Parser – reicht für ColorInputField-Werte.
 */
function hexRgb(color) {
  const raw = String(color || '').trim().replace(/^#/, '')

  if (!/^[0-9a-f]{3,8}$/i.test(raw)) {
    return null
  }

  let hex = raw.slice(0, 6)

  if (raw.length === 3) {
    hex = raw.split('').map(char => char + char).join('')
  }

  if (hex.length !== 6) {
    return null
  }

  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16)
  }
}

function complementaryColor(color) {
  const rgb = hexRgb(color)

  if (!rgb) {
    return '#7c3aed'
  }

  const channel = value => (255 - value)
    .toString(16)
    .padStart(2, '0')

  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}`
}

function readableTextColor(color) {
  const rgb = hexRgb(color)

  if (!rgb) {
    return '#ffffff'
  }

  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255

  return luminance > 0.55 ? '#111111' : '#ffffff'
}

const designStyles = computed(() => {
  if (design.value === 'complementary') {
    return {
      '--chat-complement-color': complementaryColor(defaultOwnColor.value)
    }
  }

  if (design.value === 'custom') {
    return {
      '--chat-custom-own': customOwnColor.value,
      '--chat-custom-friend': customFriendColor.value,
      '--chat-custom-own-text': readableTextColor(customOwnColor.value),
      '--chat-custom-friend-text': readableTextColor(customFriendColor.value)
    }
  }

  return {}
})

const open = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const friendName = computed(
  () => String(props.friend?.displayName || '').trim() || 'Freund'
)

const friendAvatar = computed(
  () => String(props.friend?.avatar || '').trim()
)

/**
 * Bis zu zwei Initialen als Fallback, analog zur Profilseite.
 *
 * @param {string} name Anzeigename
 * @returns {string} Initialen oder '?'
 */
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

const friendInitials = computed(() => makeInitials(props.friend?.displayName))

/**
 * Zerlegt reinen Text in Text- und Link-Teile. Es wird kein HTML
 * gerendert: Links werden als echte <a>-Tags ausgegeben, der Rest bleibt
 * escaped.
 */
function linkifyText(text) {
  const source = String(text || '')
  const pattern = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi
  const parts = []
  let lastIndex = 0

  for (const match of source.matchAll(pattern)) {
    if (match.index > lastIndex) {
      parts.push({
        text: source.slice(lastIndex, match.index)
      })
    }

    let label = match[0]
    let trailing = ''

    while (/[.,!?;:)\]}]+$/.test(label)) {
      trailing = label.slice(-1) + trailing
      label = label.slice(0, -1)
    }

    if (label) {
      parts.push({
        text: label,
        href: label.startsWith('www.') ? `https://${label}` : label
      })
    }

    if (trailing) {
      parts.push({text: trailing})
    }

    lastIndex = match.index + match[0].length
  }

  if (lastIndex < source.length) {
    parts.push({text: source.slice(lastIndex)})
  }

  return parts.length > 0 ? parts : [{text: source}]
}

/**
 * Regenbogen läuft über alle eigenen Nachrichten von oben nach unten.
 * Jede Bubble bekommt den passenden Ausschnitt des Farbverlaufs, damit
 * kein Sprung zwischen zwei eigenen Nachrichten entsteht.
 */
function rainbowHue(index, total) {
  return Math.round((index / Math.max(total, 1)) * 330)
}

const bubbleStyles = computed(() => {
  const mode = design.value

  if (mode !== 'rainbow' && mode !== 'double-rainbow') {
    return {}
  }

  const ownMessages = messages.value.filter(message => message.own)
  const friendMessages = messages.value.filter(message => !message.own)
  const styles = {}

  ownMessages.forEach((message, index) => {
    const start = rainbowHue(index, ownMessages.length)
    const end = rainbowHue(index + 1, ownMessages.length)

    styles[message.id] = {
      background: `linear-gradient(180deg, hsl(${start} 72% 60%), `
        + `hsl(${end} 72% 60%))`,
      color: '#111'
    }
  })

  if (mode === 'double-rainbow') {
    friendMessages.forEach((message, index) => {
      const start = rainbowHue(index, friendMessages.length)
      const end = rainbowHue(index + 1, friendMessages.length)

      styles[message.id] = {
        background: `linear-gradient(180deg, `
          + `hsl(${start} 65% 58% / 0.18), `
          + `hsl(${end} 65% 58% / 0.18))`
      }
    })
  }

  return styles
})

// endregion VARIABLES

// region LIFECYCLE HOOKS

watch(
  [() => props.modelValue, () => props.friend?.userId],
  async ([isOpen]) => {
    if (!isOpen) {
      cancelPassphrase()
      pendingAttachment.value = null
      pendingChallengePayload.value = null
      createdChallengeId.value = ''
      challengeOpen.value = false
      disconnectChat()
      return
    }

    draftMessage.value = ''
    pendingAttachment.value = null
    pendingChallengePayload.value = null
    createdChallengeId.value = ''
    challengeOpen.value = false

    await connectChat(props.friend, {requestPassphrase})
    await scrollToBottom()
  },
  {immediate: true}
)

watch(composerLimit, limit => {
  if (draftMessage.value.length > limit) {
    draftMessage.value = draftMessage.value.slice(0, limit)
  }
})

watch(
  () => messages.value.length,
  async (next, previous) => {
    if (!props.modelValue || next <= previous) {
      return
    }

    await nextTick()

    const element = messageListRef.value

    if (!element) {
      return
    }

    const distance = element.scrollHeight
      - element.scrollTop
      - element.clientHeight

    if (distance < 140) {
      element.scrollTop = element.scrollHeight
    }
  }
)

// endregion LIFECYCLE HOOKS

// region FUNCTIONS

async function scrollToBottom() {
  await nextTick()

  const element = messageListRef.value

  if (element) {
    element.scrollTop = element.scrollHeight
  }
}

/**
 * Lädt die nächste ältere Seite und hält die aktuelle Scrollposition,
 * damit der gerade gelesene Inhalt nicht wegspringt.
 */
async function loadOlderMessages() {
  const element = messageListRef.value
  const previousHeight = element?.scrollHeight ?? 0
  const previousTop = element?.scrollTop ?? 0

  await loadOlderChatMessages()

  await nextTick()

  if (element) {
    element.scrollTop = element.scrollHeight - previousHeight + previousTop
  }
}

async function retryChat() {
  await connectChat(props.friend, {requestPassphrase})
  await scrollToBottom()
}

/**
 * Wird vom Chat-Composable aufgerufen, wenn eine Passphrase nötig ist.
 * Liefert die Eingabe als Promise; null = abgebrochen.
 *
 * @param {{mode: string, error?: string}} context setup oder unlock
 * @returns {Promise<string|null>}
 */
function requestPassphrase(context = {}) {
  if (passphraseResolver) {
    passphraseResolver(null)
    passphraseResolver = null
  }

  passphraseMode.value = context.mode === 'setup' ? 'setup' : 'unlock'
  passphrase.value = ''
  passphraseRepeat.value = ''
  passphraseError.value = context.error || ''

  return new Promise(resolve => {
    passphraseResolver = resolve
  })
}

function resolvePassphrase(value) {
  const resolve = passphraseResolver

  passphraseResolver = null
  passphraseMode.value = ''
  passphrase.value = ''
  passphraseRepeat.value = ''
  passphraseError.value = ''

  resolve?.(value)
}

function cancelPassphrase() {
  if (!passphraseResolver) {
    return
  }

  resolvePassphrase(null)
}

function submitPassphrase() {
  const value = String(passphrase.value || '')

  if (!value) {
    passphraseError.value = 'Bitte eine Passphrase eingeben.'
    return
  }

  if (passphraseMode.value === 'setup') {
    if (value.length < 8) {
      passphraseError.value = 'Mindestens 8 Zeichen.'
      return
    }

    if (value !== passphraseRepeat.value) {
      passphraseError.value = 'Die Passphrasen stimmen nicht überein.'
      return
    }
  }

  resolvePassphrase(value)
}

/**
 * Hängt einen festen Demo-Anhang (Skilltree/Workout) an den Composer.
 *
 * @param {string} type Anhang-Typ
 */
function addDemoAttachment(type) {
  const demo = CHAT_ATTACHMENT_DEMOS[type]

  if (!demo) {
    return
  }

  pendingAttachment.value = {...demo}
}

function clearAttachment() {
  pendingAttachment.value = null
  pendingChallengePayload.value = null
  createdChallengeId.value = ''
}

/**
 * Kurze Beschreibung einer Challenge für die Anhang-Karte.
 *
 * @param {Object} payload Payload aus dem Challenge-Dialog
 * @returns {string} Anzeigetext
 */
function challengeSubtitle(payload) {
  const parts = [
    payload.mode === CHALLENGE_MODE_COOP ? 'Co-op' : 'Versus'
  ]

  if (payload.type === CHALLENGE_TYPE_CHECKIN) {
    parts.push('Check-in')
  } else if (payload.targetValue) {
    parts.push(
      `${payload.targetValue}${payload.unit ? ` ${payload.unit}` : ''}`
    )
  }

  return parts.join(' · ')
}

/**
 * Übernimmt eine im Dialog definierte Challenge als Anhang. Sie wird
 * noch nicht gesendet – erst der Senden-Button legt sie an und schickt sie raus.
 *
 * @param {Object} payload Challenge-Payload
 */
function attachChallenge(payload) {
  if (!payload) {
    return
  }

  // Volle Konfiguration für den Sendevorgang merken; die Blase zeigt nur
  // Titel und Kurzbeschreibung.
  pendingChallengePayload.value = {...payload}

  pendingAttachment.value = {
    type: 'challenge',
    title: payload.title || t('ChallengesPage.chatAttachment.defaultTitle'),
    subtitle: challengeSubtitle(payload)
  }
}

/**
 * Legt die Challenge beim Senden an alle Beteiligten an.
 *
 * @param {Object} attachment Anzeige-Anhang ohne Server-ID
 * @returns {Promise<Object|null>} Anhang mit `challengeId` oder null
 */
async function createChallengeAttachment(attachment) {
  const config = pendingChallengePayload.value

  if (!config) {
    return attachment
  }

  // Im Chat ist der Gesprächspartner der Mitspieler.
  const friendIds = props.friend?.userId
    ? [props.friend.userId]
    : [...(config.friendIds ?? [])]

  if (!friendIds.length) {
    Notify.create({
      type: 'negative',
      message: t('ChallengesPage.chatAttachment.sendFailed')
    })

    return null
  }

  sendingChallenge.value = true

  try {
    const result = await cloudChallengesStore.create({
      ...config,
      friendIds
    })

    if (!result?.id) {
      throw new Error(t('ChallengesPage.chatAttachment.sendFailed'))
    }

    return {
      ...attachment,
      challengeId: result.id
    }
  } catch (error) {
    Notify.create({
      type: 'negative',
      message: error?.message || t('ChallengesPage.chatAttachment.sendFailed')
    })

    return null
  } finally {
    sendingChallenge.value = false
  }
}

/**
 * Öffnet die Challenge auf der Herausforderungen-Seite.
 *
 * @param {Object} attachment Challenge-Anhang mit ID
 */
function openChallenge(attachment) {
  if (!attachment?.challengeId) {
    return
  }

  emit('update:modelValue', false)

  void router.push({
    path: '/challenges',
    query: {challenge: attachment.challengeId}
  })
}

async function sendMessage() {
  if (!canSend.value || sending.value || sendingChallenge.value) {
    return
  }

  // Absenden ist die Wahrheitsschwelle: erst hier entsteht die Challenge.
  let attachment = pendingAttachment.value

  if (attachment?.type === 'challenge') {
    if (createdChallengeId.value) {
      attachment = {...attachment, challengeId: createdChallengeId.value}
    } else {
      attachment = await createChallengeAttachment(attachment)

      if (!attachment) {
        return
      }

      createdChallengeId.value = attachment.challengeId ?? ''
    }
  }

  const payload = fitChatPayload(
    draftMessage.value.trim(),
    attachment,
    MAX_MESSAGE_LENGTH
  )

  if (!payload) {
    return
  }

  const sent = await sendChat(payload)

  if (sent) {
    draftMessage.value = ''
    pendingAttachment.value = null
    pendingChallengePayload.value = null
    createdChallengeId.value = ''
    await scrollToBottom()
  }
}

// endregion FUNCTIONS
</script>

<style lang="scss">
/*
 * Der Chat liegt bewusst außerhalb der normalen Dialogmitte: QDialog nutzt
 * position="bottom" + eigene Breite/Höhe, per Flex nach rechts geschoben.
 */
.chat-dialog .q-dialog__inner--bottom {
  align-items: flex-end !important;
  justify-content: flex-end !important;
  padding: 0 24px 24px !important;
}

.chat-dialog .q-dialog__inner--bottom > .chat-window {
  width: clamp(320px, 30vw, 560px);
  height: clamp(360px, 55vh, 620px);
  max-width: calc(100vw - 48px);
  max-height: calc(100vh - 48px);
  margin: 0 !important;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 16px;
}

@media (max-width: 599px) {
  .chat-dialog .q-dialog__inner--bottom {
    padding: 0 12px 12px !important;
  }

  .chat-dialog .q-dialog__inner--bottom > .chat-window {
    width: 100% !important;
    height: min(65vh, 560px);
    max-width: 100%;
    max-height: calc(100vh - 24px);
  }
}

.chat-window {
  display: flex;
  flex-direction: column;
  transition: background-color 160ms ease;
}

/*
 * Halbtransparenter Modus (Default): dieselbe Grundfläche wie die
 * Wrapper, aber mit Alpha. Die Background-Stars liegen im Overlay-Modus
 * bei z-index 1 und damit unter dem Dialog – ohne Alpha bliebe die
 * Fläche solide und würde sie verdecken. Bewusst ohne backdrop-filter,
 * damit die Sterne scharf bleiben.
 */
.chat-window.chat-window--transparent {
  background: color-mix(in srgb, var(--q-dark) 72%, transparent);
}

body.body--light .chat-window.chat-window--transparent {
  background: color-mix(in srgb, #fff 78%, transparent);
}

.chat-window__header {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 56px;
  padding: 8px 10px 8px 12px;
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--q-primary) 12%, transparent),
      transparent 70%
    );
}

.chat-window__settings-btn {
  flex: 0 0 auto;
  margin-right: -2px;
}

.chat-window__friend-avatar {
  flex: 0 0 auto;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.chat-window__friend-avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.chat-settings {
  min-width: 260px;
  padding: 4px 8px 8px;
}

.chat-settings .q-item {
  padding: 4px 0;
}

/* Auch der Design-Select bleibt neutral statt harter Quasar-Outline. */
.chat-settings__select .q-field__control {
  color: inherit;
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 5%, transparent);
}

.chat-settings__select .q-field__control:before {
  border-color: transparent;
}

.chat-settings__select .q-field__control:hover:before {
  border-color: color-mix(in srgb, currentColor 16%, transparent);
}

.chat-settings__select.q-field--highlighted .q-field__control:before {
  border-color: color-mix(in srgb, currentColor 26%, transparent);
}

.chat-settings__select.q-field--highlighted .q-field__control:after {
  border-width: 1px;
  border-color: color-mix(in srgb, currentColor 32%, transparent);
}

.chat-settings__colors .q-field__control {
  border-radius: 10px;
  background: color-mix(in srgb, currentColor 5%, transparent);
}

.chat-settings__colors .q-field__control:before {
  border-color: color-mix(in srgb, currentColor 14%, transparent);
}

.chat-settings__colors .q-field--highlighted .q-field__control:after {
  border-width: 1px;
  border-color: color-mix(in srgb, currentColor 32%, transparent);
}

.chat-settings__colors .q-field__append .q-btn {
  border: 0 !important;
  box-shadow: none !important;
}

.chat-window__identity {
  min-width: 0;
}

.chat-window__name {
  overflow: hidden;
  font-weight: 600;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat-window__subline {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 1px;
  font-size: 0.68rem;
  color: color-mix(in srgb, currentColor 60%, transparent);
}

.chat-window__state {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px 12px;
  font-size: 0.8rem;
  line-height: 1.45;
  text-align: center;
  color: color-mix(in srgb, currentColor 68%, transparent);
}

.chat-window__state--empty {
  color: color-mix(in srgb, currentColor 55%, transparent);
}

.chat-window__error {
  padding: 8px 10px;
  border-radius: 10px;
  background: color-mix(in srgb, #ff5252 16%, transparent);
  color: #ffb4b4;
  font-size: 0.78rem;
  line-height: 1.4;
}

.chat-window__messages {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 10px;
  min-height: 0;
  padding: 12px;
  overflow-y: auto;
}

.chat-window__history {
  display: flex;
  justify-content: center;
  padding-bottom: 2px;
}

.chat-message {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: 100%;
}

.chat-message--own {
  justify-content: flex-end;
}

.chat-message__avatar {
  flex: 0 0 auto;
}

.chat-message__bubble {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 78%;
  padding: 8px 11px;
  border: 1px solid color-mix(in srgb, currentColor 8%, transparent);
  border-radius: 14px;
  border-bottom-left-radius: 4px;
  background: color-mix(in srgb, currentColor 7%, transparent);
  font-size: 0.86rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
  white-space: normal;
}

.chat-message__text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.chat-message__link {
  color: inherit;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}

.chat-message--failed .chat-message__bubble {
  opacity: 0.72;
  font-style: italic;
}

.chat-message--own .chat-message__bubble {
  border-color: color-mix(in srgb, var(--q-primary) 22%, transparent);
  border-radius: 14px;
  border-bottom-right-radius: 4px;
  background: color-mix(in srgb, var(--q-primary) 18%, transparent);
}

/* Borderless: nur Flächen, keine Ränder; neutrale Fläche hebt sich leicht ab. */
.chat-window--borderless .chat-message__bubble {
  border-color: transparent;
  background: color-mix(in srgb, currentColor 9%, transparent);
}

.chat-window--borderless .chat-message--own .chat-message__bubble {
  border-color: transparent;
  background: color-mix(in srgb, var(--q-primary) 20%, transparent);
}

/* Double Primary: beide Seiten primary, die eigene Nachricht stärker. */
.chat-window--double-primary .chat-message__bubble {
  border-color: transparent;
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.chat-window--double-primary .chat-message--own .chat-message__bubble {
  background: color-mix(in srgb, var(--q-primary) 24%, transparent);
}

/* Complementary: Gegenüber dezent in der Gegenfarbe zur Primary-Farbe. */
.chat-window--complementary .chat-message__bubble {
  border-color: transparent;
  background: color-mix(in srgb, var(--chat-complement-color) 18%, transparent);
}

.chat-window--complementary .chat-message--own .chat-message__bubble {
  border-color: color-mix(in srgb, var(--q-primary) 22%, transparent);
  background: color-mix(in srgb, var(--q-primary) 18%, transparent);
}

/* Custom: feste, frei gewählte Farben – Text passt sich der Helligkeit an. */
.chat-window--custom .chat-message__bubble {
  border-color: transparent;
  color: var(--chat-custom-friend-text);
  background: var(--chat-custom-friend);
}

.chat-window--custom .chat-message--own .chat-message__bubble {
  color: var(--chat-custom-own-text);
  background: var(--chat-custom-own);
}

/* Slick: transparente Flächen, nur Outline und Text. */
.chat-window--slick .chat-message__bubble {
  border-color: color-mix(in srgb, currentColor 28%, transparent);
  background: transparent;
}

.chat-window--slick .chat-message--own .chat-message__bubble {
  border-color: color-mix(in srgb, var(--q-primary) 65%, transparent);
  color: var(--q-primary);
  background: transparent;
}

/* Rainbow: Hintergründe kommen inline aus der Farbverteilung, ohne Ränder. */
.chat-window--rainbow .chat-message__bubble,
.chat-window--double-rainbow .chat-message__bubble {
  border-color: transparent;
}

.chat-window__composer {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px;
  background: color-mix(in srgb, currentColor 3%, transparent);
}

.chat-window__composer-row {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.chat-window__tool {
  flex: 0 0 auto;
  margin-bottom: 2px;
}

.chat-window__pending {
  align-self: stretch;
}

.chat-window__input {
  flex: 1;
  min-width: 0;
}

.chat-window__input .q-field__control {
  min-height: 38px;
  padding: 4px 12px;
  border-radius: 12px;
  background: color-mix(in srgb, currentColor 5%, transparent);
}

/*
 * Quasar setzt für borderless+dense `padding-left/right: 0` mit höherer
 * Spezifität. Ohne diese Regel klebt der Platzhalter am linken Rand.
 */
.chat-window__input.q-field--borderless.q-field--dense .q-field__control {
  padding: 4px 12px;
}

.chat-window__input .q-field__native,
.chat-window__input textarea {
  max-height: 104px;
  padding: 0;
  line-height: 1.4;
  overflow-y: auto;
}

.chat-window__counter {
  font-size: 0.62rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: color-mix(in srgb, currentColor 55%, transparent);
}

.chat-window__send {
  flex: 0 0 auto;
  margin-bottom: 2px;
}

/* Button bleibt 40px, nur das Papierflieger-Icon wird kleiner. */
.chat-window__send .q-icon {
  font-size: 18px;
}

.chat-window__tool .q-icon {
  font-size: 20px;
}

.chat-settings__toggle .q-item__label--caption {
  line-height: 1.3;
  white-space: normal;
}

/* Passphrase-Overlay (Chat-Backup / neues Gerät) */
.chat-window__passphrase {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  background: color-mix(in srgb, var(--q-dark) 82%, transparent);
}

body.body--light .chat-window__passphrase {
  background: color-mix(in srgb, #fff 88%, transparent);
}

.chat-window__passphrase-card {
  width: min(100%, 320px);
  padding: 18px;
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 14px;
  background: color-mix(in srgb, var(--q-dark) 94%, transparent);
  text-align: center;
}

body.body--light .chat-window__passphrase-card {
  background: #fff;
}

.chat-window__passphrase-title {
  margin-top: 6px;
  font-size: 0.98rem;
  font-weight: 600;
}

.chat-window__passphrase-text {
  margin: 8px 0 14px;
  font-size: 0.78rem;
  line-height: 1.45;
  color: color-mix(in srgb, currentColor 66%, transparent);
}

.chat-window__passphrase-input {
  margin-top: 8px;
  text-align: left;
}

.chat-window__passphrase-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 14px;
}
</style>
