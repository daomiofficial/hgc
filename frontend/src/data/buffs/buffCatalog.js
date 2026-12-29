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

// Vorschau-Dauer, bis echte Trigger (Phase B) eigene Laufzeiten liefern.
export const BUFF_PREVIEW_DURATION_MS = 30000

// Buff-Gruppen: Pro Gruppe ist nur ein Buff gleichzeitig aktiv; ein neuer
// Buff derselben Gruppe ersetzt den bisherigen (z. B. Feuer 1 → 2 → 3).
export const BUFF_GROUPS = Object.freeze({
  FIRE: 'fire',
  COINS: 'coins',
  HEAL: 'heal',
  DAMAGE: 'damage'
})

export const BUFF_CATALOG = [
  {
    id: 'fire-embers',
    group: BUFF_GROUPS.FIRE,
    tier: 1,
    icon: 'mdi-fire',
    accent: '#ffb347',
    iconSize: 24,
    category: {de: 'Feuer', en: 'Fire'},
    title: {de: 'Glutfunken', en: 'Ember Sparks'},
    description: {
      de: 'Leichte gelb-orange Glutfunken steigen sanft auf.',
      en: 'Light yellow-orange embers rise gently.'
    },
    effect: {
      de: 'Workout-Multiplikator: XP & Mastery × 1,25',
      en: 'Workout multiplier: XP & Mastery × 1.25'
    },
    animationCode: 'FI1',
    animationLabel: {de: 'Feuer-Funken · Embers', en: 'Fire sparks · Embers'},
    animation: {kind: 'fire', variant: 'embers'}
  },
  {
    id: 'fire-sparks',
    group: BUFF_GROUPS.FIRE,
    tier: 2,
    icon: 'mdi-fire',
    accent: '#ff7a00',
    iconSize: 28,
    category: {de: 'Feuer', en: 'Fire'},
    title: {de: 'Funkenrausch', en: 'Spark Rush'},
    description: {
      de: 'Orange Funken sprühen lebhaft nach oben.',
      en: 'Orange sparks spray upward lively.'
    },
    effect: {
      de: 'Workout-Multiplikator: XP & Mastery × 1,5',
      en: 'Workout multiplier: XP & Mastery × 1.5'
    },
    animationCode: 'FI2',
    animationLabel: {de: 'Feuer-Funken · Sparks', en: 'Fire sparks · Sparks'},
    animation: {kind: 'fire', variant: 'sparks'}
  },
  {
    id: 'fire-blaze',
    group: BUFF_GROUPS.FIRE,
    tier: 3,
    icon: 'mdi-fire',
    accent: '#c62828',
    iconSize: 32,
    category: {de: 'Feuer', en: 'Fire'},
    title: {de: 'Feueraura', en: 'Fire Aura'},
    description: {
      de: 'Dichte Glut- und Magmafunken, intensive Feueraura.',
      en: 'Dense ember and magma sparks, intense fire aura.'
    },
    effect: {
      de: 'Workout-Multiplikator: XP & Mastery × 2,0',
      en: 'Workout multiplier: XP & Mastery × 2'
    },
    animationCode: 'FI3',
    animationLabel: {de: 'Feuer-Funken · Blaze', en: 'Fire sparks · Blaze'},
    animation: {kind: 'fire', variant: 'blaze'}
  },
  {
    id: 'coin-drift',
    group: BUFF_GROUPS.COINS,
    tier: 1,
    icon: 'mdi-circle-multiple-outline',
    accent: '#ffd166',
    category: {de: 'Glück', en: 'Luck'},
    title: {de: 'Feenstaub', en: 'Fairy Dust'},
    description: {
      de: 'Kleine Lichtmünzen schweben langsam und lange.',
      en: 'Small light coins drift slowly for a long time.'
    },
    animationCode: 'LC1-3',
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
    group: BUFF_GROUPS.COINS,
    tier: 2,
    icon: 'mdi-circle-multiple',
    accent: '#ffd166',
    category: {de: 'Glück', en: 'Luck'},
    title: {de: 'Münzfluss', en: 'Coin Flow'},
    description: {
      de: 'Endloser Strom aus vielen Lichtmünzen.',
      en: 'Endless stream of many light coins.'
    },
    animationCode: 'LC1',
    animationLabel: {de: 'Light Coins · Loop', en: 'Light Coins · Loop'},
    animation: {kind: 'light-coins', loop: true}
  },
  {
    id: 'coin-lite',
    group: BUFF_GROUPS.COINS,
    tier: 3,
    icon: 'mdi-circle-slice-8',
    accent: '#ffd166',
    category: {de: 'Glück', en: 'Luck'},
    title: {de: 'Spar-Coins', en: 'Lite Coins'},
    description: {
      de: 'Leichter Coin-Loop ohne Filter und Glanz.',
      en: 'Light coin loop without filters or glow.'
    },
    animationCode: 'LC1-2',
    animationLabel: {de: 'Light Coins · Lite-Loop', en: 'Light Coins · Lite loop'},
    animation: {kind: 'light-coins', loop: true, lite: true}
  },
  {
    id: 'heal-well',
    group: BUFF_GROUPS.HEAL,
    tier: 1,
    icon: 'mdi-heart-pulse',
    accent: '#5eead4',
    iconSize: 24,
    category: {de: 'Heilung', en: 'Heal'},
    title: {de: 'Quelle', en: 'Wellspring'},
    description: {
      de: 'Sanfte Ringe breiten sich aus der Mitte aus.',
      en: 'Soft rings spread outward from the center.'
    },
    animationCode: 'HE6',
    animationLabel: {de: 'Heilung · Quelle', en: 'Heal · Wellspring'},
    animation: {kind: 'heal', variant: 'well'}
  },
  {
    id: 'heal-rays',
    group: BUFF_GROUPS.HEAL,
    tier: 2,
    icon: 'mdi-heart-pulse',
    accent: '#2dd4bf',
    iconSize: 28,
    category: {de: 'Heilung', en: 'Heal'},
    title: {de: 'Lichtstrahlen', en: 'Light Rays'},
    description: {
      de: 'Lange, weiche Heilungsstrahlen von oben.',
      en: 'Long, soft healing rays from above.'
    },
    animationCode: 'HE2-5',
    animationLabel: {de: 'Heilung · Lichtstrahlen', en: 'Heal · Light rays'},
    animation: {kind: 'heal', variant: 'aqua-rays-long'}
  },
  {
    id: 'heal-dawn',
    group: BUFF_GROUPS.HEAL,
    tier: 3,
    icon: 'mdi-heart-pulse',
    accent: '#fbbf24',
    iconSize: 32,
    category: {de: 'Heilung', en: 'Heal'},
    title: {de: 'Sonnenaufgang', en: 'Sunrise'},
    description: {
      de: 'Warmes Sonnenlicht mit aufsteigenden Strahlen.',
      en: 'Warm sunlight with rising rays.'
    },
    animationCode: 'HE5',
    animationLabel: {de: 'Heilung · Sonnenaufgang', en: 'Heal · Sunrise'},
    animation: {kind: 'heal', variant: 'dawn'}
  },
  {
    id: 'damage-glow-flash',
    group: BUFF_GROUPS.DAMAGE,
    tier: 1,
    icon: 'mdi-flash',
    accent: '#ff8a65',
    iconSize: 24,
    category: {de: 'Schaden', en: 'Damage'},
    title: {de: 'Glutblitz', en: 'Glow Flash'},
    description: {
      de: 'Tiefe Rand-Glut mit leichtem Doppel-Flash.',
      en: 'Deep edge glow with a light double flash.'
    },
    animationCode: 'DM-R2-F1',
    animationLabel: {de: 'Schaden · Glutblitz', en: 'Damage · Glow flash'},
    animation: {kind: 'damage', variant: 'edge-deep-flash'},
    durationMs: 2900
  },
  {
    id: 'damage-flash-slash',
    group: BUFF_GROUPS.DAMAGE,
    tier: 2,
    icon: 'mdi-flash',
    accent: '#e64a19',
    iconSize: 28,
    category: {de: 'Schaden', en: 'Damage'},
    title: {de: 'Blitzhieb', en: 'Flash Slash'},
    description: {
      de: 'Harter Doppel-Flash mit großem 3-Klauen-Hieb.',
      en: 'Hard double flash with a large three-claw slash.'
    },
    animationCode: 'DM-F3',
    animationLabel: {de: 'Schaden · Blitzhieb', en: 'Damage · Flash slash'},
    animation: {kind: 'damage', variant: 'flash-scratch'},
    durationMs: 900
  },
  {
    id: 'damage-escalating-slash',
    group: BUFF_GROUPS.DAMAGE,
    tier: 3,
    icon: 'mdi-flash',
    accent: '#b71c1c',
    iconSize: 32,
    category: {de: 'Schaden', en: 'Damage'},
    title: {de: 'Eskalationshieb', en: 'Escalating Slash'},
    description: {
      de: 'Eskalierende Kratzer mit wachsendem Flash und langem Rot-Fade.',
      en: 'Escalating scratches with growing flash and long red fade.'
    },
    animationCode: 'DM3-3-3',
    animationLabel: {de: 'Schaden · Eskalationshieb', en: 'Damage · Escalating slash'},
    animation: {kind: 'damage', variant: 'scratches-charged-flash'},
    durationMs: 6500
  }
]

