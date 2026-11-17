// region EXAMPLE SKILLS
//
// Onboarding-Tree: zeigt die wichtigsten Funktionen des Skilltrees
// (Zustände, Rarity, Mastery, Verbindungstypen, Einklappen) mit
// Beispielinhalten. Die IDs sind bewusst mit `example-` geprefixt,
// damit sie mit keinem anderen Seed kollidieren.
//
// Inhalte/Positionen entsprechen dem vom Nutzer angepassten Export
// (Stand 09.11.2026). Beschreibungen enthalten bewusst HTML –
// RichTextView rendert sie im Detail-Panel.

export const exampleSkills = [
  {
    id: 'example-welcome',
    title: 'Willkommen',
    icon: '👋',
    description:
      'Das ist ein Beispiel-<b>Skilltree</b>.<div><br></div>'
      + '<div>Die Idee ist: <b>Fähigkeiten </b>in Verbindung darzustellen und mit <i>Informationen</i>, <i>Tutorials </i>und <i>Quellen </i>zu bestücken.</div><div><br></div>'
      + '<div>Ein Skill besteht aus einer&nbsp;<b>Skill-Box</b>&nbsp;(fachlich: Skill-Node) mit einem <b>Edelstein</b>&nbsp;(fachlich: Skill-Orb) unten in der Mitte, den man <u>anklicken kann</u> um den Skill zu aktivieren/deaktivieren.</div>'
      + '<div>("Willkommen" kann man aktuell nicht deaktivieren, weil "Verbindung" aktiviert ist = Abhängigkeit)<br><div><span><br></span></div><div><span>Klicke einen Skill an, um seine Details zu öffnen.</span></div></div>',
    rarity: 'rare',
    mastery: 3500,
    state: 'active',
    position: {x: 520, y: 74},
    content: []
  },
  {
    id: 'example-skills',
    title: 'Skills aktivieren',
    icon: '⚡',
    description:
      '<div>Skills lassen sich über 2 Wege aktivieren:</div><div><br></div>'
      + '<div>- Klicke den <i>Edelstein</i> (Mastery-Orb)&nbsp;am unteren Ende der Skill-Box (Skill-Node) (aktivieren/deaktivieren)<br>- Klicke im Detailfenster eines Skills den Status-Chip wo z.B.: "Aktiv" oder "Verfügbar" steht.</div><div><br></div>'
      + '<div>Ist der Skill <i>gesperrt</i>, kann man ihn noch nicht aktivieren, da ein anderer Skill vorher geskillt werden muss. (Verbindungstyp: <i>Vorraussetzung</i>)</div>',
    rarity: 'common',
    mastery: 0,
    state: 'active',
    position: {x: 960, y: 322},
    content: []
  },
  {
    id: 'example-mastery',
    title: 'Mastery & Tracking',
    icon: '📈',
    description:
      'Mastery (Progress-Bar) steigt über die Buttons im Detail-Panel (Aktuell Selbsteinschätzung).'
      + '<div><br></div><div>Ist ein aktiver Skill vollständig gemeistert, bekommt er einen goldenen Rahmen.</div>'
      + '<div>Sinkt die Mastery wieder, kriegt er wieder das normale Seltenheits-Design.</div>',
    rarity: 'uncommon',
    mastery: 0,
    state: 'available',
    position: {x: 740, y: 322},
    content: []
  },
  {
    id: 'example-image-cover',
    title: 'Bild-Cover',
    icon: '🖼️',
    description:
      'Mit „Bild-Cover“ in den Einstellungen wird das Bild eines Nodes als Hintergrund angezeigt. '
      + 'Dieser Node ist gesperrt, weil seine Voraussetzung noch nicht aktiv ist – aktiviere zuerst „Mastery & Tracking“.',
    rarity: 'rare',
    mastery: 0,
    state: 'locked',
    position: {x: 740, y: 570},
    content: []
  },
  {
    id: 'example-designs',
    title: 'Designs',
    icon: '🎨',
    description:
      'Unter dem Zahnrad → Design, kannst du zwischen verschiedenen Anzeigeoptionen wechseln.<div><br></div>'
      + '<div>Dort kann man z.B. einstellen:<br>- Skill-Node, Orb &amp; Progress-Bar Design</div><div>- Verbindungsdesign</div><div>- Bild-Cover Design</div><div>usw.<br><div><br></div></div>'
      + '<div>ohne die Daten anzufassen.</div><div>(Reine Geschmackssache.)</div>',
    rarity: 'epic',
    mastery: 0,
    state: 'available',
    position: {x: 520, y: 322},
    content: []
  },
  {
    id: 'example-connections',
    title: 'Verbindungen',
    icon: '🔗',
    description:
      'Verbindungen zwischen Skills gibt es in 4 Typen:<div><br><div>Prio 1: <b>Vorraussetzung </b>(Skill "B" kann nur aktiviert werden, wenn Skill "A" aktiviert ist (Fester Lernweg))</div>'
      + '<div>Prio 2: Empfohlen</div><div>Prio 3: Möglichkeit</div><div>Prio 4: Verwandt</div>'
      + '<div>Die Priorität ist wichtig für das automatische sortieren, falls das genutzt wird.</div>'
      + '<div>Nur "Vorraussetzung" blockiert fortlaufende Skills, die anderen 3 Verbindungstypen sind reine Darstellung.</div><div><br></div>'
      + '<div>Die Verbindungen stellen primär "Beziehungen" zwischen Informationen und Skills dar.</div></div>',
    rarity: 'uncommon',
    mastery: 2500,
    state: 'active',
    position: {x: 300, y: 322},
    content: []
  },
  {
    id: 'example-own-tree',
    title: 'Skilltree-Bibliothek → Dein eigener Tree',
    icon: '✨',
    description:
      'Über das Archiv-Symbol ganz links in der Toolbar, kannst du die Skilltree-Bibliothek ansehen. '
      + 'Wenn du dort etwas runterscrollst kannst du über den Namen und den + Button einen eigenen Skilltree anlegen.'
      + '<div><br></div><div>Die Beispiel-Trees kannst du dort auch ausblenden oder löschen.</div>',
    rarity: 'legendary',
    mastery: 0,
    state: 'available',
    position: {x: 80, y: 322},
    content: []
  },
  {
    id: 'example-collapse',
    title: 'Zweige einklappen',
    icon: '🗂️',
    description:
      'Nodes mit Nachfahren kann man an der Skill-Box unten rechts einklappen. '
      + 'Die Zahl zeigt, wie viele Nodes darunter verborgen sind.',
    rarity: 'epic',
    mastery: 0,
    state: 'available',
    position: {x: 960, y: 570},
    content: []
  },
  {
    id: 'example-basics',
    title: 'Grundlagen',
    icon: '📘',
    description:
      'Dieser Skill ist <b>verfügbar </b>(wegen dem darüberliegenden Verbindungstyp: <i>Empfohlen </i>(Keine Vorraussetzung)',
    rarity: 'common',
    mastery: 0,
    state: 'available',
    position: {x: 960, y: 818},
    content: []
  },
  {
    id: 'example-advanced',
    title: 'Fortgeschritten',
    icon: '🚀',
    description:
      '<div>Dieser Skill ist <b><span>gesperrt</span>&nbsp;</b>(wegen dem darüberliegenden Verbindungstyp: <i>Voraussetzung&nbsp;</i>(Feste Reihenfolge)</div><div><br></div>'
      + '<div>Aktiviere zuerst den Skill "Grundlagen", dann kannst du danach diesen hier aktivieren.<br><br>'
      + 'Nun weist du wie "Feste Skilltree-Reihenfolgen" funktionieren :)!<br><br>Viel Spaß!</div>',
    rarity: 'uncommon',
    mastery: 0,
    state: 'locked',
    position: {x: 960, y: 1066},
    content: []
  },
  {
    id: 'example-milestone',
    title: 'Meilenstein',
    icon: '🏆',
    description:
      'Ein <b>gemeisterter </b>Skill mit <i>100 % Mastery.</i>'
      + '<div>Design: Goldener Rahmen und Emblem.</div><div>Er zeigt, wie ein abgeschlossener Knoten aussieht.</div><div><br></div>'
      + '<div>Dies kann z.B. für "gemeistertes Wissen", "Meilensteine" oder "Achievements" verwendet werden.</div>',
    rarity: 'legendary',
    mastery: 10000,
    state: 'mastered',
    position: {x: 520, y: 570},
    content: []
  }
]

