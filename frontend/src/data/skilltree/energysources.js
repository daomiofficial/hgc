// region ENERGY SOURCES SKILLS

export const energySourcesSkills = [
  {
    id: 'energy-sources',
    title: 'Energiequellen',
    icon: '💃',
    description: 'Es gibt viele Energiequellen, nicht eine allein wird der Schlüssel zu deiner Erfüllung sein, '
      + 'sondern viele Quellen nutzen zu können und eine gute Balance und einen vernünftigen Kompromiss zu schaffen.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 600, y: 0},
    content: [

    ]
  },

  {
    id: 'strong-will',
    title: 'Ein starker Wille',
    icon: '🌊',
    description:
      'Ein starker Wille liefert unglaublich viel Energie, wenn die Entscheidung fest ist und man mit Elan voranschreitet.'
      + 'Schlüssel 1: Bewusste Feste Entscheidung - entsteht, wenn du dich bewusst für einen Weg entscheidest.'
      + 'Schlüssel 2: Durchsetzungsfähigkeit - Nur mit Kraft, Überzeugung und Glaube an dich selbst, wirst du es schaffen!'
      + 'Disziplin bedeutet, diese Energie (Entscheidung, Überzeugung, Glaube) in Handlung umzusetzen: '
      + 'Entscheide dich für einen nächsten Schritt und beginne, auch wenn Motivation oder Lust gerade fehlen. '
      + 'Wille wird stärker, wenn du dir selbst immer wieder beweist: Ich tue, was ich mir vorgenommen habe.'
      + 'Regel: Kraft folgt der Handlung hinterher - Kraft entsteht nicht vor der Handlung'
      + 'Entscheidung → Handlung → Selbstwirksamkeit → stärkerer Wille',
    rarity: 'legendary',
    mastery: 0,
    state: 'available',
    position: {x: 600, y: 200},
    content: [
    ]
  },
  {
    id: 'sun',
    title: 'Die Sonne',
    icon: '☀️',
    description:
      'Die Sonne liefert Licht und Wärme und beeinflusst deinen Tagesrhythmus. '
      + 'Nutze sie aktiv: Geh möglichst früh am Tag nach draußen, bewege dich im Tageslicht '
      + 'und lass Sonne und frische Luft auf deinen Körper wirken. '
      + 'Regelmäßiges Tageslicht hilft dir, wach und im Rhythmus zu bleiben.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 800, y: 200},
    content: []
  },
  {
    id: 'nutrition',
    title: 'Ernährung',
    icon: '🍎',
    description:
      'Dein Körper kann nur leisten, wenn du ihm Energie und Baustoffe gibst. '
      + 'Nutze Ernährung bewusst: Iss regelmäßig vollwertige Mahlzeiten, die dich satt machen '
      + 'und dich mit Kohlenhydraten, Eiweiß, Fetten, Flüssigkeit und wichtigen Mikronährstoffen versorgen. '
      + 'Gute Ernährung gibt dir nicht nur Energie für den Moment, sondern unterstützt auch deine Regeneration.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 1000, y: 200},
    content: []
  },
  {
    id: 'movement',
    title: 'Bewegung',
    icon: '🏃',
    description:
      'Bewegung kann Energie freisetzen, obwohl sie zunächst Kraft kostet. '
      + 'Nutze sie aktiv: Geh spazieren, tanze, trainiere, dehne dich oder bring deinen Körper auf andere Weise in Bewegung. '
      + 'Passe die Intensität an deinen Zustand an. Ziel ist nicht Erschöpfung, sondern Aktivierung und ein Körper, der sich lebendig anfühlt.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 400, y: 200},
    content: []
  },
  {
    id: 'rest',
    title: 'Schlaf & Erholung',
    icon: '🌙',
    description:
      'Nicht jede Energie wird durch Aktivität gewonnen. Manche Energie entsteht, wenn du aufhörst, sie zu verbrauchen. '
      + 'Nutze Schlaf und bewusste Erholung, um Körper und Geist zu regenerieren. '
      + 'Lerne den Unterschied zwischen echter Erholung und bloßer Ablenkung: Erholung bringt dich zurück zu dir selbst.',
    rarity: 'epic',
    mastery: 0,
    state: 'available',
    position: {x: 400, y: 400},
    content: []
  },
  {
    id: 'music',
    title: 'Musik',
    icon: '🎵',
    description:
      'Musik kann deinen emotionalen Zustand unmittelbar verändern. '
      + 'Nutze sie bewusst: Singe, spiele ein Instrument, tanze, höre Musik oder erschaffe selbst etwas. '
      + 'Musik kann Energie aktivieren, Spannung lösen und Gefühle in Bewegung bringen.',
    rarity: 'epic',
    mastery: 0,
    state: 'available',
    position: {x: 900, y: 400},
    content: []
  },
  {
    id: 'connection',
    title: 'Verbindung',
    icon: '❤️',
    description:
      'Menschen sind keine isolierten Wesen. Verbindung kann Kraft geben, wenn du dich gesehen, verstanden und angenommen fühlst. '
      + 'Nutze diese Quelle aktiv: Verbringe Zeit mit Menschen, die dir guttun, sprich ehrlich, teile deine Freude und unterstütze andere. '
      + 'Gute Verbindung bedeutet nicht, ständig unter Menschen zu sein, sondern Beziehungen zu pflegen, in denen Energie fließen darf.',
    rarity: 'epic',
    mastery: 0,
    state: 'available',
    position: {x: 1200, y: 200},
    content: []
  },
]

// region ENERGY SOURCES CONNECTIONS

export const energySourcesConnections = [
  {
    id: 'energy-sources-strong-will',
    source: 'energy-sources',
    target: 'strong-will',
    type: 'prerequisite'
  },
  {
    id: 'energy-sources-sun',
    source: 'energy-sources',
    target: 'sun',
    type: 'prerequisite'
  },
  {
    id: 'energy-sources-nutrition',
    source: 'energy-sources',
    target: 'nutrition',
    type: 'prerequisite'
  },
  {
    id: 'energy-sources-movement',
    source: 'energy-sources',
    target: 'movement',
    type: 'prerequisite'
  },
  {
    id: 'energy-sources-rest',
    source: 'energy-sources',
    target: 'rest',
    type: 'prerequisite'
  },
  {
    id: 'energy-sources-music',
    source: 'energy-sources',
    target: 'music',
    type: 'prerequisite'
  },
  {
    id: 'energy-sources-connection',
    source: 'energy-sources',
    target: 'connection',
    type: 'prerequisite'
  },
]

// endregion
