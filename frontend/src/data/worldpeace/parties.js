// Zentrales Parteien-Mapping für die Weltfriedens-Map.
//
// Die ID (`spd`, `cdu`, ...) wird im Frontmatter der Nodes referenziert.
// Name und Farbe leben hier, damit dieselbe Partei überall konsistent
// aussieht — das ist später auch die Basis für einen Vergleichsmodus.
//
// Die Farben sind Annäherungen der offiziellen Parteifarben und können
// bei Bedarf angepasst werden.

export const partyRegistry = {
  cdu: {name: 'CDU', color: '#000000'},
  csu: {name: 'CSU', color: '#0080C9'},
  spd: {name: 'SPD', color: '#E3000F'},
  gruene: {name: 'Grüne', color: '#469649'},
  fdp: {name: 'FDP', color: '#FFED00'},
  afd: {name: 'AfD', color: '#009EE0'},
  linke: {name: 'Die Linke', color: '#BE3075'},
  bsw: {name: 'BSW', color: '#623D4B'}
}

// Luminanz nach dem YIQ-Formel-Ansatz, skaliert auf 0..1.
const luminance = hex => {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)

  return (0.299 * r + 0.587 * g + 0.114 * b) / 255
}

// Lesbare Textfarbe für einen gegebenen Hintergrund.
// Verhindert z.B. schwarzen Text auf schwarzem CDU-Hintergrund
// oder weißen Text auf gelbem FDP-Hintergrund.
export const readableTextColor = hex =>
  luminance(hex) > 0.55 ? '#1a1a1a' : '#ffffff'

// Unbekannte Partei-ID: nicht crashen, sondern neutral auflösen.
export const resolveParty = id =>
  partyRegistry[id] ?? {name: id, color: '#76552d'}
