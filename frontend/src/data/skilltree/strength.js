// 1. Beine & Gesäß
// - Goblet Squat – Kniebeuge mit einer Hantel
// - Dumbbell Romanian Deadlift – rumänisches Kreuzheben
// - Dumbbell Lunges – Ausfallschritte
// - Bulgarian Split Squat – einbeinige Kniebeuge
// - Dumbbell Calf Raises – Wadenheben

// 2. Brust & Drücken
// - Dumbbell Floor Press – Bankdrücken auf dem Boden
// - Dumbbell Bench Press – Bankdrücken mit Kurzhanteln, falls eine Bank vorhanden ist
// - Dumbbell Flyes – Butterfly-Bewegung
// - Push-ups – Liegestütze als Ergänzung

// 3. Rücken & Ziehen
// - One-Arm Dumbbell Row – einarmiges Rudern
// - Bent-Over Dumbbell Row – vorgebeugtes Rudern
// - Dumbbell Pullover – Überzüge
// - Dumbbell Reverse Fly – Reverse Butterfly für hintere Schulter und oberen Rücken

// 4. Schultern
// - Dumbbell Shoulder Press – Schulterdrücken
// - Dumbbell Lateral Raise – Seitheben
// - Dumbbell Front Raise – Frontheben
// - Dumbbell Rear Delt Raise – hinteres Schulterheben

// 5. Arme
// - Biceps Curl – Bizepscurls
// - Hammer Curl – Hammer-Curls
// - Concentration Curl – Konzentrationscurls
// - Overhead Triceps Extension – Trizepsstrecken über Kopf
// - Dumbbell Triceps Kickback – Trizeps-Kickbacks

// 6. Core & Stabilität
// - Weighted Dead Bug – Dead Bug mit Zusatzgewicht
// - Dumbbell Russian Twist – Rumpfrotation
// - Dumbbell Suitcase Carry – einseitiges Tragen einer Hantel
// - Dumbbell Farmer's Carry – Tragen zweier Hanteln

// STRENGTH
//
// v4: Node-Positionen sind jetzt MITTELPUNKTE (vorher obere linke Ecke).
//     Dadurch richten sich Nodes an gemeinsam genutzten x-/y-Werten an
//     ihren Achsen aus – unabhängig von ihrer Größe.
export const strengthVersion = 7