// region EXAMPLE CONNECTIONS

export const exampleConnections = [
  {
    id: 'example-welcome-skills',
    source: 'example-welcome',
    target: 'example-skills',
    type: 'prerequisite'
  },
  {
    id: 'example-welcome-mastery',
    source: 'example-welcome',
    target: 'example-mastery',
    type: 'prerequisite'
  },
  {
    id: 'example-mastery-image-cover',
    source: 'example-mastery',
    target: 'example-image-cover',
    type: 'prerequisite'
  },
  {
    id: 'example-welcome-designs',
    source: 'example-welcome',
    target: 'example-designs',
    type: 'recommended'
  },
  {
    id: 'example-welcome-connections',
    source: 'example-welcome',
    target: 'example-connections',
    type: 'prerequisite'
  },
  {
    id: 'example-welcome-own-tree',
    source: 'example-welcome',
    target: 'example-own-tree',
    type: 'possibility'
  },
  {
    id: 'example-skills-collapse',
    source: 'example-skills',
    target: 'example-collapse',
    type: 'recommended'
  },
  {
    id: 'example-collapse-basics',
    source: 'example-collapse',
    target: 'example-basics',
    type: 'recommended'
  },
  {
    id: 'example-basics-advanced',
    source: 'example-basics',
    target: 'example-advanced',
    type: 'prerequisite'
  },
  {
    id: 'example-designs-milestone',
    source: 'example-designs',
    target: 'example-milestone',
    type: 'recommended'
  },
  {
    id: 'example-mastery-connections',
    source: 'example-mastery',
    target: 'example-connections',
    type: 'related'
  }
]