export function getBuffById(id) {
  return BUFF_CATALOG.find(buff => buff.id === id) ?? null
}

const BUFF_GROUP_ORDER = [
  BUFF_GROUPS.FIRE,
  BUFF_GROUPS.HEAL,
  BUFF_GROUPS.COINS,
  BUFF_GROUPS.DAMAGE
]

/**
 * Gruppiert den Katalog für die Buffs-Seite: zusammengehörige Varianten
 * (z. B. Feuer 1–3) landen in einer Gruppe, in Tier-Reihenfolge.
 */
export function getBuffGroups(catalog = BUFF_CATALOG) {
  const groups = new Map()

  for (const buff of catalog ?? []) {
    if (!buff?.id) {
      continue
    }

    const groupId = String(buff.group || buff.id)

    if (!groups.has(groupId)) {
      groups.set(groupId, {
        id: groupId,
        buffs: []
      })
    }

    groups.get(groupId).buffs.push(buff)
  }

  return [...groups.values()]
    .map(group => ({
      ...group,
      buffs: group.buffs.slice().sort((a, b) => (
        (Number(a.tier) || 0) - (Number(b.tier) || 0)
      ))
    }))
    .sort((a, b) => {
      const indexA = BUFF_GROUP_ORDER.indexOf(a.id)
      const indexB = BUFF_GROUP_ORDER.indexOf(b.id)

      return (indexA < 0 ? 999 : indexA) - (indexB < 0 ? 999 : indexB)
    })
}
