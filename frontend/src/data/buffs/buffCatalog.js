/**
 * -------------------------------------------------------------------------
 * Buff-Katalog (Seed/Prototyp)
 *
 * Inventar-Einträge für `/buffs`. Jeder Buff verlinkt auf genau eine
 * Animation (`fire` = FireOverlay-Variante, `light-coins` = LightCoinsOverlay-
 * Optionen). Die Laufzeit-/Trigger-Anbindung (Buff-Engine) folgt später;
 * hier liegt nur die Anzeige-Definition, keine Persistenz.
 * -------------------------------------------------------------------------
 */

export const BUFF_CATALOG = [
  {
    id: 'fire-embers',
    icon: 'mdi-fire',
    accent: '#ff8c1a',
    category: {de: 'Feuer', en: 'Fire'},
    title: {de: 'Glutfunken', en: 'Ember Sparks'},
    description: {
      de: 'Kleine rot-orange Glut-Funken steigen langsam und sanft auf.',
      en: 'Small red-orange embers rise slowly and gently.'
    },
    animationCode: 'FI1',
    animationLabel: {de: 'Feuer-Funken · Embers', en: 'Fire sparks · Embers'},
    animation: {kind: 'fire', variant: 'embers'}
  },
  {
    id: 'fire-sparks',
    icon: 'mdi-fire-circle',
    accent: '#ffb703',
    category: {de: 'Feuer', en: 'Fire'},
    title: {de: 'Funkenrausch', en: 'Spark Rush'},
    description: {
      de: 'Gelb-goldene Sparkles flackern und steigen mit feinen Schweifen.',
      en: 'Yellow-gold sparkles flicker upward with fine trails.'
    },
    animationCode: 'FI2',
    animationLabel: {de: 'Feuer-Funken · Sparks', en: 'Fire sparks · Sparks'},
    animation: {kind: 'fire', variant: 'sparks'}
  },
  {
    id: 'fire-blaze',
    icon: 'mdi-fire-alert',
    accent: '#ff4d00',
    category: {de: 'Feuer', en: 'Fire'},
    title: {de: 'Feueraura', en: 'Fire Aura'},
    description: {
      de: 'Dichte, helle Funken über einem warmen Bodenschein.',
      en: 'Dense bright sparks above a warm bottom glow.'
    },
    animationCode: 'FI3',
    animationLabel: {de: 'Feuer-Funken · Blaze', en: 'Fire sparks · Blaze'},
    animation: {kind: 'fire', variant: 'blaze'}
  },
  {
    id: 'coin-drift',
    icon: 'mdi-circle-multiple-outline',
    accent: '#ffd166',
    category: {de: 'Glück', en: 'Luck'},
    title: {de: 'Feenstaub', en: 'Fairy Dust'},
    description: {
      de: 'Kleine Lichtmünzen schweben langsam und lange über die Seite.',
      en: 'Small light coins drift slowly across the page for a long time.'
    },
    animationCode: 'LC1-L3',
    animationLabel: {de: 'Light Coins · Klein & langsam', en: 'Light Coins · Small & slow'},
    animation: {
      kind: 'light-coins',
      loop: true,
      sizeScale: 0.6,
      fallScale: 1.5
    }
  },
  {
    id: 'coin-flow',
    icon: 'mdi-circle-multiple',
    accent: '#ffd166',
    category: {de: 'Glück', en: 'Luck'},
    title: {de: 'Münzfluss', en: 'Coin Flow'},
    description: {
      de: 'Endloser Loop aus 32–48 randomisierten Lichtmünzen.',
      en: 'Endless loop of 32–48 randomized light coins.'
    },
    animationCode: 'LC1-L',
    animationLabel: {de: 'Light Coins · Loop', en: 'Light Coins · Loop'},
    animation: {kind: 'light-coins', loop: true}
  },
  {
    id: 'coin-lite',
    icon: 'mdi-circle-slice-8',
    accent: '#ffd166',
    category: {de: 'Glück', en: 'Luck'},
    title: {de: 'Spar-Coins', en: 'Lite Coins'},
    description: {
      de: 'Leichter Loop mit 12–18 Coins, ohne Filter und Backdrops.',
      en: 'Light loop with 12–18 coins, no filters or backdrops.'
    },
    animationCode: 'LC1-L2',
    animationLabel: {de: 'Light Coins · Lite-Loop', en: 'Light Coins · Lite loop'},
    animation: {kind: 'light-coins', loop: true, lite: true}
  }
]