export const strengthSkills = [
  // HAUPTKNOTEN
  {
    id: 'dumbells',
    title: 'Hanteln',
    icon: '🏋️‍♂️',
    description: 'Krafttraining mit Kurzhanteln für den ganzen Körper.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 1100, y: 85},
    content: [],
  },

  // SECTION HEADERS
  {
    id: 'header-legs',
    type: 'header',
    title: 'Beine & Gesäß',
    position: {x: 200, y: 241},
    content: [],
  },
  {
    id: 'header-chest',
    type: 'header',
    title: 'Brust & Drücken',
    position: {x: 550, y: 241},
    content: [],
  },
  {
    id: 'header-back',
    type: 'header',
    title: 'Rücken & Ziehen',
    position: {x: 900, y: 241},
    content: [],
  },
  {
    id: 'header-shoulders',
    type: 'header',
    title: 'Schultern',
    position: {x: 1250, y: 241},
    content: [],
  },
  {
    id: 'header-arms',
    type: 'header',
    title: 'Arme',
    position: {x: 1600, y: 241},
    content: [],
  },
  {
    id: 'header-core',
    type: 'header',
    title: 'Core & Stabilität',
    position: {x: 1950, y: 241},
    content: [],
  },

  // 1. BEINE & GESÄSS
  {
    id: 'goblet-squat',
    title: 'Goblet Squat',
    icon: '🦵',
    image: 'https://images.pexels.com/photos/14020554/pexels-photo-14020554.jpeg',
    description: 'Kniebeuge mit einer Hantel vor der Brust.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 375},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'BR4tlEE_A98'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'JO7D6GJ98wY'
      },
    ],
  },
  {
    id: 'romanian-deadlift',
    title: 'Romanian Deadlift',
    icon: '🏋️',
    description: 'Hüftbeuge mit Kurzhanteln für Beinrückseite und Gesäß.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 555},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'hQgFixeXdZo', // Dumbbell Romanian Deadlift – Tutorial
      },
    ],
  },
  {
    id: 'dumbbell-lunges',
    title: 'Dumbbell Lunges',
    icon: '🦵',
    description: 'Ausfallschritte mit Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 735},
    content: [],
  },
  {
    id: 'bulgarian-split-squat',
    title: 'Bulgarian Split Squat',
    icon: '🏋️',
    description: 'Einbeinige Kniebeuge mit erhöhtem hinterem Fuß.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 915},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'YUuY2EjrWoE', // Short: Tutorial unter 60 Sekunden
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'o7yFuIR9XVU', // Short: Bulgarian Split Squat
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'hiLF_pF3EJM', // Längeres Tutorial
      },
    ],
  },
  {
    id: 'dumbbell-calf-raises',
    title: 'Dumbbell Calf Raises',
    icon: '🦶',
    description: 'Wadenheben mit Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 200, y: 1095},
    content: [],
  },

  // 2. BRUST & DRÜCKEN
  {
    id: 'dumbbell-floor-press',
    title: 'Dumbbell Floor Press',
    icon: '💪',
    image: 'https://images.unsplash.com/photo-1692369608021-d0596234ce14?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    description: 'Brustdrücken mit Kurzhanteln auf dem Boden.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 550, y: 375},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'uUGDRwge4F8', // ScottHermanFitness
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'UBmpZ7l5Nlk',
      }
      // {
      //   id: crypto.randomUUID(),
      //   type: 'youtube',
      //   youtubeId: 'TvPviMnKg6s', // sehr kurz - recap
      // },
    ],
  },
  {
    id: 'dumbbell-bench-press',
    title: 'Dumbbell Bench Press',
    icon: '💪',
    description: 'Brustdrücken mit Kurzhanteln auf einer Trainingsbank.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 550, y: 555},
    content: [],
  },
  {
    id: 'dumbbell-flyes',
    title: 'Dumbbell Flyes',
    icon: '🪽',
    description: 'Brustübung mit seitlich geführten Armen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 550, y: 735},
    content: [],
  },
  {
    id: 'push-ups',
    title: 'Push-ups',
    icon: '💪',
    description: 'Liegestütze als ergänzende Druckübung ohne Hanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 550, y: 915},
    content: [],
  },

  // 3. RÜCKEN & ZIEHEN
  {
    id: 'one-arm-dumbbell-row',
    title: 'One-Arm Dumbbell Row',
    icon: '🦾',
    image: 'https://images.pexels.com/photos/12890887/pexels-photo-12890887.jpeg',
    description: 'Einarmiges Rudern mit einer Kurzhantel.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 900, y: 375},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: '6TSP1TRMUzs', // ScottHermanFitness
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'djKXLt7kv7Q', // Jeff Nippard
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'gfUg6qWohTk', // ATHLEAN-X
      }
    ],
  },
  {
    id: 'bent-over-dumbbell-row',
    title: 'Bent-Over Dumbbell Row',
    icon: '🏋️',
    description: 'Vorgebeugtes Rudern mit zwei Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 900, y: 555},
    content: [],
  },
  {
    id: 'dumbbell-pullover',
    title: 'Dumbbell Pullover',
    icon: '💪',
    description: 'Überzüge mit einer Kurzhantel.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 900, y: 735},
    content: [],
  },
  {
    id: 'dumbbell-reverse-fly',
    title: 'Dumbbell Reverse Fly',
    icon: '🪽',
    description: 'Reverse Butterfly für hintere Schulter und oberen Rücken.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 900, y: 915},
    content: [],
  },

  // 4. SCHULTERN
  {
    id: 'dumbbell-shoulder-press',
    title: 'Dumbbell Shoulder Press',
    icon: '🏋️‍♂️',
    description: 'Schulterdrücken mit Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1250, y: 375},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'qEwKCR5JCog', // ScottHermanFitness
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'k6tzKisR3NY', // (kind of overdrive short, though popular)
      }
    ],
  },
  {
    id: 'dumbbell-lateral-raise',
    title: 'Dumbbell Lateral Raise',
    icon: '💪',
    description: 'Seitheben mit Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1250, y: 555},
    content: [],
  },
  {
    id: 'dumbbell-front-raise',
    title: 'Dumbbell Front Raise',
    icon: '💪',
    description: 'Frontheben mit Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1250, y: 735},
    content: [],
  },
  {
    id: 'dumbbell-rear-delt-raise',
    title: 'Dumbbell Rear Delt Raise',
    icon: '🪽',
    description: 'Gezieltes Training der hinteren Schultermuskulatur.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1250, y: 915},
    content: [],
  },

  // 5. ARME
  {
    id: 'dumbbell-biceps-curl',
    title: 'Biceps Curl',
    icon: '💪',
    image: 'https://images.unsplash.com/photo-1681040517791-aba993f05b2b?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    description: 'Klassische Bizepscurls mit Kurzhanteln.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1600, y: 375},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'sAq_ocpRh_I', // ScottHermanFitness
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'zC3nLlEvin4', // ScottHermanFitness
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'av7-8igSXTs', // LIVESTRONG
      },
    ],
  },
  {
    id: 'hammer-curl',
    title: 'Hammer Curl',
    icon: '💪',
    image: 'https://images.unsplash.com/photo-1532384661798-58b53a4fbe37?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    description: 'Bizeps- und Unterarmtraining mit neutralem Griff.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1600, y: 555},
    content: [],
  },
  {
    id: 'concentration-curl',
    title: 'Concentration Curl',
    icon: '💪',
    description: 'Konzentrierte Bizepscurls im Sitzen.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1600, y: 735},
    content: [],
  },
  {
    id: 'overhead-triceps-extension',
    title: 'Overhead Triceps Extension',
    icon: '💪',
    description: 'Trizepsstrecken mit einer Hantel über dem Kopf.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1600, y: 915},
    content: [],
  },
  {
    id: 'dumbbell-triceps-kickback',
    title: 'Dumbbell Triceps Kickback',
    icon: '💪',
    description: 'Trizepsstrecken mit nach hinten geführtem Unterarm.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1600, y: 1095},
    content: [],
  },

  // 6. CORE & STABILITÄT
  { // TODO: gefährliche Übung aussortieren!?
    id: 'weighted-dead-bug',
    title: 'Weighted Dead Bug',
    icon: '🧘',
    description: 'Rumpfstabilitätsübung mit leichtem Zusatzgewicht.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1950, y: 375},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'TDJWeNydYHg', // Dale Dymkoski
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'yUiZpr9ngIA', // The Condition Co.
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'JJFSnqwlVv0', // Albany Movement and Fitness
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: '-8xqJ2xXs2A', // Claire DeFitt
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'TeNg1oTvlVM', // Caroline Girvan (HIIT Workout)
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        youtubeId: 'zechBkcIMf0', // Southern California University of Health Sciences (No Weights)
      },
    ],
  },
  {
    id: 'dumbbell-russian-twist',
    title: 'Dumbbell Russian Twist',
    icon: '🔄',
    description: 'Rumpfrotation mit Zusatzgewicht.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1950, y: 555},
    content: [],
  },
  {
    id: 'dumbbell-suitcase-carry',
    title: 'Dumbbell Suitcase Carry',
    icon: '🚶',
    description: 'Einseitiges Tragen einer Kurzhantel.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1950, y: 735},
    content: [],
  },
  {
    id: 'farmers-carry',
    title: "Farmer's Carry",
    icon: '🚶',
    description: 'Gehen mit zwei Kurzhanteln für Griffkraft und Rumpfstabilität.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 1950, y: 915},
    content: [],
  },
]

