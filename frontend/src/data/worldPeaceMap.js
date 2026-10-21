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
  {
    id: 'stay-together',
    type: 'worldPeace',
    position: {x: 730, y: 1640},
    data: {
      label: 'Leitbild: Zusammen-halt',
      description:
        'Eine wichtige Philosophie, die ich bisher erkennen durfte ist: Zusammenhalt.\n'
        + 'Realisiere das, wenn wir nicht zusammenhalten als Menschheit, wird der Krieg untereinander niemals enden!\n\n'
        + 'Diskriminierung und Faschismus haben in einer freien Welt nichts verloren!\n'
        + 'Genau so wenig halte ich etwas davon Männer, Frauen, Queers oder Kinder über die anderen zu stellen, wie eine Hautfarbe, Herkunft oder Religion übereinander zu stellen!\n\n'
        + 'REGEL: Erst wenn wir eine Lösung finden, für ALLE, sind wir wirklich vereint - und somit frei von Kriegen!\n'
        + '(ALLE = Die Armen und ja, auch die Reichen, die Frauen, Männer und Diversen, Tiere und Pflanzen, sowie alle Religionen, auch der Islam und Ethnizitäten.)\n'
        + 'Jeder Mensch wächst mit seinem Umfeld auf. Manche werden deshalb böse. Betrachte böse Menschen nicht als Feinde, sondern als Heilungsbedürftige, traumatisierte Menschen.\n'
        + 'So ist auch ein Trump, ein Merz, ein Elon Musk, ein Putin - ein König oder ein Tyrann - von seinem Umfeld geprägt und dadurch Indoktriniert nach dieser Vorstellung zu handeln.\n'
        + 'Bekämpfe nicht deinen Gegner, sondern seine Philosophie. Kämpfe mit Mitgefühl, denn als bewusster Mensch musst du stärker sein als sie. Und rechne mit den kindlichen Kriegen, die solche Menschen verursachen.\n'
        + 'Sei nicht Teil der Zerstörung oder Ausbeutung. Sei Teil der Heilung. Und gehe mit Uns Arm in Arm vorwärts. Zum Licht.\n'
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
  {
    id: 'projects',
    type: 'worldPeace',
    position: {x: 1030, y: 840},
    data: {
      label: 'Projekte',
      description:
        'Hast du eine Piratencrew gefunden. Dann sind der wichtigste Schlüssel zur Freiheit: Projekte.\n\n'
        + 'Es heißt: "Wenn sich das Leben sinnlos anfühlt, gib deinem Leben einen Sinn!"\n'
        + '(und das kann nur etwas sein, wovon du überzeugt bist)'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'anti-projects',
    type: 'worldPeace',
    position: {x: 1030, y: 440},
    data: {
      label: 'Illusion: Gegen-aktivismus',
      description:
        'Auf dem Weg, die Welt von der Ungleichheit zu befreien, werden mächtige Akteure euch den Weg versperren. Gar euch bekämpfen.\n\n'
        + 'Ich weise noch einmal darauf hin: Auch wenn dein Feind mordet - überlege dir sehr gut, ob du Feuer mit Feuer bekämpfen möchtest. Oder nicht doch lieber mit Wasser.\n'
        + 'Greife hart durch, aber sein kein Tyrann wie sie. Sonst landen wir am selben Punkt, nur mit anderen Akteuren.\n\n'
        + 'Im folgenden betrachten wir ein paar Beispiele...'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'anti-projects-maximizing',
    type: 'worldPeace',
    position: {x: 1150, y: 340},
    data: {
      label: 'Illusion: Maximierungs-wirtschaft',
      description:
        'Es ist ein Irrglaube, das Maximierungswirtschaft zu Wohlstand führt. Es ist lediglich ein Weg die maximale Effizienz im monetären System anzutreiben.\n'
        + 'Ich vertraue den Menschen, das sie mit nötiger Aufklärung und dem Herzen am richtigen Fleck, das Land zum Wohlstand führen werden, egal wie viel Geld sie einnehmen oder nicht.\n'
        + 'Ich glaube weiter, das Menschen sich in einer Illusion verfangen zu glauben, Geld würde zu Freude führen, es ist lediglich ein Mittel zum Zweck und kann durchaus glücklich machen, '
        + 'doch es stellt sich die Frage, ob es nicht wesentlich effizientere Wege zu Freude und Liebe gibt? Und noch mehr stellt sich die Frage ob dieses monetäre Mittel zum Glück nicht einen viel größeren Schaden anrichtet,'
        + 'als es Lösungen erbringt. Ich möchte nicht sagen, das der Sozialismus die Endlösung ist. Aber ich kritisiere den Kapitalismus in der Hinsicht, das er eben auch nicht die Endlösung für Glück sein wird.\n'
        + 'Ja ich glaube umso mehr ist es: Zusammenhalt, Nächstenliebe, Essen und Trinken mit anderen zu teilen und sich gegenseitig, vor allem in Not, zu helfen. Und darauf ein Bewusstseinsfundament für das persönliche Leben und Umfeld zu schaffen,'
        + 'wovon alle um ein mehrfaches stärker profitieren, als wenn sich Arm und Reich kollektiv weiterhin den Arsch bis zur Überflutung aufreißt um sein Kapital und seine Kontrolle über sein Umfeld zu schützen.\n'
        + 'Wenn du Mittel zur Verfügung hast möchte ich dich dazu anregen zu schauen, wie du sie für das Glück der Welt einsetzen kannst - Nicht um es ewig zu behalten, sondern um etwas positives zu bewirken.\n\n'
        + 'In der Baghavad Gita heißt es: Du hast nur ein Anrecht auf dein Handeln - Nicht aber auf die Früchte deines handelns.\n'
        + 'Die soll uns zu verstehen geben, das es wichtiger ist, das richtige zu tun, als den Komfort des Sieges auszukosten - denn sieh hin, wer außer dir leiden muss.'
    },
    style: {width: '130px', height: '130px'}
  },
  {
    id: 'anti-projects-lobbyism',
    type: 'worldPeace',
    position: {x: 1028, y: 320},
    data: {
      label: 'Illusion: Lobbyismus',
      description:
        'Wie auch das bestreben nach maximalem Besitz, Kontrolle und Zugang zu weltlichen Begierden - ist Lobbyismus eine ähnliche Form der "Kontrollsuche" in der Unsicherheit dieser monetären Welt.\n\n'
        + 'Lobbyismus betreiben Menschen, die sich selbst und ihre Familie als wichtiger ansehen, als andere. Doch sehe, das wenn du nur dich versorgst, aber nicht deine Bauern, wirst du letztendlich trotzdem nichts zu Essen haben.\n'
        + 'Geld, Immobilien, Besitz, das sind Mittel zur Absicherung. Und so treiben auch Politiker und reiche Wirtschaftsmogule unserer Gesellschaft, obwohl sie sooooooooo viel haben, trotzdem aus Angst ein Spiel gegen die Menschheit.\n'
        + 'Somit gilt es wieder mal: Bekämpfe nicht den Feind, bekämpfe das unhaltbare System.'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'anti-projects-conservatism',
    type: 'worldPeace',
    position: {x: 910, y: 350},
    data: {
      label: 'Illusion: Konservat-ismus',
      description:
        'Konservierung dessen was gut ist, ist eine gute Strategie den Wohlstand eines Volkes zu wahren.\n'
        + 'Doch wenn die Konservierung zur Hauptstrategie wird, dann folgt daraus: Stagnation und letztendlich: Inflation\n\n'
        + 'Es ist wichtig in die Zukunft voranzuschreiten, es ist wichtig Veränderungen voranzutreiben und zuzulassen. Und es ist wichtig Inklusiv zu sein, gegenüber allen, die auf dieser Welt leben. Vor allem gegenüber jeden die Leiden.\n'
        + 'Oft wir Patriotismus, bis zum Nationalsozialismus; Nichtstun, gegenüber der Aussicht einer harten Veränderung; Und der Erhalt von bestehender Wirtschaft, gegenüber neuer Richtungen - bevorzugt.\n'
        + 'Man sieht es aber in unserer aktuellen Welt: Halten wir fest an Kohle, Gas und Öl, wird uns die Welt irgendwann einholen. Es ist gut mit der Technologie zu gehen, vor allem dann, wenn man sie wohl nutzt.\n'
        + 'Erhalte was gut ist und lass gehen was zerstört um den Weg zu ebnen für etwas Neues, was Glück bescheren mag und lasse dich nicht von der Versuchung verleiten, du müsstest die Kontrolle behalten. Denn hier beginnt wieder die Illusion. Dein Glück, durch Krieg gewonnen, wir nicht das Glück der Menschheit sein.\n\n'
        + 'In diesem Kontext siehe:\n'
        + 'CDU - Katharina Reiche - Gaslobby / Anti-Umwelt Aktivismus - getrieben von Gier\n'
        + 'CDU - Jens Spahn - Mehrfache Zuwiderhandlung gegenüber der eigenen Verantwortungen als Vertreter des Volkes (Maskendeals, Kind aus dem Ausland) - getrieben von Gier und Idiotie\n'
        + 'Wirtschaftskriege - Trump und vergangene Machthaber der USA, Putin, China - Kriege führen um die Wirtschaft anzukurbeln, weltliche Ressourcen für sich selbst zu reservieren und einzunehmen, statt global gemeinschaftlich zu handeln - Das ist der Grund für die meisten Kriege\n'
        + 'Glaubenskriege - Die ganzen Terrororganisationen, der Krieg zwischen Israel und den Palestinensern, (siehe auch: Weltmächte als treibende Kräfte für die Kriege in entfernten Ländern) - Auch wegen Glauben (basically Meinungsverschiedenheiten) werden Kriege geführt. Unglaublich oder? (ich hab nicht das gefühl hier was erklären zu müssen.)\n'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'meta',
    type: 'worldPeace',
    position: {x: 810, y: 350},
    data: {
      label: 'Bias Actor: Meta, Facebook, WhatsApp, Instagram',
      description:
        'Die Firma "Meta" unter Mark Zuckerberg besitzt u.a. Facebook, WhatsApp und Instagram'
        + 'Wie Meta die Politik beeinflusst:'
        + '- 2026-10 // Meta sperrt Instagram Account der "No Kings" Proteste in der USA welche sich gegen Trumps Politik aussprechen'
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'petitions',
    type: 'worldPeace',
    position: {x: 1130, y: 640},
    data: {
      label: 'Petitionen',
      description:
        'Petitionen sind ein Weg, deine politischen und rechtlichen Überzeugungen und Forderungen in Angriff zu nehmen.\n\n'
        + 'Petitionen haben folgendes Ziel:\n'
        + '- Schritt 1: Definiere deine Überzeugungen und Forderungen gründlich aus. Prüfe ob deine Überzeugung gegenüber anderer Meinungen Kraft behält. Prüfe ob deine Forderungen realistisch und umsetzbar sind. (Dabei können dir auch andere Menschen helfen)\n'
        + '- Schritt 2: Sammle Unterschriften - Mache sichtbar wie viele Menschen hinter deiner Überzeugung und Forderung stehen.\n'
        + '- Schritt 3: (Empfohlen) Erstelle eine(n) sozialen Kanal/Platform für Menschen, sich über die Petition zusammenzuschließen, zu kommunizieren und sich zu organisieren. Das ist viel Nachhaltiger als eine Unterschriftenplatform allein.\n'
        + '- Schritt 4: Dranbleiben und geduldig sein. Aktivismus ist ein Kampf der Ausdauer und der klaren Kommunikation. Logik wird immer die Illusion der Blockierer schlagen, auch wenn es lange dauert. Mit eurem Lärm gegen ihren Lärm. Denn wer leise brüllt, wird übertönt werden.\n'
        + '- Glück oder Scheitern - Sollte die Petition nicht den gewünschten Effekt erzielen gilt es: Sammelt euch, organisiert euch und reevaluiert euren Aktivismus. Erstellt ein neues Konzept und startet erneut. Gebt nicht auf! Viele Veränderungen enstehen erst, mit mehrfachen Nachdruck.\n'
    },
    style: {width: '120px', height: '120px'}
  },

  // AKTUELLS RECHT -> POTENZIELLES RECHT
  {
    id: 'inheritance-tax',
    type: 'worldPeace',
    position: {x: 1730, y: 1640},
    data: {
      label: 'Erbschaftssteuer 🔄',
      description: ''
    },
    style: {width: '120px', height: '120px'}
  },
  {
    id: 'minimum-wage',
    type: 'worldPeace',
    position: {x: 1830, y: 1640},
    data: {
      label: 'Mindestlohn 💰💩',
      description: '*studie einfügen: höherer mindestlohn führt nicht zu gleichmäßig höheren preisen*'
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
      label: 'Vermögens-deckel',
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
