/**
 * -------------------------------------------------------------------------
 * SkillTree Catalog
 *
 * Zentrale Registry für Seed-Trees und Design-Presets.
 *
 * Warum hier?
 * - `SkillTree.vue` und die Fokus-Ansicht brauchen dieselben Seed-Daten
 *   und dieselben Design-IDs. Eine zweite Kopie würde bei neuen Trees
 *   auseinanderlaufen.
 *
 * Die eigentlichen Inhalte bleiben in den einzelnen Seed-Dateien.
 * -------------------------------------------------------------------------
 */

import {energySourcesConnections, energySourcesSkills} from './energysources'
import {exampleConnections, exampleSkills} from './example'
import {focusConnections, focusSkills, focusVersion} from './focus'
import {
  awarenessConnections,
  awarenessSkills,
  awarenessVersion
} from './awareness'
import {monkConnections, monkSkills, monkVersion} from './monk'
import {danceSkills, danceConnections} from './dance'
// import {acrobaticsSkills, acrobaticsConnections} from './acrobatics'
import {
  breathworkConnections,
  breathworkSkills,
  breathworkVersion
} from './breathwork'
import {
  martialArtsConnections,
  martialArtsSkills,
  martialArtsVersion
} from './martialarts'
import {
  calisthenicsConnections,
  calisthenicsSkills,
  calisthenicsVersion
} from './calisthenics'
import {
  strengthConnections,
  strengthSkills,
  strengthVersion
} from './strength'
import {
  supplementsConnections,
  supplementsSkills,
  supplementsVersion
} from './supplements'

// TEMP: Design-Vergleich (wird nach dem Test wieder entfernt).
import {designTestSkills} from './designTest'

export const seedSkillTrees = {
  // Onboarding-Tree: bewusst zuerst, damit neue Nutzer ihn direkt sehen.
  example: {
    title: 'Beispiel-Tree',
    skills: exampleSkills,
    connections: exampleConnections
  },

  energysources: {
    title: 'Energy Sources',
    skills: energySourcesSkills,
    connections: energySourcesConnections
  },

  focus: {
    title: 'Focus',
    version: focusVersion,
    skills: focusSkills,
    connections: focusConnections
  },

  awareness: {
    title: 'Awareness',
    version: awarenessVersion,
    skills: awarenessSkills,
    connections: awarenessConnections
  },

  // Klassen-Tree: erscheint im Klassen-Tab des Toolbar-Selects.
  monk: {
    title: 'Monk · Mönch',
    category: 'class',
    version: monkVersion,
    skills: monkSkills,
    connections: monkConnections
  },

  dance: {
    title: 'Dance',
    // Eigene, kompakte Skala: 0–1000 in fünf 200er-Stufen.
    masteryMax: 1000,
    skills: danceSkills,
    connections: danceConnections
  },

  // acrobatics: {
  //   title: 'Akrobatik',
  //   skills: acrobaticsSkills,
  //   connections: acrobaticsConnections
  // },

  breathwork: {
    title: 'Breathwork',
    version: breathworkVersion,
    skills: breathworkSkills,
    connections: breathworkConnections
  },

  calisthenics: {
    title: 'Calisthenics',
    version: calisthenicsVersion,
    skills: calisthenicsSkills,
    connections: calisthenicsConnections
  },

  martialarts: {
    title: 'Martial Arts',
    version: martialArtsVersion,
    skills: martialArtsSkills,
    connections: martialArtsConnections
  },

  strength: {
    title: 'Strength',
    version: strengthVersion,
    skills: strengthSkills,
    connections: strengthConnections
  },

  supplements: {
    title: 'Supplements',
    version: supplementsVersion,
    skills: supplementsSkills,
    connections: supplementsConnections
  },

  // TEMP: nur für den Design-Vergleich, nach dem Test wieder entfernen.
  designTest: {
    title: 'Design Test',
    skills: designTestSkills,
    connections: []
  }
}

