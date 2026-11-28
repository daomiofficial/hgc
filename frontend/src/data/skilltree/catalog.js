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
  }
}

/**
 * Baut die vollständige Tree-Liste (Seeds + eigene Trees) in der vom
 * Nutzer festgelegten Reihenfolge. Unbekannte IDs hängen hinten an.
 *
 * @param {{
 *   customSkillTrees?: Object,
 *   skillTreeTitles?: Object,
 *   skillTreeOrder?: string[]
 * }} options
 * @returns {Object} Tree-ID -> Tree-Metadaten inkl. Anzeigename
 */
export function buildSkillTreeCatalog({
  customSkillTrees = {},
  skillTreeTitles = {},
  skillTreeOrder = []
} = {}) {
  const trees = {
    ...seedSkillTrees,
    ...(customSkillTrees ?? {})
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
