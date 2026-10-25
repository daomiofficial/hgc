/**
 * -------------------------------------------------------------------------
 * Nutrition Synonyms
 *
 * Beschreibung:
 * Begriff → Begriff-Synonyme für die Lebensmittelsuche. Bewusst eine
 * EIGENE Datei, getrennt von den BLS-Katalogdaten: Wenn eine neue
 * BLS-Tabelle importiert wird, bleibt diese Liste gültig. Hier stehen
 * deshalb KEINE BLS-IDs und keine Nährwerte – nur Sprache.
 *
 * Normalisierung:
 * Schlüssel und Werte sind bereits so geschrieben, wie die Suche sie
 * erwartet: klein, Umlaute aufgelöst (ä→ae, ö→oe, ü→ue, ß→ss).
 * Die Suche normalisiert die Nutzereingabe, bevor sie hier nachschlägt.
 *
 * Mehrere Wörter:
 * Ein Wert darf Leerzeichen enthalten. Dann müssen ALLE Teile passen
 * (z. B. "huehnerbrust" → "haehnchen brust"). Mehrere Werte in einem
 * Array sind Alternativen (ODER).
 *
 * Die Originaleingabe wird immer zusätzlich gesucht. Synonyme sind
 * Ergänzungen, kein Ersatz – so funktioniert die Suche auch dann noch,
 * wenn ein Begriff direkt in BLS vorkommt.
 * -------------------------------------------------------------------------
 */

