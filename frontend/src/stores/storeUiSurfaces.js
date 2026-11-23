/**
 * -------------------------------------------------------------------------
 * UI-Flächen (Memory)
 *
 * Einmalige Oberflächen, die auch von außen geöffnet werden dürfen:
 * Header-Einstellungen, Ansicht-/Layout-Menü, Offline-Dialog und die
 * Tracking-Punkte im Profil. Kein Storage, kein Sync – reiner Sitzungs-
 * Zustand wie beim RLG-Modul-Dialog.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'
import {defineStore} from 'pinia'

export const useStoreUiSurfaces = defineStore('storeUiSurfaces', () => {
  const settingsMenuOpen = ref(false)
  const layoutMenuOpen = ref(false)
  const offlineDialogOpen = ref(false)
  const profileTrackingOpen = ref(false)

  function openSettingsMenu() {
    settingsMenuOpen.value = true
  }

  function openLayoutMenu() {
    layoutMenuOpen.value = true
  }

  function openOfflineDialog() {
    offlineDialogOpen.value = true
  }

  function openProfileTracking() {
    profileTrackingOpen.value = true
  }

  function closeAll() {
    settingsMenuOpen.value = false
    layoutMenuOpen.value = false
    offlineDialogOpen.value = false
    profileTrackingOpen.value = false
  }

  return {
    settingsMenuOpen,
    layoutMenuOpen,
    offlineDialogOpen,
    profileTrackingOpen,

    openSettingsMenu,
    openLayoutMenu,
    openOfflineDialog,
    openProfileTracking,
    closeAll
  }
})
