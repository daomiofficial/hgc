/**
 * -------------------------------------------------------------------------
 * Supabase Error Messages
 *
 * Beschreibung:
 * Übersetzt Supabase-/Netzwerkfehler in verständliche Nutzertexte.
 * Wird von den Social-Services (Freunde, Challenges) gemeinsam genutzt.
 * -------------------------------------------------------------------------
 */

/**
 * @param {*} error Gefangener Fehler
 * @returns {string} Nutzertext
 */
export function toFriendlyMessage(error) {
  const message = String(error?.message ?? error ?? '')

  if (/failed to fetch|networkerror|fetch failed|load failed/i.test(message)) {
    return 'Keine Verbindung zum Server.'
  }

  if (message.includes('not authenticated')) {
    return 'Bitte melde dich zuerst an.'
  }

  if (message.includes('display_name_invalid')) {
    return 'Der Anzeigename muss 1 bis 40 Zeichen lang sein.'
  }

  if (message.includes('friendship_not_actionable')) {
    return 'Diese Anfrage kann nicht mehr bearbeitet werden.'
  }

  if (message.includes('friendship_not_found')) {
    return 'Diese Freundschaftsanfrage existiert nicht mehr.'
  }

  if (message.includes('profile_missing')) {
    return 'Dein Profil fehlt. Bitte speichere zuerst deinen Anzeigenamen.'
  }

  if (message.includes('not_friends')) {
    return 'Ihr seid nicht (mehr) befreundet.'
  }

  if (message.includes('cannot_challenge_self')) {
    return 'Du kannst dich nicht selbst herausfordern.'
  }

  if (message.includes('players_required')) {
    return 'Bitte mindestens einen Mitspieler auswählen.'
  }

  if (message.includes('too_many_players')) {
    return 'Maximal 8 Teilnehmer pro Herausforderung.'
  }

  if (message.includes('duplicate_player')) {
    return 'Ein Mitspieler ist doppelt ausgewählt.'
  }

  if (message.includes('owner_only')) {
    return 'Nur der Ersteller kann diese Herausforderung beenden oder wieder öffnen.'
  }

  if (message.includes('title_invalid')) {
    return 'Der Titel muss 1 bis 80 Zeichen lang sein.'
  }

  if (message.includes('description_invalid')) {
    return 'Die Beschreibung ist zu lang (max. 500 Zeichen).'
  }

  if (message.includes('unit_invalid')) {
    return 'Die Einheit ist zu lang (max. 20 Zeichen).'
  }

  if (message.includes('challenge_not_found')) {
    return 'Diese Herausforderung existiert nicht mehr.'
  }

  if (message.includes('challenge_not_actionable')) {
    return 'Diese Einladung kann nicht mehr bearbeitet werden.'
  }

  if (message.includes('challenge_not_pending')) {
    return 'Diese Einladung wurde bereits beantwortet.'
  }

  if (message.includes('challenge_not_active')) {
    return 'Die Herausforderung ist nicht (mehr) aktiv.'
  }

  if (message.includes('challenge_not_finished')) {
    return 'Die Herausforderung ist nicht beendet.'
  }

  if (message.includes('challenge_active')) {
    return 'Eine aktive Herausforderung kann nicht gelöscht werden. Beende sie zuerst.'
  }

  if (message.includes('not_owner')) {
    return 'Nur der Ersteller kann diese Herausforderung löschen.'
  }

  if (message.includes('not_a_member')) {
    return 'Du gehörst nicht zu dieser Herausforderung.'
  }

  if (message.includes('not_your_entry')) {
    return 'Du kannst nur deine eigenen Einträge löschen.'
  }

  if (message.includes('amount_invalid')) {
    return 'Bitte eine Zahl größer als 0 eingeben.'
  }

  if (message.includes('client_id_missing')) {
    return 'Der Eintrag konnte nicht eindeutig zugeordnet werden.'
  }

  if (message.includes('checkin_exists')) {
    return 'Für heute ist bereits ein Check-in vorhanden.'
  }

  if (message.includes('challenge_ended')) {
    return 'Die Deadline dieser Herausforderung ist abgelaufen.'
  }

  if (message.includes('period_key_missing')) {
    return 'Für einen Check-in fehlt das Datum.'
  }

  if (message.includes('target_required')) {
    return 'Bitte ein Ziel angeben.'
  }

  if (message.includes('target_invalid')) {
    return 'Das Ziel muss größer als 0 sein.'
  }

  if (message.includes('time_window_required')) {
    return 'Bitte ein Zeitfenster angeben.'
  }

  if (message.includes('time_window_invalid')) {
    return 'Das Zeitfenster muss größer als 0 sein.'
  }

  if (message.includes('ends_at_required')) {
    return 'Für diesen Modus ist eine Deadline nötig.'
  }

  if (message.includes('ends_at_invalid')) {
    return 'Die Deadline muss in der Zukunft liegen.'
  }

  if (
    message.includes('mode_invalid') ||
    message.includes('rule_invalid') ||
    message.includes('config_invalid') ||
    message.includes('aggregation_invalid') ||
    message.includes('type_not_supported')
  ) {
    return 'Diese Challenge-Konfiguration ist ungültig.'
  }

  // Share (Phase 1)
  if (message.includes('share_payload_too_large')) {
    return 'Dieser Inhalt ist zu groß für einen Share-Link (max. 256 KB).'
  }

  if (message.includes('share_guest_rate_limited')) {
    return 'Zu viele Gast-Links in kurzer Zeit. Bitte später erneut versuchen oder anmelden.'
  }

  if (message.includes('share_expired')) {
    return 'Dieser Link ist abgelaufen.'
  }

  if (message.includes('share_revoked')) {
    return 'Dieser Link wurde widerrufen.'
  }

  if (message.includes('share_not_found')) {
    return 'Dieser Link existiert nicht (mehr).'
  }

  if (message.includes('share_forbidden')) {
    return 'Du darfst diesen Link nicht ändern.'
  }

  if (message.includes('share_title_invalid')) {
    return 'Der Titel muss 1 bis 120 Zeichen lang sein.'
  }

  if (message.includes('share_kind_invalid')) {
    return 'Dieser Inhaltstyp kann nicht geteilt werden.'
  }

  if (message.includes('share_payload_invalid')) {
    return 'Der Inhalt konnte nicht als Link gespeichert werden.'
  }

  if (message.includes('share_slug_failed')) {
    return 'Der Link konnte nicht erzeugt werden. Bitte erneut versuchen.'
  }

  if (/could not find the function|function .* does not exist/i.test(message)) {
    return 'Die Server-Funktionen sind noch nicht eingerichtet.'
  }

  return message || 'Unbekannter Fehler.'
}