export const NUTRITION_SYNONYMS = Object.freeze({
  // --- Teigwaren / Pasta ------------------------------------------------
  nudel: ['teigwaren'],
  nudeln: ['teigwaren'],
  pasta: ['teigwaren'],
  spaghetti: ['teigwaren'],
  spagetti: ['teigwaren'],
  makkaroni: ['teigwaren'],
  maccaroni: ['teigwaren'],
  penne: ['teigwaren'],
  fusilli: ['teigwaren'],
  rigatoni: ['teigwaren'],
  tagliatelle: ['teigwaren'],
  farfalle: ['teigwaren'],
  linguine: ['teigwaren'],

  // --- Geflügel / Fleisch ----------------------------------------------
  huhn: ['haehnchen'],
  huehnchen: ['haehnchen'],
  chicken: ['haehnchen'],
  huehnerfleisch: ['haehnchen'],
  huehnerbrust: ['haehnchen brust'],
  huehnerfluegel: ['haehnchen fluegel'],
  truthahn: ['pute'],
  putenbrust: ['pute brust'],
  putenfluegel: ['pute fluegel'],
  putenfleisch: ['pute'],
  rindfleisch: ['rind'],
  rinderbrust: ['rind brust'],
  rinderhack: ['rind hackfleisch'],
  rinderhackfleisch: ['rind hackfleisch'],
  schweinefleisch: ['schwein'],
  schweinebrust: ['schwein brust'],
  schweinehack: ['schwein hackfleisch'],
  schweinehackfleisch: ['schwein hackfleisch'],
  kalbfleisch: ['kalb'],
  kalbsbrust: ['kalb brust'],
  lammfleisch: ['lamm'],
  faschiertes: ['hackfleisch'],

  // --- Kartoffeln / Getreide -------------------------------------------
  kartoffeln: ['kartoffel'],
  erdaepfel: ['kartoffel'],
  erdapfel: ['kartoffel'],
  suesskartoffeln: ['batate'],
  semmel: ['broetchen'],
  schrippe: ['broetchen'],
  wecken: ['broetchen'],

  // --- Obst / Gemüse ----------------------------------------------------
  aepfel: ['apfel'],
  birnen: ['birne'],
  bananen: ['banane'],
  erdbeeren: ['erdbeere'],
  himbeeren: ['himbeere'],
  heidelbeeren: ['heidelbeere'],
  brombeeren: ['brombeere'],
  johannisbeeren: ['johannisbeere'],
  orangen: ['orange'],
  zitronen: ['zitrone'],
  mandarinen: ['mandarine'],
  pfirsiche: ['pfirsich'],
  kirschen: ['kirsche'],
  pflaumen: ['pflaume'],
  aprikosen: ['aprikose'],
  tomaten: ['tomate'],
  zwiebeln: ['zwiebel'],
  fruehlingszwiebeln: ['fruehlingszwiebel'],
  moehren: ['karotte'],
  moehre: ['karotte'],
  karotten: ['karotte'],
  pilze: ['pilz'],
  champignons: ['champignon'],
  bohnen: ['bohne'],
  erbsen: ['erbse'],
  linsen: ['linse'],
  kichererbsen: ['kichererbse'],
  nuesse: ['nuss'],
  oliven: ['olive'],
  auberginen: ['aubergine'],
  zucchinis: ['zucchini'],
  datteln: ['dattel'],
  feigen: ['feige'],
  avocados: ['avocado'],
  mangos: ['mango'],
  rotkraut: ['rotkohl'],

  // --- Eier / Milchprodukte --------------------------------------------
  ei: ['huehnerei'],
  eier: ['ei', 'huehnerei'],
  joghurt: ['jogurt'],
  jogurt: ['joghurt'],
  sahne: ['rahm'],
  rahm: ['sahne'],
  topfen: ['quark'],
  schmand: ['sauerrahm'],

  // --- Fisch / Meeresfrüchte -------------------------------------------
  garnelen: ['garnele'],
  shrimps: ['garnele'],
  muscheln: ['muschel'],
  sardinen: ['sardine'],
  sardellen: ['sardelle'],

  // --- Englisch → Deutsch ----------------------------------------------
  // Die Suche findet auch nameEn. Für häufige englische Begriffe gibt es
  // zusätzlich den deutschen BLS-Begriff, damit Grundlebensmittel vor
  // englischen Rezeptnamen landen.
  milk: ['milch'],
  egg: ['ei', 'huehnerei'],
  eggs: ['ei', 'huehnerei'],
  turkey: ['pute'],
  beef: ['rind'],
  pork: ['schwein'],
  veal: ['kalb'],
  lamb: ['lamm'],
  duck: ['ente'],
  goose: ['gans'],
  rice: ['reis'],
  potato: ['kartoffel'],
  potatoes: ['kartoffel'],
  bread: ['brot'],
  apple: ['apfel'],
  apples: ['apfel'],
  tomato: ['tomate'],
  tomatoes: ['tomate'],
  salmon: ['lachs'],
  noodle: ['teigwaren'],
  noodles: ['teigwaren'],
  cheese: ['kaese'],
  yogurt: ['joghurt'],
  yoghurt: ['joghurt'],
  butter: ['butter'],
  flour: ['mehl'],
  sugar: ['zucker'],
  salt: ['salz'],
  oil: ['oel'],
  juice: ['saft'],
  wine: ['wein'],
  beer: ['bier'],
  coffee: ['kaffee'],
  tea: ['tee'],
  chocolate: ['schokolade'],
  sausage: ['wurst'],
  ham: ['schinken'],
  bacon: ['speck'],
  onion: ['zwiebel'],
  onions: ['zwiebel'],
  garlic: ['knoblauch'],
  carrot: ['karotte'],
  carrots: ['karotte'],
  mushroom: ['pilz'],
  mushrooms: ['pilz'],
  pea: ['erbse'],
  peas: ['erbse'],
  bean: ['bohne'],
  beans: ['bohne'],
  lentil: ['linse'],
  lentils: ['linse'],
  nut: ['nuss'],
  nuts: ['nuss'],
  almond: ['mandel'],
  almonds: ['mandel'],
  walnut: ['walnuss'],
  walnuts: ['walnuss'],
  strawberry: ['erdbeere'],
  strawberries: ['erdbeere'],
  banana: ['banane'],
  bananas: ['banane'],
  orange: ['orange'],
  oranges: ['orange'],
  lemon: ['zitrone'],
  lemons: ['zitrone'],
  pear: ['birne'],
  pears: ['birne'],
  peach: ['pfirsich'],
  cherries: ['kirsche'],
  plum: ['pflaume'],
  plums: ['pflaume'],
  grape: ['traube'],
  grapes: ['traube'],
  cucumber: ['gurke'],
  spinach: ['spinat'],
  broccoli: ['brokkoli'],
  cauliflower: ['blumenkohl'],
  cabbage: ['kohl'],
  zucchini: ['zucchini'],
  eggplant: ['aubergine'],
  pumpkin: ['kuerbis'],
  corn: ['mais'],
  oats: ['hafer'],
  wheat: ['weizen'],
  rye: ['roggen'],
  barley: ['gerste'],
  millet: ['hirse'],

  // --- Sonstiges --------------------------------------------------------
  marmelade: ['konfituere'],
  boulette: ['frikadelle'],
  fleischkuechle: ['frikadelle']
})
