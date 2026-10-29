// BREATHWORK
//
// v1: Node-Positionen sind MITTELPUNKTE (wie bei Strength ab v4).
// v2: Atemübungen aus der Video-Library ergänzt (Box 1:4:2:1, Kapalabhati,
//     Wim Hof/Tummo, One Minute Energizing). Bestehende Stände werden beim
//     Laden additiv ergänzt.
export const breathworkVersion = 2

// Die Video-Blöcke verweisen über `videoId` auf Seeds der Video-Library
// (dataVideoLibrary.js). Wird dort ein Seed entfernt/umbenannt, muss die
// ID hier mitgezogen werden.

// Seed-ID des Tummo-Videos aus dataVideoLibrary.js.
const tummoVideoId = 'cd40a993-e32d-4757-88ed-f82c78779776'

export const breathworkSkills = [
  // ── BOX BREATHING ─────────────────────────────────────────────
  {
    id: 'box-breathing',
    title: 'Box Breathing',
    icon: '☐',
    description:
      'Sama Vritti: Einatmung, Pause, Ausatmung und Pause in gleicher Länge ' +
      '(z. B. 4-4-4-4). Ruhiger Einstieg in bewusste Atemführung – gut zum ' +
      'Runterkommen und für Fokus.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 400, y: 100},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: 'c740a18b-60ce-417e-a1ef-e34427b48ce9'
      }
    ]
  },
  {
    id: 'box-breathing-1421',
    title: 'Box Breathing 1:4:2:1',
    icon: '🔲',
    description:
      'Visama Vritti: ungleiches Box Breathing mit langer Pause. Im Video ' +
      '5 s ein, 20 s halten, 10 s aus, 5 s halten. Deutlich fordernder als ' +
      'die gleichmäßige Variante – nur so lange halten, wie es sich sauber anfühlt.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 800, y: 100},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '3fd550b9-345c-4210-9273-62ca6b32e8c8'
      }
    ]
  },

  // ── GRUNDMUSTER ──────────────────────────────────────────────
  {
    id: '44-breathing',
    title: '4:4 Atmung',
    icon: '✨',
    description:
      'An der Wand stehen, mit dem Rücken zur Wand. Schultern leicht nach ' +
      'hinten zur Wand, gerade entspannt stehen. (Über die Wand stabilisieren.) ' +
      '4 Sekunden ein, 4 Sekunden halten, 4 Sekunden aus, 4 Sekunden halten ' +
      '(Wiederholen).',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 360},
    content: []
  },
  {
    id: '24-breathing',
    title: '2:4 Atmung',
    icon: '✨',
    description:
      'Entspannt 2 Sekunden ein, 4 Sekunden aus (Wiederholen). Die längere ' +
      'Ausatmung wirkt beruhigend.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 550, y: 360},
    content: []
  },
  {
    id: 'walking-breathwork',
    title: '4-8 Walking',
    icon: '🚶',
    description:
      'Im Gehen 4 Sekunden ein, 8 Sekunden aus. Rhythmus und Schrittlänge ' +
      'so wählen, dass der Atem ruhig bleibt.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 850, y: 360},
    content: []
  },

  // ── AKTIVIERENDE PRAXEN ──────────────────────────────────────
  {
    id: 'kapalabhati',
    title: 'Kapalabhati / Fire Breathing',
    icon: '🔥',
    description:
      'Kräftige, rhythmische Ausatmungen bei passiver Einatmung. Belebend und ' +
      'fordernd – im Sitzen üben und bei Schwindel oder Unwohlsein sofort pausieren.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 250, y: 620},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '308e3f53-c2ef-4603-a8ef-2a7ddaa51bcb'
      }
    ]
  },
  {
    id: 'wim-hof',
    title: 'Wim Hof Method',
    icon: '🧊',
    description:
      'Zyklische Hyperventilation mit anschließender Atempause: geführt 10 ' +
      'Minuten nach Wim Hof, plus Tummo/Breath of Fire von Breathe and Flow ' +
      '(bhastrika, Retention, Visualisierung). Nur im Sitzen/Liegen üben, ' +
      'niemals im Wasser, und bei Schwindel oder Kribbeln abbrechen.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 600, y: 620},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '6f94bbe2-4418-44dc-ac63-dfc3366added'
      },
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: tummoVideoId
      }
    ]
  },
  {
    id: 'energizing-breath',
    title: 'One Minute Energizing Breath',
    icon: '⚡',
    description:
      'Einminütiger Wachmacher: kurze, kräftige Ausatmungen, während Arme und ' +
      'Oberkörper mitschwingen. Gut als kurzer Reset zwischendurch.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 950, y: 620},
    content: [
      {
        id: crypto.randomUUID(),
        type: 'youtube',
        videoId: '742ae84a-c816-4533-8708-b734813f4c5a'
      }
    ]
  }

  // ── IDEEN / GEPLANTE ERWEITERUNGEN ───────────────────────────
  //
  // Atemwahrnehmung, Bauchatmung, Nasenatmung, langsame Atmung,
  // verlängerte Ausatmung, Coherent/Resonanz, Wechselatmung,
  // Atempause, Atem & Körper, Rhythmische Atmung, Breath Flow,
  // Atemkontrolle, Atemmeditation.
]

export const breathworkConnections = [
  {
    id: 'box-to-1421',
    source: 'box-breathing',
    target: 'box-breathing-1421',
    type: 'recommended'
  },
  {
    id: 'box-to-44',
    source: 'box-breathing',
    target: '44-breathing',
    type: 'recommended'
  },
  {
    id: '44-to-24',
    source: '44-breathing',
    target: '24-breathing',
    type: 'recommended'
  },
  {
    id: '44-to-walking',
    source: '44-breathing',
    target: 'walking-breathwork',
    type: 'recommended'
  },
  {
    id: 'box-to-kapalabhati',
    source: 'box-breathing',
    target: 'kapalabhati',
    type: 'recommended'
  },
  {
    id: 'box-to-energizing',
    source: 'box-breathing',
    target: 'energizing-breath',
    type: 'related'
  },
  {
    id: 'kapalabhati-to-wim-hof',
    source: 'kapalabhati',
    target: 'wim-hof',
    type: 'recommended'
  }
]