export const strengthConnections = [
  // BEINE & GESÄSS
  {
    id: 'dumbells-to-header-legs',
    source: 'dumbells',
    target: 'header-legs',
    type: 'prerequisite'
  },
  {
    id: 'header-legs-to-goblet-squat',
    source: 'header-legs',
    target: 'goblet-squat',
    type: 'prerequisite'
  },
  {
    id: 'goblet-squat-to-romanian-deadlift',
    source: 'goblet-squat',
    target: 'romanian-deadlift',
    type: 'prerequisite'
  },
  {
    id: 'romanian-deadlift-to-lunges',
    source: 'romanian-deadlift',
    target: 'dumbbell-lunges',
    type: 'prerequisite'
  },
  {
    id: 'lunges-to-bulgarian-split-squat',
    source: 'dumbbell-lunges',
    target: 'bulgarian-split-squat',
    type: 'prerequisite'
  },
  {
    id: 'bulgarian-split-squat-to-calf-raises',
    source: 'bulgarian-split-squat',
    target: 'dumbbell-calf-raises',
    type: 'prerequisite'
  },

  // BRUST & DRÜCKEN
  {
    id: 'dumbells-to-header-chest',
    source: 'dumbells',
    target: 'header-chest',
    type: 'prerequisite'
  },
  {
    id: 'header-chest-to-floor-press',
    source: 'header-chest',
    target: 'dumbbell-floor-press',
    type: 'prerequisite'
  },
  {
    id: 'floor-press-to-bench-press',
    source: 'dumbbell-floor-press',
    target: 'dumbbell-bench-press',
    type: 'prerequisite'
  },
  {
    id: 'bench-press-to-flyes',
    source: 'dumbbell-bench-press',
    target: 'dumbbell-flyes',
    type: 'prerequisite'
  },
  {
    id: 'flyes-to-push-ups',
    source: 'dumbbell-flyes',
    target: 'push-ups',
    type: 'prerequisite'
  },

  // RÜCKEN & ZIEHEN
  {
    id: 'dumbells-to-header-back',
    source: 'dumbells',
    target: 'header-back',
    type: 'prerequisite'
  },
  {
    id: 'header-back-to-row',
    source: 'header-back',
    target: 'one-arm-dumbbell-row',
    type: 'prerequisite'
  },
  {
    id: 'row-to-bent-over-row',
    source: 'one-arm-dumbbell-row',
    target: 'bent-over-dumbbell-row',
    type: 'prerequisite'
  },
  {
    id: 'bent-over-row-to-pullover',
    source: 'bent-over-dumbbell-row',
    target: 'dumbbell-pullover',
    type: 'prerequisite'
  },
  {
    id: 'pullover-to-reverse-fly',
    source: 'dumbbell-pullover',
    target: 'dumbbell-reverse-fly',
    type: 'prerequisite'
  },

  // SCHULTERN
  {
    id: 'dumbells-to-header-shoulders',
    source: 'dumbells',
    target: 'header-shoulders',
    type: 'prerequisite'
  },
  {
    id: 'header-shoulders-to-shoulder-press',
    source: 'header-shoulders',
    target: 'dumbbell-shoulder-press',
    type: 'prerequisite'
  },
  {
    id: 'shoulder-press-to-lateral-raise',
    source: 'dumbbell-shoulder-press',
    target: 'dumbbell-lateral-raise',
    type: 'prerequisite'
  },
  {
    id: 'lateral-raise-to-front-raise',
    source: 'dumbbell-lateral-raise',
    target: 'dumbbell-front-raise',
    type: 'prerequisite'
  },
  {
    id: 'front-raise-to-rear-delt-raise',
    source: 'dumbbell-front-raise',
    target: 'dumbbell-rear-delt-raise',
    type: 'prerequisite'
  },

  // ARME
  {
    id: 'dumbells-to-header-arms',
    source: 'dumbells',
    target: 'header-arms',
    type: 'prerequisite'
  },
  {
    id: 'header-arms-to-biceps-curl',
    source: 'header-arms',
    target: 'dumbbell-biceps-curl',
    type: 'prerequisite'
  },
  {
    id: 'biceps-curl-to-hammer-curl',
    source: 'dumbbell-biceps-curl',
    target: 'hammer-curl',
    type: 'prerequisite'
  },
  {
    id: 'hammer-curl-to-concentration-curl',
    source: 'hammer-curl',
    target: 'concentration-curl',
    type: 'prerequisite'
  },
  {
    id: 'concentration-curl-to-triceps-extension',
    source: 'concentration-curl',
    target: 'overhead-triceps-extension',
    type: 'prerequisite'
  },
  {
    id: 'triceps-extension-to-kickback',
    source: 'overhead-triceps-extension',
    target: 'dumbbell-triceps-kickback',
    type: 'prerequisite'
  },

  // CORE & STABILITÄT
  {
    id: 'dumbells-to-header-core',
    source: 'dumbells',
    target: 'header-core',
    type: 'prerequisite'
  },
  {
    id: 'header-core-to-dead-bug',
    source: 'header-core',
    target: 'weighted-dead-bug',
    type: 'prerequisite'
  },
  {
    id: 'dead-bug-to-russian-twist',
    source: 'weighted-dead-bug',
    target: 'dumbbell-russian-twist',
    type: 'prerequisite'
  },
  {
    id: 'russian-twist-to-suitcase-carry',
    source: 'dumbbell-russian-twist',
    target: 'dumbbell-suitcase-carry',
    type: 'prerequisite'
  },
  {
    id: 'suitcase-carry-to-farmers-carry',
    source: 'dumbbell-suitcase-carry',
    target: 'farmers-carry',
    type: 'prerequisite'
  },
]
