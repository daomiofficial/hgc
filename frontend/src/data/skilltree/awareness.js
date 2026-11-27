// AWARENESS
//
// Konzept-Tree rund um Fokus-Kanalisierung (angelehnt an FPS-Verhalten):
// Fokus ist das Ziel (target). Zwei Perspektiven (Broad/Narrow), je drei
// Kanalisierungsmodi (Tracking, Flicking, Zooming). Daraus entstehen drei
// Zustände (verwirrt, fokussiert, abgelenkt) und daraus fünf Folgezustände
// (gestoppt, Kupplung, Flow, entspannt, gelangweilt) – plus Kompass als
// Einordnung.
//
// v1: Node-Positionen sind MITTELPUNKTE (wie seit Strength v4).
export const awarenessVersion = 1

export const awarenessSkills = [
  // ZIEL
  {
    id: 'awareness-focus',
    title: 'Fokus',
    icon: '👁️',
    description:
      'Fokus ist das Ziel (target). Aufmerksamkeit lässt sich auf zwei ' +
      'Perspektiven richten – breit oder eng – und in drei Modi kanalisieren: ' +
      'Tracking, Flicking, Zooming. Alles darunter beschreibt, was dabei ' +
      'herauskommt.',
    rarity: 'epic',
    mastery: 0,
    state: 'active',
    position: {x: 0, y: 0},
    content: []
  },

  // PERSPEKTIVEN
  {
    id: 'awareness-broad',
    title: 'Broad Perspective',
    icon: '🔭',
    description:
      'Weite Aufmerksamkeit: den ganzen Raum im Blick behalten. Gut für ' +
      'Übersicht, mehrere Ziele und Bewegung. In FPS: Umgebung lesen, ' +
      'mehrere Gegner, Minimap.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: -360, y: 240},
    content: []
  },
  {
    id: 'awareness-narrow',
    title: 'Narrow Perspective',
    icon: '🔬',
    description:
      'Enge Aufmerksamkeit: ein Punkt, alles andere fällt weg. Gut für ' +
      'Präzision. In FPS: ein Ziel, ein Schuss, klare Linie.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 360, y: 240},
    content: []
  },

  // BROAD – MODI
  {
    id: 'awareness-broad-tracking',
    title: 'Tracking',
    icon: '🛰️',
    description:
      'Das Ziel dauerhaft im Visier halten. Target = Fokus: Die ' +
      'Aufmerksamkeit bleibt breit und folgt der Bewegung, ohne abzureißen.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -600, y: 480},
    content: []
  },
  {
    id: 'awareness-broad-flicking',
    title: 'Flicking',
    icon: '⚡',
    description:
      'Schnell auf ein neues Ziel springen. Target = Fokus: ein kurzer, ' +
      'entschiedener Wechsel – danach sofort wieder ruhig.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -360, y: 480},
    content: []
  },
  {
    id: 'awareness-broad-zooming',
    title: 'Zooming',
    icon: '🔍',
    description:
      'Den Ausschnitt verengen, ohne die Übersicht zu verlieren. ' +
      'Target = Fokus: aus dem weiten Blick wird ein Detail, der Rest ' +
      'bleibt als Rand bewusst.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -120, y: 480},
    content: []
  },

  // NARROW – MODI
  {
    id: 'awareness-narrow-tracking',
    title: 'Tracking',
    icon: '🛰️',
    description:
      'Das Ziel dauerhaft im Visier halten. Target = Fokus: hier eng – ' +
      'ein Ziel, eine Linie, kein Abschweifen.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 120, y: 480},
    content: []
  },
  {
    id: 'awareness-narrow-flicking',
    title: 'Flicking',
    icon: '⚡',
    description:
      'Schnell auf ein neues Ziel springen. Target = Fokus: hier eng – ' +
      'ein präziser Snap statt eines weiten Blicks.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 360, y: 480},
    content: []
  },
  {
    id: 'awareness-narrow-zooming',
    title: 'Zooming',
    icon: '🔍',
    description:
      'Ganz heranholen und den Rest ausblenden. Target = Fokus: maximale ' +
      'Nähe, dafür weniger Umgebung.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 600, y: 480},
    content: []
  },

  // ERGEBNIS DER KANALISIERUNG
  {
    id: 'awareness-confused',
    title: 'Verwirrt',
    icon: '🌀',
    description:
      'Ziel verloren, zu viele Reize, keine klare Richtung. Weder breit ' +
      'noch eng – die Aufmerksamkeit springt. Ein negatives Vorzeichen ' +
      'auf dem Kompass.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: -520, y: 720},
    content: []
  },
  {
    id: 'awareness-focused',
    title: 'Fokussiert',
    icon: '🎯',
    description:
      'Ziel erfasst: Die Kanalisierung trägt. Breit oder eng, aber klar ' +
      'gerichtet. Das positive Vorzeichen auf dem Kompass.',
    rarity: 'rare',
    mastery: 0,
    state: 'available',
    position: {x: 0, y: 720},
    content: []
  },
  {
    id: 'awareness-distracted',
    title: 'Abgelenkt',
    icon: '🦋',
    description:
      'Ziel verfehlt: Die Aufmerksamkeit hängt an etwas, das nicht das ' +
      'Ziel ist. Nicht orientierungslos, sondern falsch gerichtet.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 520, y: 720},
    content: []
  },

  // FOLGEZUSTÄNDE
  {
    id: 'awareness-stuck',
    title: 'Stuck',
    icon: '🪨',
    description:
      'Anforderung deutlich über dem Können: festgefahren, angespannt, ' +
      'kein Fortschritt. Der linke Rand neben Clutch.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: -640, y: 960},
    content: []
  },
  {
    id: 'awareness-clutch',
    title: 'Clutch',
    icon: '🔥',
    description:
      'Hoher Druck, hohe Anforderung, gerade noch machbar: angespannte ' +
      'Leistung auf Zeit. Zwischen Stuck und Flow.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: -320, y: 960},
    content: []
  },
  {
    id: 'awareness-flow',
    title: 'Flow',
    icon: '🌊',
    description:
      'Anforderung und Können im Gleichgewicht: mühelose Konzentration, ' +
      'die Zeit verschwindet. Die Mitte der fünf Zustände.',
    rarity: 'legendary',
    mastery: 0,
    state: 'locked',
    position: {x: 0, y: 960},
    content: []
  },
  {
    id: 'awareness-chill',
    title: 'Chill',
    icon: '🍃',
    description:
      'Wenig Anforderung, hohes Können: entspannt, aber unterfordert. ' +
      'Zwischen Flow und Bored.',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 320, y: 960},
    content: []
  },
  {
    id: 'awareness-bored',
    title: 'Bored',
    icon: '😴',
    description:
      'Wenig Anforderung, wenig Können: gelangweilt und antriebslos. ' +
      'Der rechte Rand neben Chill – das zweite negative Vorzeichen ' +
      'auf dem Kompass.',
    rarity: 'common',
    mastery: 0,
    state: 'locked',
    position: {x: 640, y: 960},
    content: []
  },

  // EINORDNUNG
  {
    id: 'awareness-compass',
    title: 'Kompass',
    icon: '🧭',
    description:
      'Fokussiertheit ist der Kompass, Verwirrtheit und Gelangweilt sind ' +
      'die Gegenstücke. Das heißt: an diesen zwei negativen und dem einen ' +
      'positiven Zustand kann man erkennen, wo man sich gerade befindet.',
    rarity: 'epic',
    mastery: 0,
    state: 'locked',
    position: {x: 0, y: 1200},
    content: []
  }
]

