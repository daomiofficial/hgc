import {MarkerType} from '@vue-flow/core'

export const worldPeaceNodes = [
  // START
  {
    id: 'start',
    type: 'worldPeace',
    position: {x: 99, y: 1040},
    data: {
      label: '🏴 Start',
      description:
        'Du hast dich entschieden, Teil der Gemeinschaft zu werden.\n' +
        'Eine Gemeinschaft von Menschen, die sich für Freiheit, Verantwortung und eine bessere Welt einsetzen.\n'
        + 'Willkommen, Kämpfer für die Freiheit!'
    },
    style: {width: '90px', height: '90px'}
  },

  // PHILOSOPHIE
  {
    id: 'philosophy',
    type: 'worldPeace',
    position: {x: 430, y: 1040},
    data: {
      label: '🧭 Philosophie',
      description:
        '“Philosophie ist die Basis für Aktivismus”\n\n'
      // 'Regel: “Philosophie ist die Basis für Aktivismus”\n' +
      // 'Formel: Philosophie → Aktivismus\n\n' +
      + 'Jeder Politiker und jede Partei - gar jeder Mensch und jede Gemeinschaft verfolgt:\n'
      + '>> Eine Philosophie\n\n'
      + 'Diese Erkenntnis lässt uns erkennen: Der Aktivismus liegt immer einer Philosophie zugrunde.\n\n'
      // + 'Diese Erkenntnis lässt uns erkennen: Der Aktivismus - (sowohl Klimakleber als auch Lobbyismus-Politiker, \n'
      // + 'stellschraubenverengende CEOs und Manager, als auch offenherzig empfangenden Hindu-Gurus) - liegt immer einer Philosophie zugrunde.\n\n'
      + 'Somit ist der wahre Schlüssel nicht der Mensch oder die Organisation - sondern das Gedankengut das sie antreibt.\n\n'
      // 'ANGST → Drang nach Sicherheit → Kapitalismus → Ungleichheit wird zum Vorteil → Ausbeutung wird zum "Besten Weg"\n\n' +
      + 'Erst Wem Sicherheit gewährt ist und der Frei von Angst ist → Der kann Veränderung zulassen.'
      //   Hinter jedem gesellschaftlichen Handeln stehen Überzeugungen darüber, wie die Welt ist und wie sie sein sollte.
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'research',
    type: 'worldPeace',
    position: {x: 630, y: 1240},
    data: {
      label: '🧭 Informiere dich!',
      description:
        'Sammle Wissen und Fähigkeiten an. Vergleiche Nachrichtenquellen und Vertraue deinem Gefühl.\n'
        + 'Bilde dir eine eigene Meinung, mit belegbaren Hintergründen.'
        // + 'Und merke dir: Man lernt nie aus!'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'organize',
    type: 'worldPeace',
    position: {x: 630, y: 1440},
    data: {
      label: '🧭 Organisiere dich!',
      description:
        'Organisiere dich mit Freunden & Familie.\n'
        + 'Gleiche deine Informationen und Werte mit Freunden ab.\n'
        + 'Lasse dich nicht sofort umstimmen, aber habe auch ein offenes Ohr.\n'
        + 'Sei Kritikfähig und bemühe dich, Meinungsgleichheit herzustellen.\n'
        + 'Wenn du dir unsicher bist - Schlaf 1-2 Nächte drüber und reflektiere.'
    },
    style: {width: '120px', height: '120px'}
  },

  // AKTIVISMUS
  {
    id: 'activism',
    type: 'worldPeace',
    position: {x: 830, y: 1040},
    data: {
      label: 'Aktivismus',
      description:
        'Aktivismus bedeutet: Du weist nun genug + hast ein Lebensfundament aufgebaut.\n'
        + 'Nun bist du bereit, Teil des globalen Handelns zu werden!\n'
        // ins Handeln zu kommen
        + 'Die Grundfrage ist ganz einfach: In welcher Form, kannst du dazu beitragen, das die Welt ein besserer Ort wird?\n\n'
        + 'Nachfolgend bieten wir eine Roadmap an, konkrete Handlungswege zum Frieden der Welt! (Kein Scheiß!)\n'
        + 'Logischerweise, erkenne, das wir alles was nun folgt, nicht allein tun können,\n'
        + 'deshalb Sorge dich auch nicht: Die folgende Roadmap ist für die GESAMTE MENSCHHEIT.'
    },
    style: {width: '140px', height: '140px'}
  },
  {
    id: 'community',
    type: 'worldPeace',
    position: {x: 1030, y: 1240},
    data: {
      label: 'Gemein-schafts-bildung',
      description:
        'Der wichtigste Schritt zu erfolgreichem Aktivismus ist: Sich Zusammen Schließen!\n'
        + 'Sprichwort: “Bildet Banden!” - Das bedeutet so viel wir: Alleine sind wir schwach, doch gemeinsam sind wir stark!\n'
        + 'Spirituell betrachtet würde man sagen: Energie sammeln und verdichten -> Durchschlagskraft herstellen\n\n'
        + 'Auch wenn du riesigen Systemen gegenüberstehst, haben wir schon bewiesen, das Gemeinschaften funktionieren:\n'
        + '- Gewerkschaften & Betriebsräte\n'
        + '- Bürgerinitiativen & Vereine\n'
        + '- Parteien & Stiftungen\n'
        + '- Kommunen & Glaubensgemeinschaften\n'
        + '- usw.\n'
        + 'Deshalb, GIB NICHT AUF!\n\n'
        + 'FINDE DEINE EIGENE PIRATENCREW!'
    },
    style: {width: '120px', height: '120px'}
  },

  // GLOBALE ZIELE
  {
    id: 'resource-harmony',
    type: 'worldPeace',
    position: {x: 2530, y: 1240},
    data: {
      label: '1:1 Ressourcen-Ausgleich',
      description:
        'Die Menschheit wird erst dem Klimawandel, den Dürren, der Inflation, den steigenden Preisen,\n'
        + 'dem schwinden der Natur, der steigenden Lebensgefahr, der Ressourcen- und Lebensmittelknappheit gerecht, wenn sie:\n\n'
        + 'Ressourcenausgleich hergestellt hat!\n'
        + 'Ab einem Netto 1:1 - Verbrauch:Wiederherstellung - kann es, rein theoretisch, aber hoffentlich auch praktisch: BERGAUF GEHEN!\n\n'
        + 'Aber ein Hinweis darf nicht aus bleiben: 1:1 Ausgleich bedeutet nur Netto Schaden:Schadensausgleich - Alles was schon zerstört wurde\n'
        + 'kann erst wiederhergestellt werden, wenn wir Netto MEHR wiederherstellen, als wir verbrauchen!\n'
        + 'Außerdem sollte man hier mit einer großen Dunkelziffer rechnen (50%?), insofern nicht alle Länder vollkommen transparent sind!'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'resource-ecstasy',
    type: 'worldPeace',
    position: {x: 3030, y: 1240},
    data: {
      label: '1:2 Ressourcen-Mehrheit',
      description:
        'Ab einem Netto 1:2 - Verbrauch:Wiederherstellung - haben wir es geschafft! Die Menschen haben mehr als sie verbrauchen!\n'
        + 'Und die Geschwindigkeit wächst stetig! Um genau zu sein jedes Jahr um: 100%!\n\n'
        + 'Erst hier wird die Menschheit in der Lage sein: Die Natur wiederaufzubauen, die Städte zu verschönern,\n'
        + 'das Leben der Menschen zu vereinfachen usw.'
    },
    style: {width: '120px', height: '120px'}
  },

  // NEUE WELTORDNUNG
  {
    id: 'people-voting',
    type: 'worldPeace',
    position: {x: 1430, y: 840},
    data: {
      label: 'Volks-entscheide',
      description:
        'Innerhalb von politischen und lokalen Entscheidungen.\n'
        + 'Volk > Machthaber'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'anti-lobby',
    type: 'worldPeace',
    position: {x: 1630, y: 640},
    data: {
      label: 'Anti-Lobbyismus Gesetz',
      description:
        'Inkl. Spenden-Prüfung & vollkommener politischer Transparenz'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'capitalism-cap',
    type: 'worldPeace',
    position: {x: 1830, y: 840},
    data: {
      label: 'Vermögensdeckel',
      description:
        'z.B.: Max. 500 Mil. pro Person, inkl. Immobilien usw.'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'reintegration',
    type: 'worldPeace',
    position: {x: 3330, y: 1440},
    data: {
      label: 'Reintegration',
      description:
        'Letztendlich wird es dazu kommen - Um den Drill, den Druck auf die Bürger zu schlichten braucht es:\n'
        + 'Ein kompromissloses Reintegrations-System für die Reichen und Mächtigen in die globale Gemeinschaft.\n'
        + 'Wir müssen: Die Schere wieder schließen & die menschliche Verbindung wiederherstellen.\n'
        + 'Leitsatz: Wer viel Macht hat, hat viel Verantwortung zu tragen.\n'
        + 'Wir möchten die Reichen und Mächtigen zu mehr Verantwortung "drücken".\n'
        + 'Und letztendlich: Keinem mehr SO VIEL MACHT gewähren.\n'
        + 'Eine Oberlimit für Besitz und Kapital definieren und die Hierarchie der Welt flach gestalten.\n'
        + 'Sowie eine angenehme Existenzberechtigung (Grundeinkommen, Grundsicherheit) für alle Menschen schaffen.\n'
    },
    style: {width: '120px', height: '120px'}
  },

  // ZIEL
  {
    id: 'world-peace',
    type: 'worldPeace',
    position: {x: 3977, y: 1029},
    data: {
      label: '☮️ Weltfrieden',
      description:
        'Eine Welt, in der niemand mehr auf Kosten eines anderen leben muss.\n'
        +
        'Eine Welt voller Fülle, Gemeinschaft und Harmonie.\n' +
        'Wir haben mehr, als wir brauchen, und brauchen weniger, als wir haben.\n'
        +
        'Freiheit, ohne Ausbeutung. Wohlstand, ohne Mangel. Gemeinschaft, ohne Zwang.'
    },
    style: {width: '160px', height: '160px'}
  }
]

const edgeStyle = {
  stroke: '#76552d',
  strokeWidth: 3,
  strokeDasharray: '8 6',
  strokeLinecap: 'round'
}

const makeEdge = (source, target) => ({
  id: `${source}-to-${target}`,
  source,
  target,
  type: 'smoothstep',
  style: {...edgeStyle},
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 18,
    height: 18,
    color: '#76552d'
  },
  zIndex: 10
})

export const worldPeaceEdges = [
  makeEdge('start', 'philosophy'),

  makeEdge('philosophy', 'research'),
  makeEdge('philosophy', 'organize'),

  makeEdge('philosophy', 'activism'),
  makeEdge('activism', 'community'),

  makeEdge('activism', 'world-peace'),
]
