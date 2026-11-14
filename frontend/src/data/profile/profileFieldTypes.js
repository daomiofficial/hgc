/**
 * -------------------------------------------------------------------------
 * Charakter-Profil – Anzeigefelder
 *
 * Zentrale Liste der Ansichten, die im Profil als Feld eingefügt werden
 * können. Die Reihenfolge ist gleichzeitig die Reihenfolge im Auswahlmenü.
 *
 * Neue Ansichten (z.B. Quest-Fokus, Ernährung, Training) kommen hier dazu
 * und werden in `ProfileFieldCard.vue` einmal gerendert.
 * -------------------------------------------------------------------------
 */

export const PROFILE_FIELD_TYPES = [
  {
    id: 'stats',
    label: 'Statistiken',
    icon: 'mdi-chart-box-outline',
    description: 'Live-Zahlen aus Quests, Training und Skilltrees.'
  },
  {
    id: 'attributes',
    label: 'Werte',
    icon: 'mdi-hexagon-multiple-outline',
    description: 'Eigene Charakterwerte von 0 bis 100.'
  },
  {
    id: 'points',
    label: 'Charakterpunkte',
    icon: 'mdi-radar',
    description: 'Punkte aus Skill-Stufen – nach Eigenschaften verteilt.'
  },
  {
    id: 'skilltrees',
    label: 'Fokus-Skilltrees',
    icon: 'mdi-sitemap-outline',
    description: 'Fortschritt deiner wichtigsten Skilltrees.'
  },
  {
    id: 'achievements',
    label: 'Erfolge',
    icon: 'mdi-trophy-outline',
    description: 'Meilensteine aus deiner Aktivität.'
  }
]

export const PROFILE_FIELD_TYPE_IDS = PROFILE_FIELD_TYPES.map(
  type => type.id
)

export const PROFILE_ATTRIBUTE_COLORS = [
  'primary',
  'teal',
  'amber',
  'deep-orange',
  'indigo',
  'pink'
]

/**
 * Liefert die Feld-Definition zu einer ID. Unbekannte IDs fallen auf
 * "Statistiken" zurück, damit alte/importierte Daten nie ein leeres Feld
 * erzeugen.
 *
 * @param {string} id Feld-Typ
 * @returns {Object} Feld-Definition
 */
export function resolveProfileFieldType(id) {
  return PROFILE_FIELD_TYPES.find(type => type.id === id)
    ?? PROFILE_FIELD_TYPES[0]
}
