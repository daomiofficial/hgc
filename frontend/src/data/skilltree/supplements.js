// SUPPLEMENTS
//
// Orientierungswissen zu Nahrungsergänzung. Bewusst ohne Dosierungs- oder
// Heilversprechen: Die Nodes beschreiben, wofür ein Stoff steht und worauf
// man bei Qualität und Einordnung achten sollte.
//
// v1: Node-Positionen sind MITTELPUNKTE (wie seit Strength v4).
// v2: Nach Gruppen sortiert (Makronährstoffe, Vitamine, Mineralstoffe,
//     Weitere Stoffe) inkl. Section-Headern. Vitamine A/B/C ergänzt,
//     Omega-3 als Untergruppe von Fett eingeordnet.
export const supplementsVersion = 2

export const supplementsSkills = [
  // HAUPTKNOTEN
  {
    id: 'supplements',
    title: 'Supplements',
    icon: '🧪',
    description:
      'Nahrungsergänzung ist Ergänzung, kein Ersatz für eine ausgewogene Ernährung. ' +
      'Sinnvoll ist sie vor allem bei konkretem Bedarf – nicht auf Verdacht. ' +
      'Bei Mangelverdacht oder Vorerkrankungen ärztlich abklären.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 900, y: 80},
    content: []
  },
  {
    id: 'supplements-basics',
    title: 'Grundlagen',
    icon: '📋',
    description:
      'Wann Ergänzung überhaupt sinnvoll ist, wie man Bedarf erkennt und ' +
      'warum Qualität und Deklaration wichtiger sind als die Menge.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 900, y: 200},
    content: []
  },

  // SECTION HEADER
  {
    id: 'header-macros',
    type: 'header',
    title: 'Makronährstoffe',
    position: {x: 200, y: 360},
    content: []
  },
  {
    id: 'header-vitamins',
    type: 'header',
    title: 'Vitamine',
    position: {x: 700, y: 360},
    content: []
  },
  {
    id: 'header-minerals',
    type: 'header',
    title: 'Mineralstoffe',
    position: {x: 1200, y: 360},
    content: []
  },
  {
    id: 'header-other',
    type: 'header',
    title: 'Weitere Stoffe',
    position: {x: 1650, y: 360},
    content: []
  },

  // 1. MAKRONÄHRSTOFFE
  {
    id: 'supplements-protein',
    title: 'Protein',
    icon: '🥚',
    description:
      'Eiweißbedarf, Quellen und Timing. Für die meisten Menschen über die ' +
      'normale Ernährung abdeckbar – Ergänzung ist eine Bequemlichkeitsfrage.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 500},
    content: []
  },
  {
    id: 'supplements-carbs',
    title: 'Kohlenhydrate',
    icon: '🍚',
    description:
      'Wichtigster Energieträger für Training und Alltag. Relevant sind Menge, ' +
      'Qualität (Ballaststoffe, Verarbeitungsgrad) und Timing rund um Belastung.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 680},
    content: []
  },
  {
    id: 'supplements-fats',
    title: 'Fett',
    icon: '🥑',
    description:
      'Essenzielle Fettsäuren, Hormonbildung und Aufnahme fettlöslicher Vitamine. ' +
      'Omega-3 ist keine eigene Makro-Kategorie, sondern eine Untergruppe der Fette.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 860},
    content: []
  },
  {
    id: 'supplements-omega3',
    title: 'Omega-3',
    icon: '🐟',
    description:
      'Mehrfach ungesättigte Fettsäuren: ALA (pflanzlich, z. B. Leinöl, Walnüsse) ' +
      'sowie EPA und DHA (Fisch bzw. Algenöl). Zählt zu den Fetten, nicht als ' +
      'eigener Makronährstoff. Entscheidend sind Gehalt pro Portion, Oxidationsschutz ' +
      'und nachvollziehbare Herkunft.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 1040},
    content: []
  },

  // 2. VITAMINE
  {
    id: 'supplements-vitamin-a',
    title: 'Vitamin A',
    icon: '🥕',
    description:
      'Fettlöslich; wichtig für Sehen, Haut und Immunsystem. Kommt als Beta-Carotin ' +
      'aus pflanzlichen Quellen oder als Retinol aus tierischen Quellen – bei Retinol ' +
      'ist eine Überdosierung möglich.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 700, y: 500},
    content: []
  },
  {
    id: 'supplements-vitamin-b',
    title: 'Vitamin B',
    icon: '🌾',
    description:
      'Sammelgruppe (B1, B2, B3, B5, B6, B7, B9/Folsäure, B12). Wasserlöslich, ' +
      'zentral für Energiestoffwechsel und Nerven. B12 ist bei rein pflanzlicher ' +
      'Ernährung kritisch.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 700, y: 680},
    content: []
  },
  {
    id: 'supplements-vitamin-c',
    title: 'Vitamin C',
    icon: '🍊',
    description:
      'Wasserlöslich; Antioxidans, wichtig für Kollagenbildung und die Aufnahme ' +
      'von pflanzlichem Eisen. Über Obst und Gemüse meist gut abdeckbar.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 700, y: 860},
    content: []
  },
  {
    id: 'supplements-vitamin-d',
    title: 'Vitamin D',
    icon: '☀️',
    description:
      'Bildung über Sonnenlicht, Einordnung des eigenen Status und warum ' +
      'eine Überdosierung vermeidbar ist. Status nicht raten, sondern messen.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 700, y: 1040},
    content: []
  },

  // 3. MINERALSTOFFE
  {
    id: 'supplements-magnesium',
    title: 'Magnesium',
    icon: '🌿',
    description:
      'Elektrolyt mit Rolle für Muskel- und Nervenfunktion. Relevant sind ' +
      'Verbindungsform, Verträglichkeit und die Frage, ob wirklich ein Mangel besteht.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1200, y: 500},
    content: []
  },

  // 4. WEITERE STOFFE
  {
    id: 'supplements-creatine',
    title: 'Kreatin',
    icon: '⚡',
    description:
      'Kein Makronährstoff, kein Vitamin und kein Mineral, sondern ein ' +
      'Aminosäure-Derivat. Im Muskel als Phosphokreatin gespeichert und dort ' +
      'direkt an der Energiebereitstellung beteiligt. Einer der am besten ' +
      'untersuchten Stoffe im Kraftsport – wichtig sind Reinheit und ' +
      'kontinuierliche Einnahme.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 1650, y: 500},
    content: []
  },
  {
    id: 'supplements-bioavailability',
    title: 'Bioverfügbarkeit',
    icon: '📋',
    description:
      'Supplemente in ihren Einzelteilen: Wie gut eine Verbindung aufgenommen ' +
      'wird, hängt von der Form ab (z. B. Magnesiumcitrat vs. -oxid, ' +
      'verschiedene Zink- und Eisenformen) und davon, ob weitere Stoffe die ' +
      'Aufnahme fördern oder hemmen.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 1650, y: 680},
    content: []
  }
]