// DESIGN SETTINGS
// Border-Stil: Rahmen, Orb und Grundlook. Der Fortschritt (Mastery/XP)
// wird separat über `nodeProgressModes` gesteuert.
export const skillTreeDesigns = {
  // WICHTIG: Der Key muss dem `id`-Wert (= gespeicherter store-Wert) entsprechen,
  // sonst liefert `skillTreeDesigns[store.design]` undefined.
  modern: {
    id: 'modern',
    name: 'Modern',
    orbStyle: 'default',
    // Glow-Ring folgt dem modernen 16px-Radius des Nodes.
    ring: {inset: 2, radius: 10, strokeWidth: 3}
  },

  fantasy: {
    id: 'fantasy',
    name: 'Fantasy',
    orbStyle: 'gem',
    // Eckig, aber dicker und etwas weiter außen, damit der 10px-Rahmen
    // den Ring nicht optisch schluckt.
    ring: {inset: 1, radius: 3, strokeWidth: 5}
  },

  arcane: {
    id: 'arcane',
    name: 'Arcane',
    orbStyle: 'crystal',
    ring: {inset: 2, radius: 2, strokeWidth: 3}
  },

  // Aufstufung: Shadow → Neon → Shadow Inset → Full Body.
  // Neon Shadow: nur Außenshadow, kein Rand, kein Inset.
  'neon-shadow': {
    id: 'neon-shadow',
    name: 'Neon Shadow',
    orbStyle: 'crystal',
    ring: {inset: 3, radius: 12, strokeWidth: 2}
  },

  // Neon: Außenshadow + Rarity-Rand.
  neon: {
    id: 'neon',
    name: 'Neon',
    orbStyle: 'crystal',
    ring: {inset: 3, radius: 12, strokeWidth: 2}
  },

  // Neon Shadow Inset: Außenshadow + Rand + Inset-Schatten.
  'neon-shadow-inset': {
    id: 'neon-shadow-inset',
    name: 'Neon Shadow Inset',
    orbStyle: 'crystal',
    ring: {inset: 3, radius: 12, strokeWidth: 2}
  },

  // Neon Full Body: wie Neon Shadow Inset, aber mit kräftigerem Inset
  // und ohne Rand (keine eigene Fläche, keine Animation).
  'neon-full-body': {
    id: 'neon-full-body',
    name: 'Neon Full Body',
    orbStyle: 'crystal',
    ring: {inset: 3, radius: 12, strokeWidth: 2}
  },

  // Neon Full Body Borderless: identisch zum Full Body, aber ohne die
  // 1-px-Rarity-Innenkante – nur der kräftige Innenschein.
  'neon-full-body-borderless': {
    id: 'neon-full-body-borderless',
    name: 'Neon Full Body Borderless',
    orbStyle: 'crystal',
    ring: {inset: 3, radius: 12, strokeWidth: 2}
  }
}

/**
 * Baut die vollständige Tree-Liste (Seeds + eigene Trees) in der vom
 * Nutzer festgelegten Reihenfolge. Unbekannte IDs hängen hinten an.
 *
 * @param {{
 *   customSkillTrees?: Object,
 *   skillTreeTitles?: Object,
 *   skillTreeOrder?: string[],
 *   savedTreeIds?: string[],
 *   removedSeedTrees?: string[]
 * }} options
 * @returns {Object} Tree-ID -> Tree-Metadaten inkl. Anzeigename
 */
export function buildSkillTreeCatalog({
  customSkillTrees = {},
  skillTreeTitles = {},
  skillTreeOrder = [],
  savedTreeIds = [],
  removedSeedTrees = []
} = {}) {
  const seeds = {...seedSkillTrees}

  // Tombstones gelten nur für Seeds; werden vor dem Custom-Merge entfernt.
  for (const seedId of Array.isArray(removedSeedTrees) ? removedSeedTrees : []) {
    if (typeof seedId === 'string' && seedId) {
      delete seeds[seedId]
    }
  }

  const trees = {
    ...seeds,
    ...(customSkillTrees ?? {})
  }

  // Gespeicherte Trees ohne Katalog-Metadaten (z. B. nach einem Settings-
  // Reset) trotzdem listen – nicht aber gelöschte Seeds wiederbeleben.
  for (const id of savedTreeIds ?? []) {
    if (
      id &&
      !trees[id] &&
      !Object.prototype.hasOwnProperty.call(seedSkillTrees, id)
    ) {
      trees[id] = {
        title: id,
        skills: []
      }
    }
  }

  const titles = skillTreeTitles ?? {}
  const withTitle = (id, tree) => titles[id]
    ? {...tree, title: titles[id]}
    : tree
  const ordered = {}

  for (const id of skillTreeOrder ?? []) {
    if (trees[id]) {
      ordered[id] = withTitle(id, trees[id])
    }
  }

  for (const [id, tree] of Object.entries(trees)) {
    if (!ordered[id]) {
      ordered[id] = withTitle(id, tree)
    }
  }

  return ordered
}
