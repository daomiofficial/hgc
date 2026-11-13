/**
 * Chat-Bubble-Designs für das Freunde-Chatfenster.
 *
 * `default` ist bewusst das bisherige Design (dezente Flächen + feine
 * Ränder). Die weiteren Varianten ändern nur die Bubble-Optik, nicht die
 * Nachrichtenlogik.
 */

export const CHAT_BUBBLE_DESIGNS = [
  {
    id: 'default',
    label: 'Default',
    description: 'Aktuelles Design mit dezenten Flächen und feinen Rändern.'
  },
  {
    id: 'borderless',
    label: 'Borderless',
    description: 'Nur Flächen, keine Ränder – ruhig und weich.'
  },
  {
    id: 'double-primary',
    label: 'Double Primary',
    description: 'Beide Seiten mit Primary-Anteil, die eigene Nachricht stärker.'
  },
  {
    id: 'complementary',
    label: 'Complementary',
    description: 'Gegenüber dezent in der Komplementärfarbe zur Primary-Farbe.'
  },
  {
    id: 'slick',
    label: 'Slick',
    description: 'Nur Outline und Text, komplett transparenter Hintergrund.'
  },
  {
    id: 'rainbow',
    label: 'Rainbow',
    description: 'Eigene Nachrichten laufen vertikal durch einen Regenbogen.'
  },
  {
    id: 'double-rainbow',
    label: 'Double Rainbow',
    description: 'Eigene kräftig, Gegenüber dezent im Regenbogen.'
  },
  {
    id: 'custom',
    label: 'Custom',
    description: 'Eigene und Gegenüber-Farbe frei wählen.'
  }
]

export const CHAT_BUBBLE_DESIGN_IDS = CHAT_BUBBLE_DESIGNS.map(
  design => design.id
)

export const DEFAULT_CHAT_BUBBLE_DESIGN = 'default'
export const DEFAULT_CHAT_BUBBLE_FRIEND_COLOR = '#64748b'
