// Kapitel der Weltfriedens-Roadmap.
//
// Ein Kapitel ist eine Abschnittsmarkierung auf der Route — keine Zuordnung
// von Nodes und keine Themenkategorie. Stationen werden weiterhin allein nach
// ihrer Zeitposition (x) platziert und gehören keinem Kapitel.
//
// Die Namen folgen der erzählten Reihenfolge: von "heute für jede Person
// erreichbar" bis zum normativen Ziel.
//
// Die Reihenfolge dieser Liste ist die Reihenfolge auf der Route: Index 0
// liegt am Anfang (bei 270° unten), der letzte Eintrag am Ziel (oben).
//
// Die Bänder sind für den Moment alle gleich groß — die Route wird in der
// Page gleichmäßig auf die Kapitel verteilt. Die Kapitel tragen hier also
// keine eigenen Koordinaten; eine Grenze verschiebt sich nur dadurch, dass
// ein Kapitel dazukommt oder wegfällt.
//
// Frühere, aus dem Demo-Layout abgeleitete Grenzen (nur zur Erinnerung, falls
// die Bänder später wieder an Inhalten ausgerichtet werden sollen):
//   I  0 – 770 · II 770 – 1290 · III 1290 – 2180
//   IV 2180 – 3650 · V 3650 – 4096
//
// `accent` färbt nur den schmalen Streifen am Reiter und den aktiven Zustand.
// Die Leiste selbst bleibt Pergament/Beige, damit sie nicht lauter wird als
// die Karte.
//
// `shortLabel` wird für die hochkanten Reiter verwendet — dort ist wenig
// Platz, der volle Name steht im Panel.

export const worldPeacePhases = [
  {
    id: 'awareness',
    number: 'I',
    label: 'Bewusstsein & Basis',
    shortLabel: 'Bewusstsein',
    accent: '#b8862f',
    description:
      'Bevor Veränderung nach außen wirkt, braucht sie ein Fundament nach innen. '
      + 'Du erkennst, dass jedem politischen und gesellschaftlichen Handeln eine Philosophie '
      + 'zugrunde liegt, informierst dich aus mehreren Quellen und bildest dir eine eigene, '
      + 'belegbare Meinung. Du ordnest deine Werte, sprichst mit Freunden und Familie und '
      + 'schließt dich mit Menschen zusammen, die dieselben Fragen umtreiben.\n\n'
      + 'Diese Phase ist heute für jede Person erreichbar: Sie braucht keine Mehrheit, kein '
      + 'Gesetz und kein Kapital, sondern Zeit und Ehrlichkeit. Sie ist die einzige Phase, '
      + 'die du allein beginnen kannst.'
  },
  {
    id: 'resistance',
    number: 'II',
    label: 'Handeln & Widerstand',
    shortLabel: 'Handeln',
    accent: '#b5552f',
    description:
      'Hier wird aus Erkenntnis kollektive Praxis. Du findest deine Crew, formulierst Projekte, '
      + 'sammelst Unterschriften — und triffst zum ersten Mal auf die Blockaden der Gegenwart. '
      + 'Lobbyismus, Maximierungswirtschaft, Konservatismus und Plattformmacht sind keine '
      + 'Betriebsunfälle des Systems, sondern seine Funktionsweise.\n\n'
      + 'Diese Phase lässt sich heute beginnen, aber nicht heute abschließen: Sie entscheidet '
      + 'sich über Ausdauer und klare Kommunikation, nicht über Geschwindigkeit.'
  },
  {
    id: 'reforms',
    number: 'III',
    label: 'Reformen',
    shortLabel: 'Reformen',
    accent: '#7d7a33',
    description:
      'Veränderung wird institutionell. Volksentscheide, ein Anti-Lobby-Gesetz, ein '
      + 'Vermögensdeckel, eine reformierte Erbschaftssteuer und ein existenzsichernder '
      + 'Mindestlohn sind keine Utopie, sondern mehrheitsfähige Gesetze.\n\n'
      + 'Der Maßstab dieser Phase ist nicht die gute Absicht, sondern die Zahl der Stimmen '
      + 'und die Texttreue des Gesetzes. Sie ist die erste Phase, in der sich Machtverhältnisse '
      + 'messbar verschieben.'
  },
  {
    id: 'structure',
    number: 'IV',
    label: 'Globale Struktur',
    shortLabel: 'Struktur',
    accent: '#3f7a72',
    description:
      'Die Ressourcen- und Machtfrage wird weltweit geregelt. Verbrauch und Wiederherstellung '
      + 'nähern sich an, Reichtum und Einfluss werden nach oben begrenzt, und Verantwortung '
      + 'wird für jene verbindlich, die sie bisher abwälzen konnten.\n\n'
      + 'Das braucht Jahrzehnte und funktioniert nur, wenn die vorherigen Phasen nicht '
      + 'übersprungen wurden: Eine globale Regel ohne lokale Mehrheiten bleibt Papier.'
  },
  {
    id: 'goal',
    number: 'V',
    label: 'Ziel: Weltfrieden',
    shortLabel: 'Ziel',
    accent: '#6a5470',
    description:
      'Eine Welt, in der niemand mehr auf Kosten eines anderen leben muss. Dieses Kapitel hat '
      + 'kein Zeitfenster und keine Forderung — es ist der Maßstab, an dem alle vorherigen '
      + 'Phasen gemessen werden.\n\n'
      + 'Es sagt nicht, welcher Schritt als nächstes kommt, sondern woran wir erkennen, ob ein '
      + 'Reformvorschlag wirklich dem Frieden dient oder nur den nächsten Kompromiss verwaltet.'
  }
]
