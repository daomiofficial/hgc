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
    image: 'https://images.pexels.com/photos/4553272/pexels-photo-4553272.jpeg',
    description:
      'Gleichmäßiges Atemmuster mit Einatmung, Pause, Ausatmung und Pause.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 360, y: 74},
    content: [
      {
        id: 'bdb6e8d3-8d89-4185-aead-2ecff37b4362',
        type: 'youtube',
        videoId: 'c740a18b-60ce-417e-a1ef-e34427b48ce9'
      }
    ]
  },

  // ── GRUNDMUSTER ──────────────────────────────────────────────
  {
    id: '44-breathing',
    title: '4:4 Atmung',
    icon: '✨',
    image: 'https://images.pexels.com/photos/4553272/pexels-photo-4553272.jpeg',
    description:
      'An der Wand stehen, mit dem Rücken zur Wand. Schultern leicht nach ' +
      'hinten zur Wand, gerade entspannt stehen. (Über die Wand stabilisieren.) ' +
      '4 Sekunden ein, 4 Sekunden halten, 4 Sekunden aus, 4 Sekunden halten ' +
      '(Wiederholen)',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 540, y: 322},
    content: []
  },
  {
    id: '24-breathing',
    title: '2:4 Atmung',
    icon: '✨',
    image: 'https://images.pexels.com/photos/4553272/pexels-photo-4553272.jpeg',
    description: 'Entspannt 4 Sekunden ein, 4 Sekunden aus (Wiederholen)',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 300, y: 322},
    content: []
  },
  {
    id: 'walking-breathwork',
    title: '4-8 Walking',
    icon: '✨',
    image: 'https://images.pexels.com/photos/20380135/pexels-photo-20380135.jpeg',
    description: 'Entspannt 4 Sekunden ein, 4 Sekunden aus (Wiederholen)',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 80, y: 322},
    content: []
  },

  // ── BOX-BREATHING-VARIANTE ───────────────────────────────────
  {
    id: 'box-breathing-1421',
    title: 'Box Breathing 1:4:2:1',
    icon: '🔲',
    image: 'https://images.pexels.com/photos/4553272/pexels-photo-4553272.jpeg',
    description:
      'Visama Vritti: ungleiches Box Breathing mit langer Pause. Im Video ' +
      '5 s ein, 20 s halten, 10 s aus, 5 s halten. Deutlich fordernder als ' +
      'die gleichmäßige Variante – nur so lange halten, wie es sich sauber anfühlt.',
    rarity: 'rare',
    mastery: 0,
    state: 'active',
    position: {x: 480, y: 570},
    content: [
      {
        id: '8b313704-f196-4e35-ae12-09aceead265b',
        type: 'youtube',
        videoId: '3fd550b9-345c-4210-9273-62ca6b32e8c8'
      }
    ]
  },

  // ── AKTIVIERENDE PRAXEN ──────────────────────────────────────
  {
    id: 'kapalabhati',
    title: 'Kapalabhati / Fire Breathing',
    icon: '🔥',
    image:
      'https://imgs.search.brave.com/Knw7hHQm1L-1NmY6kW-CO9gF_Ryle7TRcW03NbWj_bo/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9rYXZh/YWx5YS5jb20vd3At/Y29udGVudC91cGxv/YWRzLzIwMjUvMTIv/Y2xhcmlkYWQtbWVu/dGFsLmpwZWcud2Vi/cA',
    description:
      'Kräftige, rhythmische Ausatmungen bei passiver Einatmung. Belebend und ' +
      'fordernd – im Sitzen üben und bei Schwindel oder Unwohlsein sofort pausieren.',
    rarity: 'epic',
    mastery: 0,
    state: 'active',
    position: {x: 760, y: 74},
    content: [
      {
        id: '2155173e-4fbd-4b8e-a6ef-a207a0f2b945',
        type: 'youtube',
        videoId: '308e3f53-c2ef-4603-a8ef-2a7ddaa51bcb'
      }
    ]
  },
  {
    id: 'wim-hof',
    title: 'Wim Hof Method',
    icon: '🧊',
    image:
      'https://imgs.search.brave.com/fPhFOg8O4yLehXyRb19krQ55hoJtaLDK459Eb_5y1B0/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly93d3cu/Z2l2ZXN5b3Vqb3ku/Y29tL2ZpbGVyL2Nh/bm9uaWNhbC8xNzU1/OTAxMjI5LzcxLw',
    description:
      'Zyklische Hyperventilation mit anschließender Atempause: geführt 10 ' +
      'Minuten nach Wim Hof, plus Tummo/Breath of Fire von Breathe and Flow ' +
      '(bhastrika, Retention, Visualisierung). Nur im Sitzen/Liegen üben, ' +
      'niemals im Wasser, und bei Schwindel oder Kribbeln abbrechen.',
    rarity: 'legendary',
    mastery: 0,
    state: 'active',
    position: {x: 760, y: 322},
    content: [
      {
        id: '6a6cde13-a0ac-4e3b-9a42-0c3f8e532945',
        type: 'youtube',
        videoId: '6f94bbe2-4418-44dc-ac63-dfc3366added'
      },
      {
        id: '9a4ea08f-ff75-4bae-b4da-3e1debd7a88a',
        type: 'youtube',
        videoId: tummoVideoId
      }
    ]
  },
  {
    id: 'energizing-breath',
    title: 'One Minute Energizing Breath',
    icon: '⚡',
    image: 'https://images.pexels.com/photos/3807632/pexels-photo-3807632.jpeg',
    description:
      'Einminütiger Wachmacher: kurze, kräftige Ausatmungen, während Arme und ' +
      'Oberkörper mitschwingen. Gut als kurzer Reset zwischendurch.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'active',
    position: {x: 980, y: 74},
    content: [
      {
        id: '9d64c9b0-0a15-4345-9989-692f502a007f',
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
    id: 'box-to-44',
    source: 'box-breathing',
    target: '44-breathing',
    type: 'prerequisite'
  },
  {
    id: 'kapalabhati-to-wim-hof',
    source: 'kapalabhati',
    target: 'wim-hof',
    type: 'recommended'
  },
  {
    id: 'edge-44-breathing-box-breathing-1421-1793328326289',
    source: '44-breathing',
    target: 'box-breathing-1421',
    type: 'related'
  },
  {
    id: 'edge-box-breathing-box-breathing-1421-1793328331091',
    source: 'box-breathing',
    target: 'box-breathing-1421',
    type: 'prerequisite'
  },
  {
    id: 'edge-box-breathing-24-breathing-1793328378554',
    source: 'box-breathing',
    target: '24-breathing',
    type: 'related'
  },
  {
    id: 'edge-box-breathing-walking-breathwork-1793328391433',
    source: 'box-breathing',
    target: 'walking-breathwork',
    type: 'related'
  }
]
