/**
 * -------------------------------------------------------------------------
 * Seed Custom Foods
 *
 * Feste Start-Lebensmittel für die eigene Lebensmittel-Tabelle. Werte pro
 * 100 g in den BLS-Einheiten, damit `getMicronutrientTotals` sie ohne
 * Sonderbehandlung summiert.
 *
 * Hanfsamen: USDA FoodData Central, FDC ID 170148 (SR Legacy,
 * "Seeds, hemp seed, hulled"), Public Domain. Fehlende Werte bleiben
 * bewusst weg und werden nicht als 0 gespeichert.
 *
 * Seeds werden nur angelegt, wenn weder die feste ID noch ein eigenes
 * Lebensmittel mit demselben Namen existiert. Nutzeränderungen und
 * Archivierungen werden nie überschrieben.
 * -------------------------------------------------------------------------
 */

export const SEED_CUSTOM_FOODS = Object.freeze([
  {
    id: 'custom:seed-hanfsamen',
    nameDe: 'Hanfsamen',
    nameEn: 'Hemp seeds',
    group: 'custom',
    per: 100,
    unit: 'g',
    n: {
      ENERCC: 553,
      CHO: 8.7,
      PROT625: 31.6,
      FAT: 48.8,
      VITAA: 1,
      VITE: 0.8,
      THIA: 1.28,
      RIBF: 0.28,
      NIAEQ: 9.2,
      VITB6: 600,
      FOL: 110,
      VITC: 0.5,
      NA: 5,
      K: 1200,
      CA: 70,
      MG: 700,
      P: 1650,
      FE: 8,
      ZN: 9.9,
      CU: 1600,
      MN: 7600
    },
    note: 'USDA FoodData Central, FDC 170148 (SR Legacy), pro 100 g.',
    seed: true,
    archived: false,
    createdAt: 0,
    updatedAt: 0,
    updatedBy: 'seed'
  }
])