export const supplementsConnections = [
  // ORIENTIERUNG
  {
    id: 'supplements-to-basics',
    source: 'supplements',
    target: 'supplements-basics',
    type: 'prerequisite'
  },

  // GRUPPEN
  {
    id: 'basics-to-macros',
    source: 'supplements-basics',
    target: 'header-macros',
    type: 'prerequisite'
  },
  {
    id: 'basics-to-vitamins',
    source: 'supplements-basics',
    target: 'header-vitamins',
    type: 'prerequisite'
  },
  {
    id: 'basics-to-minerals',
    source: 'supplements-basics',
    target: 'header-minerals',
    type: 'prerequisite'
  },
  {
    id: 'basics-to-other',
    source: 'supplements-basics',
    target: 'header-other',
    type: 'prerequisite'
  },

  // MAKRONÄHRSTOFFE
  {
    id: 'macros-to-protein',
    source: 'header-macros',
    target: 'supplements-protein',
    type: 'prerequisite'
  },
  {
    id: 'protein-to-carbs',
    source: 'supplements-protein',
    target: 'supplements-carbs',
    type: 'prerequisite'
  },
  {
    id: 'carbs-to-fats',
    source: 'supplements-carbs',
    target: 'supplements-fats',
    type: 'prerequisite'
  },
  {
    id: 'fats-to-omega3',
    source: 'supplements-fats',
    target: 'supplements-omega3',
    type: 'prerequisite'
  },

  // VITAMINE
  {
    id: 'vitamins-to-a',
    source: 'header-vitamins',
    target: 'supplements-vitamin-a',
    type: 'prerequisite'
  },
  {
    id: 'vitamin-a-to-b',
    source: 'supplements-vitamin-a',
    target: 'supplements-vitamin-b',
    type: 'prerequisite'
  },
  {
    id: 'vitamin-b-to-c',
    source: 'supplements-vitamin-b',
    target: 'supplements-vitamin-c',
    type: 'prerequisite'
  },
  {
    id: 'vitamin-c-to-d',
    source: 'supplements-vitamin-c',
    target: 'supplements-vitamin-d',
    type: 'prerequisite'
  },

  // MINERALSTOFFE
  {
    id: 'minerals-to-magnesium',
    source: 'header-minerals',
    target: 'supplements-magnesium',
    type: 'prerequisite'
  },

  // WEITERE STOFFE
  {
    id: 'other-to-creatine',
    source: 'header-other',
    target: 'supplements-creatine',
    type: 'prerequisite'
  },
  {
    id: 'creatine-to-bioavailability',
    source: 'supplements-creatine',
    target: 'supplements-bioavailability',
    type: 'prerequisite'
  }
]
