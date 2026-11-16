/**
 * -------------------------------------------------------------------------
 * Config Store
 *
 * Beschreibung:
 * Verwaltet die zentralen Anwendungseinstellungen.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - application configuration
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {reactive} from 'vue'
import {getCssVar, setCssVar} from "quasar";

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {headerGradientIds} from '@/data/headerGradients'
import {headerModeIds} from '@/data/headerModes'
import {DEFAULT_MUSIC_COVER_ASPECT} from '@/data/musicCoverAspects'
import {
  CHAT_BUBBLE_DESIGN_IDS,
  DEFAULT_CHAT_BUBBLE_DESIGN,
  DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
} from '@/data/challenges/chatBubbleDesigns'
import {
  DEFAULT_QUESTLINE_SOUND_VOLUME,
  QUESTLINE_SOUND_OPTIONS,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'

export const useStoreConfig = defineStore(
  'storeConfig',
  () => {

    // region STATE
    const defaults = {
      cookiesAccepted: false,
      darkmodeActive: true, // true = dark, false = light, null = system
      headerMode: 'normal', // 'normal' | 'scroll' | 'auto' (data/headerModes.js)
      backgroundStars: 'overlay',

      // colouring
      colorPrimary: getCssVar('primary'),
      headerGradient: 'solid', // 'solid' | 'depth' | 'glow' | 'edge' | 'diagonal'
      // colorBackground: getCssVar('accent'),

      // Workout-Builder-Playlist: Checkbox-/Status-Spalte anzeigen.
      // Globale UI-Präferenz (gerätespezifisch, kein Sync).
      showPlaylistCheckboxes: true,

      // Music-Page: Cover-Format (1:1 Default, 'auto', 16:9, 4:3, 3:2, 9:16).
      musicCoverAspect: DEFAULT_MUSIC_COVER_ASPECT,

      // Freunde-Chat: Bubble-Design (gerätespezifische UI-Präferenz).
      chatBubbleDesign: DEFAULT_CHAT_BUBBLE_DESIGN,
      chatBubbleOwnColor: getCssVar('primary'),
      chatBubbleFriendColor: DEFAULT_CHAT_BUBBLE_FRIEND_COLOR,

      // Chatfenster halbtransparent, damit die Sterne im Overlay-Modus
      // durchscheinen. false = solide Fläche (Default, weniger ablenkend).
      chatBackgroundTransparent: false,
      chatTransparencyDefaultVersion: 1,

      // Ungelesen-Badges: Chatliste, Freunde-Button, Settings-Button.
      unreadBadgeChat: true,
      unreadBadgeFriends: true,
      unreadBadgeSettings: false,

      // OS-Benachrichtigung bei neuen Chat-Nachrichten (Default aus).
      chatMessageNotifications: false,

      // Questline-Narrator: kurzer Weiter-Sound + Lautstärke.
      // Gerätespezifische UI-Präferenz, default aus ('' = kein Sound).
      questlineNextSound: '',
      questlineSoundVolume: DEFAULT_QUESTLINE_SOUND_VOLUME,
    }

    const settings = reactive({...defaults})
    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.config)

      if (!saved) {
        applyColors()
        return
      }

      Object.assign(
        settings,
        defaults,
        saved
      )

      // Altbestand: `headerGradient` war ein Boolean (true = Verlauf).
      // Jetzt eine Preset-ID – unbekannte Werte fallen auf 'solid'.
      if (
        typeof settings.headerGradient !== 'string' ||
        !headerGradientIds.includes(settings.headerGradient)
      ) {
        settings.headerGradient = settings.headerGradient === true
          ? 'depth'
          : 'solid'
      }

      // Altbestand: `revealLayoutHeader` (Boolean) → `headerMode`.
      // true = "blendet beim Scrollen aus", false = "immer sichtbar".
      if (!headerModeIds.includes(settings.headerMode)) {
        settings.headerMode = settings.revealLayoutHeader === true
          ? 'scroll'
          : 'normal'
      }

      if (!CHAT_BUBBLE_DESIGN_IDS.includes(settings.chatBubbleDesign)) {
        settings.chatBubbleDesign = DEFAULT_CHAT_BUBBLE_DESIGN
      }

      if (
        typeof settings.chatBubbleOwnColor !== 'string' ||
        !settings.chatBubbleOwnColor
      ) {
        settings.chatBubbleOwnColor = defaults.chatBubbleOwnColor
      }

      if (
        typeof settings.chatBubbleFriendColor !== 'string' ||
        !settings.chatBubbleFriendColor
      ) {
        settings.chatBubbleFriendColor = DEFAULT_CHAT_BUBBLE_FRIEND_COLOR
      }

      if (typeof settings.chatBackgroundTransparent !== 'boolean') {
        settings.chatBackgroundTransparent = false
      }

      /*
       * Einmalige Korrektur: Das Feld wurde kurz mit Default `true`
       * eingeführt und konnte deshalb bereits gespeichert worden sein.
       * Der Marker verhindert, dass eine spätere bewusste Aktivierung
       * beim nächsten Laden wieder überschrieben wird.
       */
      if (Number(saved.chatTransparencyDefaultVersion) < 1) {
        settings.chatBackgroundTransparent = false
      }

      settings.chatTransparencyDefaultVersion = 1

      if (typeof settings.unreadBadgeChat !== 'boolean') {
        settings.unreadBadgeChat = true
      }

      if (typeof settings.unreadBadgeFriends !== 'boolean') {
        settings.unreadBadgeFriends = true
      }

      if (typeof settings.unreadBadgeSettings !== 'boolean') {
        settings.unreadBadgeSettings = false
      }

      if (typeof settings.chatMessageNotifications !== 'boolean') {
        settings.chatMessageNotifications = false
      }

      // Questline-Sounds: unbekannte/entfernte Sound-Pfade fallen auf
      // "aus" zurück; die Lautstärke bleibt im Bereich 0–1.
      const nextSound = normalizeQuestlineSoundUrl(settings.questlineNextSound)

      settings.questlineNextSound = QUESTLINE_SOUND_OPTIONS.some(
        option => option.value === nextSound
      )
        ? nextSound
        : ''

      const soundVolume = Number(settings.questlineSoundVolume)

      settings.questlineSoundVolume = Number.isFinite(soundVolume)
        ? Math.min(1, Math.max(0, soundVolume))
        : DEFAULT_QUESTLINE_SOUND_VOLUME

      delete settings.revealLayoutHeader

      applyColors()
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.config, settings)
    }

    function resetStore() {
      Object.assign(settings, defaults)
      applyColors()
      saveStore()
    }

    function applyColors() {
      setCssVar('primary', settings.colorPrimary)
      setCssVar('secondary', 'color-mix(in srgb, var(--q-primary) 60%, black)')
      setCssVar('accent', 'color-mix(in srgb, var(--q-primary) 80%, white)')
      // setCssVar('accent', settings.colorBackground)
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API
    return {
      settings,
      loadStore,
      saveStore,
      resetStore
    }
    // endregion PUBLIC API
  }
)