export const awarenessConnections = [
  // Ziel → Perspektiven
  {
    id: 'awareness-focus-broad',
    source: 'awareness-focus',
    target: 'awareness-broad',
    type: 'prerequisite'
  },
  {
    id: 'awareness-focus-narrow',
    source: 'awareness-focus',
    target: 'awareness-narrow',
    type: 'prerequisite'
  },

  // Perspektive → Modi
  {
    id: 'edge-broad-tracking',
    source: 'awareness-broad',
    target: 'awareness-broad-tracking',
    type: 'prerequisite'
  },
  {
    id: 'edge-broad-flicking',
    source: 'awareness-broad',
    target: 'awareness-broad-flicking',
    type: 'prerequisite'
  },
  {
    id: 'edge-broad-zooming',
    source: 'awareness-broad',
    target: 'awareness-broad-zooming',
    type: 'prerequisite'
  },
  {
    id: 'edge-narrow-tracking',
    source: 'awareness-narrow',
    target: 'awareness-narrow-tracking',
    type: 'prerequisite'
  },
  {
    id: 'edge-narrow-flicking',
    source: 'awareness-narrow',
    target: 'awareness-narrow-flicking',
    type: 'prerequisite'
  },
  {
    id: 'edge-narrow-zooming',
    source: 'awareness-narrow',
    target: 'awareness-narrow-zooming',
    type: 'prerequisite'
  },

  // Alle Modi zielen auf denselben Punkt: Fokus
  {
    id: 'awareness-broad-tracking-focused',
    source: 'awareness-broad-tracking',
    target: 'awareness-focused',
    type: 'possibility'
  },
  {
    id: 'awareness-broad-flicking-focused',
    source: 'awareness-broad-flicking',
    target: 'awareness-focused',
    type: 'possibility'
  },
  {
    id: 'awareness-broad-zooming-focused',
    source: 'awareness-broad-zooming',
    target: 'awareness-focused',
    type: 'possibility'
  },
  {
    id: 'awareness-narrow-tracking-focused',
    source: 'awareness-narrow-tracking',
    target: 'awareness-focused',
    type: 'possibility'
  },
  {
    id: 'awareness-narrow-flicking-focused',
    source: 'awareness-narrow-flicking',
    target: 'awareness-focused',
    type: 'possibility'
  },
  {
    id: 'awareness-narrow-zooming-focused',
    source: 'awareness-narrow-zooming',
    target: 'awareness-focused',
    type: 'possibility'
  },

  // Die drei Zustände als Alternative zueinander
  {
    id: 'awareness-confused-focused',
    source: 'awareness-confused',
    target: 'awareness-focused',
    type: 'related'
  },
  {
    id: 'awareness-focused-distracted',
    source: 'awareness-focused',
    target: 'awareness-distracted',
    type: 'related'
  },

  // Aus Fokussiert wird Flow; die fünf Zustände liegen nebeneinander
  {
    id: 'awareness-focused-flow',
    source: 'awareness-focused',
    target: 'awareness-flow',
    type: 'prerequisite'
  },
  {
    id: 'awareness-stuck-clutch',
    source: 'awareness-stuck',
    target: 'awareness-clutch',
    type: 'related'
  },
  {
    id: 'awareness-clutch-flow',
    source: 'awareness-clutch',
    target: 'awareness-flow',
    type: 'related'
  },
  {
    id: 'awareness-flow-chill',
    source: 'awareness-flow',
    target: 'awareness-chill',
    type: 'related'
  },
  {
    id: 'awareness-chill-bored',
    source: 'awareness-chill',
    target: 'awareness-bored',
    type: 'related'
  },

  // Kompass als Einordnung über den Zuständen
  {
    id: 'awareness-flow-compass',
    source: 'awareness-flow',
    target: 'awareness-compass',
    type: 'prerequisite'
  }
]
