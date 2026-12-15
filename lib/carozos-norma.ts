// Parámetros de cosecha por especie y variedad:
//  - NORMA DE CAROZOS DISFRUTAFRUIT 2025-2026 (Tablas 1.1a, 1.4, 1.5, 1.7 y
//    3.A, 3.B, 3.C).
//  - NORMA DE CAROZOS GARCÉS FRUIT 2023-2024 para lo que la anterior no trae:
//    duraznos amarillos (1.1a) y blancos (1.1b), nectarines amarillos (1.3),
//    nectarines blancos adicionales (1.2a), candy plums (1.6) y calibres de
//    Cherry plum (3.D).
// Una variedad que no esté en estas tablas se registra igual, pero sin
// evaluación de madurez contra norma (solo defectos).

export type GrupoCarozo =
  | 'NECTARIN_BLANCO'
  | 'NECTARIN_AMARILLO'
  | 'DURAZNO_AMARILLO'
  | 'DURAZNO_BLANCO'
  | 'CIRUELA_NEGRA'
  | 'CIRUELA_ROJA'
  | 'CANDY_PLUM'
  | 'CIRUELA_DAGEN'
  | 'CHERRY_PLUM'

export type Especie = 'NECTARIN' | 'DURAZNO' | 'CIRUELA'

// Escala de calibres: por peso (g) o por diámetro (mm).
export type EscalaCalibre = 'PESO_NECTARIN' | 'PESO_CIRUELA' | 'MM_DAGEN' | 'MM_CHERRY'
// Escala de color de fondo, de menos a más madura.
export type EscalaFondo = 'NECTARIN' | 'AMARILLA' | 'CIRUELA_NEGRA' | 'CIRUELA' | 'DAGEN' | 'CHERRY'

export interface GrupoInfo {
  key: GrupoCarozo
  label: string
  especie: Especie
  calibres: EscalaCalibre
  fondo: EscalaFondo
}

export const GRUPOS: GrupoInfo[] = [
  { key: 'NECTARIN_BLANCO', label: 'Nectarín blanco', especie: 'NECTARIN', calibres: 'PESO_NECTARIN', fondo: 'NECTARIN' },
  { key: 'NECTARIN_AMARILLO', label: 'Nectarín amarillo', especie: 'NECTARIN', calibres: 'PESO_NECTARIN', fondo: 'AMARILLA' },
  { key: 'DURAZNO_AMARILLO', label: 'Durazno amarillo', especie: 'DURAZNO', calibres: 'PESO_NECTARIN', fondo: 'AMARILLA' },
  { key: 'DURAZNO_BLANCO', label: 'Durazno blanco', especie: 'DURAZNO', calibres: 'PESO_NECTARIN', fondo: 'NECTARIN' },
  { key: 'CIRUELA_NEGRA', label: 'Ciruela negra', especie: 'CIRUELA', calibres: 'PESO_CIRUELA', fondo: 'CIRUELA_NEGRA' },
  { key: 'CIRUELA_ROJA', label: 'Ciruela roja', especie: 'CIRUELA', calibres: 'PESO_CIRUELA', fondo: 'CIRUELA' },
  { key: 'CANDY_PLUM', label: 'Candy plum', especie: 'CIRUELA', calibres: 'PESO_CIRUELA', fondo: 'CIRUELA' },
  { key: 'CIRUELA_DAGEN', label: "Ciruela D'Agen (Sugar plum)", especie: 'CIRUELA', calibres: 'MM_DAGEN', fondo: 'DAGEN' },
  { key: 'CHERRY_PLUM', label: 'Cherry plum', especie: 'CIRUELA', calibres: 'MM_CHERRY', fondo: 'CHERRY' },
]

export const ESPECIES: { key: Especie; label: string }[] = [
  { key: 'NECTARIN', label: 'Nectarines' },
  { key: 'DURAZNO', label: 'Duraznos' },
  { key: 'CIRUELA', label: 'Ciruelas' },
]

export function grupoInfo(g: string | null | undefined): GrupoInfo {
  return GRUPOS.find((x) => x.key === g) ?? GRUPOS[0]
}

// ── Calibres ───────────────────────────────────────────────────────────────
// Ordenados de mayor a menor fruto. `min`/`max` en gramos o mm.
export interface CalibreDef { key: string; min: number | null; max: number | null }

export const CALIBRES: Record<EscalaCalibre, { unidad: 'g' | 'mm'; lista: CalibreDef[] }> = {
  // Tabla 3.A Duraznos - Nectarines (g). PC: bajo 100 g.
  PESO_NECTARIN: {
    unidad: 'g',
    lista: [
      { key: '28', min: 260, max: 293 }, { key: '32', min: 230, max: 260 }, { key: '36', min: 209, max: 230 },
      { key: '40', min: 191, max: 209 }, { key: '44', min: 175, max: 191 }, { key: '48', min: 162, max: 175 },
      { key: '52', min: 152, max: 162 }, { key: '56', min: 140, max: 152 }, { key: '60', min: 130, max: 140 },
      { key: '66', min: 118, max: 130 }, { key: '72', min: 108, max: 118 }, { key: '78', min: 100, max: 108 },
      { key: 'PC', min: null, max: 100 },
    ],
  },
  // Tabla 3.B Ciruelas (g). PC: bajo 64 g.
  PESO_CIRUELA: {
    unidad: 'g',
    lista: [
      { key: '28', min: 220, max: 241 }, { key: '32', min: 200, max: 220 }, { key: '36', min: 182, max: 200 },
      { key: '40', min: 164, max: 182 }, { key: '44', min: 152, max: 164 }, { key: '48', min: 142, max: 152 },
      { key: '52', min: 132, max: 142 }, { key: '56', min: 120, max: 132 }, { key: '60', min: 109, max: 120 },
      { key: '66', min: 98, max: 109 }, { key: '72', min: 90, max: 98 }, { key: '78', min: 84, max: 90 },
      { key: '84', min: 79, max: 84 }, { key: '88', min: 77, max: 79 }, { key: '98', min: 70, max: 77 },
      { key: '108', min: 64, max: 70 }, { key: 'PC', min: null, max: 64 },
    ],
  },
  // Tabla 3.C Ciruelas D'Agen (mm).
  MM_DAGEN: {
    unidad: 'mm',
    lista: [
      { key: '5J', min: 45, max: null }, { key: '4J', min: 41.1, max: 45 }, { key: '3J', min: 39.1, max: 41 },
      { key: '2J', min: 36.1, max: 39 }, { key: 'J', min: 33.1, max: 36 }, { key: 'XL', min: 30, max: 33 },
      { key: 'PC', min: null, max: 30 },
    ],
  },
  // Tabla 3.D Cherry plum (mm), norma Garcés Fruit.
  MM_CHERRY: {
    unidad: 'mm',
    lista: [
      { key: '5J', min: 44, max: null }, { key: '4J', min: 40, max: 44 }, { key: '3J', min: 36, max: 40 },
      { key: '2J', min: 33, max: 36 }, { key: 'J', min: 30, max: 33 }, { key: 'XL', min: 27, max: 30 },
      { key: 'PC', min: null, max: 27 },
    ],
  },
}

// Calibre correspondiente a un peso (g) o diámetro (mm). Por encima del
// mayor calibre se asigna el mayor.
export function calibrePorMedida(escala: EscalaCalibre, valor: number): string | null {
  if (!Number.isFinite(valor) || valor <= 0) return null
  const { lista } = CALIBRES[escala]
  for (const c of lista) {
    if (c.min !== null && valor >= c.min) return c.key
    if (c.min === null) return c.key
  }
  return lista[lista.length - 1].key
}

// ── Color de fondo ────────────────────────────────────────────────────────
export interface ColorDef { key: string; label: string; color: string }

export const FONDOS: Record<EscalaFondo, ColorDef[]> = {
  NECTARIN: [
    { key: 'VERDE', label: 'Verde', color: '#65a30d' },
    { key: 'VERDE_CREMA', label: 'Verde-crema', color: '#bef264' },
    { key: 'CREMA', label: 'Crema', color: '#fde68a' },
    { key: 'AMARILLO', label: 'Amarillo', color: '#f59e0b' },
  ],
  // Pulpa amarilla (nectarines y duraznos amarillos).
  AMARILLA: [
    { key: 'VERDE', label: 'Verde', color: '#65a30d' },
    { key: 'VERDE_AMARILLO', label: 'Verde-amarillo', color: '#d9f99d' },
    { key: 'AMARILLO', label: 'Amarillo', color: '#f59e0b' },
  ],
  // Ciruelas negras: el fondo se evalúa como verde o virada (norma: "no rojo").
  CIRUELA_NEGRA: [
    { key: 'VERDE', label: 'Verde', color: '#65a30d' },
    { key: 'VIRADA', label: 'Virada', color: '#7c2d12' },
  ],
  CIRUELA: [
    { key: 'VERDE', label: 'Verde', color: '#65a30d' },
    { key: 'AMARILLO', label: 'Amarillo', color: '#f59e0b' },
    { key: 'ROJO', label: 'Rojo', color: '#b91c1c' },
  ],
  DAGEN: [
    { key: 'VERDE', label: 'Verde', color: '#65a30d' },
    { key: 'CREMA', label: 'Crema', color: '#fde68a' },
    { key: 'AMARILLO', label: 'Amarillo', color: '#f59e0b' },
  ],
  CHERRY: [
    { key: 'VERDE', label: 'Verde', color: '#65a30d' },
    { key: 'AMARILLO', label: 'Amarillo', color: '#f59e0b' },
  ],
}

// Color de cubrimiento por fruto (norma: 0-30 / 30-50 / 50-75 / >75 %).
export const CUBRIMIENTOS: ColorDef[] = [
  { key: 'C0_30', label: '0–30%', color: '#fca5a5' },
  { key: 'C30_50', label: '30–50%', color: '#f87171' },
  { key: 'C50_75', label: '50–75%', color: '#dc2626' },
  { key: 'C75_100', label: '>75%', color: '#7f1d1d' },
]

// ── Parámetros por variedad ───────────────────────────────────────────────
// Firmeza en libras. Fondo y cubrimiento deben cumplirse en el 90% de los
// frutos. corte = calibre de corte de cosecha (fruta más chica no cumple).
export interface ParametrosVariedad {
  variedad: string
  timbrada: string
  grupo: GrupoCarozo
  firmezaMax: number
  firmezaMin: number
  // Una sola cifra en la norma (Dagen, Cherry plum): se evalúa ±1 lb.
  firmezaUnica?: boolean
  zonaSensible: 'HOMBRO' | null
  sensibleMin: number | null
  // CREMA, AMARILLO, ROJO o NO_ROJO.
  fondo: string
  cubrimientoMin: 50 | 75
  brixMin: number
  corte: string
}

function nb(variedad: string, max: number, min: number, sens: number, cub: 50 | 75, brix: number, corte: number, fondo = 'CREMA', timbrada?: string): ParametrosVariedad {
  return { variedad, timbrada: timbrada ?? variedad, grupo: 'NECTARIN_BLANCO', firmezaMax: max, firmezaMin: min, zonaSensible: 'HOMBRO', sensibleMin: sens, fondo, cubrimientoMin: cub, brixMin: brix, corte: String(corte) }
}
function cir(grupo: GrupoCarozo, variedad: string, max: number, min: number, sens: number, fondo: string, cub: 50 | 75, brix: number, corte: number, timbrada?: string): ParametrosVariedad {
  return { variedad, timbrada: timbrada ?? variedad, grupo, firmezaMax: max, firmezaMin: min, zonaSensible: 'HOMBRO', sensibleMin: sens, fondo, cubrimientoMin: cub, brixMin: brix, corte: String(corte) }
}

export const VARIEDADES_NORMA: ParametrosVariedad[] = [
  // Tabla 1.1a Nectarines blancos
  nb('ANDESNECUATRO', 15, 13, 8, 50, 11, 72), nb('ANDESNECCINCO', 15, 13, 9, 50, 11, 72),
  nb('ARTIC JAY', 15, 13, 8, 50, 14, 72), nb('ARTIC MIST', 15, 13, 8, 50, 13, 66),
  nb('ARTIC PRIDE', 15, 13, 8, 50, 13, 72), nb('ARTIC QUEEN', 15, 13, 8, 50, 15, 72),
  nb('ARTIC SNOW', 15, 13, 9, 50, 13, 66), nb('AUGUST PEARL', 15, 13, 8, 50, 14, 72),
  nb('AUGUST SNOW', 16, 14, 8, 50, 14, 72), nb('BRIGHT PEARL', 15, 13, 8, 50, 11, 72),
  nb('CANDY WHITE', 15, 13, 8, 50, 11, 72), nb('FIRE PEARL', 15, 13, 8, 50, 11, 72),
  nb('GIANT PEARL', 15, 13, 8, 50, 10, 66), nb('ISI WHITE', 15, 13, 8, 75, 12, 72),
  nb('JULY PEARL', 15, 13, 8, 50, 14, 72), nb('KING WHITE', 15, 13, 8, 50, 13, 66),
  nb('PEACE WHITE', 15, 13, 8, 50, 10, 66), nb('PERLICIUS V', 16, 14, 10, 50, 10, 66),
  nb('RIVER PEARL', 15, 13, 8, 50, 12, 72), nb('SNOW DIAMOND', 15, 13, 8, 50, 11, 72),
  nb('SUPER QUEEN', 15, 13, 8, 50, 10, 72), nb('SWEET QUEEN', 15, 12, 8, 50, 11, 66, 'AMARILLO'),
  nb('WHITE ANGEL', 15, 14, 8, 50, 10, 72), nb('BIG PEARL', 15, 13, 8, 50, 12, 66),
  nb('MAGIQUE', 15, 13, 8, 50, 12, 72), nb('MAJESTIC PEARL', 15, 13, 8, 50, 12, 72),
  nb('SWEET GIANT', 15, 13, 8, 50, 12, 66), nb('NE 678 / WHITE CANDY', 15, 13, 8, 50, 12, 72, 'CREMA', 'NE 678'),
  nb('NECTACREST', 15, 13, 8, 50, 12, 72), nb('SUN RISE', 15, 13, 8, 50, 12, 72),
  // Tabla 1.4 Ciruelas negras (color de fondo: NO ROJO)
  cir('CIRUELA_NEGRA', 'ANGELENO', 9, 6, 5, 'NO_ROJO', 75, 14, 98), cir('CIRUELA_NEGRA', 'AUTUMN BEAUT', 10, 8, 6, 'NO_ROJO', 75, 12, 78),
  cir('CIRUELA_NEGRA', 'AUTUMN PRIDE', 9, 8, 6, 'NO_ROJO', 75, 13, 66), cir('CIRUELA_NEGRA', 'BLACK AMBAR', 9, 7, 6, 'NO_ROJO', 75, 12, 78),
  cir('CIRUELA_NEGRA', 'BLACK DIAMOND', 9, 7, 6, 'NO_ROJO', 75, 12, 88), cir('CIRUELA_NEGRA', 'BLACK MAJESTIC', 8, 6, 5, 'NO_ROJO', 75, 15, 78),
  cir('CIRUELA_NEGRA', 'BLACK SPLENDOR', 9, 7, 6, 'NO_ROJO', 75, 12, 78), cir('CIRUELA_NEGRA', 'BLACK SWEET', 10, 9, 7, 'NO_ROJO', 75, 13, 72),
  cir('CIRUELA_NEGRA', 'BLACK KAT / BIG KAT', 10, 9, 7, 'NO_ROJO', 75, 13, 72, 'BIG KAT'), cir('CIRUELA_NEGRA', 'BLUE GUSTO', 10, 8, 6, 'NO_ROJO', 75, 12, 78, 'BLACK MAGIC'),
  cir('CIRUELA_NEGRA', 'FLAVOR RICH', 10, 8, 6, 'NO_ROJO', 75, 12, 78, 'BLACK AURA'), cir('CIRUELA_NEGRA', 'FRIAR', 9, 7, 6, 'NO_ROJO', 75, 13, 72),
  cir('CIRUELA_NEGRA', 'OWEN T', 10, 8, 6, 'NO_ROJO', 75, 11, 72),
  // Tabla 1.5 Ciruelas rojas
  cir('CIRUELA_ROJA', 'CRIMSON DAWN', 8, 6, 6, 'AMARILLO', 75, 14, 78), cir('CIRUELA_ROJA', 'DAPPLE DELIGHT / DAPPLE DANDY', 8, 6, 5, 'AMARILLO', 75, 12, 72, 'DAPPLE DELIGHT'),
  cir('CIRUELA_ROJA', 'FORTUNE', 10, 8, 6, 'AMARILLO', 75, 13, 78), cir('CIRUELA_ROJA', 'HAPPY GIANT', 10, 8, 6, 'ROJO', 75, 12, 78),
  cir('CIRUELA_ROJA', 'LARRY ANNE', 10, 8, 6, 'ROJO', 75, 13, 78), cir('CIRUELA_ROJA', 'RED HEART', 9, 7, 5, 'ROJO', 75, 13, 88),
  cir('CIRUELA_ROJA', 'PINK DELIGHT / LETICIA / LATE ROSA', 9, 7, 5, 'AMARILLO', 75, 12, 88, 'PINK DELIGHT'), cir('CIRUELA_ROJA', 'ROYSUM', 9, 7, 6, 'ROJO', 75, 13, 88),
  cir('CIRUELA_ROJA', 'SAPPHIRE', 9, 7, 6, 'AMARILLO', 75, 13, 78), cir('CIRUELA_ROJA', 'SWEET PEKEETAH', 9, 7, 5, 'AMARILLO', 50, 14, 88),
  cir('CIRUELA_ROJA', 'RUBY KAT', 9, 7, 6, 'ROJO', 75, 12, 72, 'CRIMSON DAWN'), cir('CIRUELA_ROJA', 'SEPTEMBER YUMMY', 9, 7, 5, 'ROJO', 75, 14, 88),
  // Tabla 1.7 Cherry plum y Dagen (firmeza de una sola cifra)
  { variedad: 'SWEET PIXIE I / CI410 / FLAVOR PIXIE', timbrada: 'CHERRYPLUM', grupo: 'CHERRY_PLUM', firmezaMax: 7, firmezaMin: 5, firmezaUnica: true, zonaSensible: null, sensibleMin: null, fondo: 'AMARILLO', cubrimientoMin: 75, brixMin: 20, corte: 'J' },
  { variedad: 'SWEET PIXIE II / CI484 / CANDY PIXIE', timbrada: 'CHERRYPLUM', grupo: 'CHERRY_PLUM', firmezaMax: 7, firmezaMin: 5, firmezaUnica: true, zonaSensible: null, sensibleMin: null, fondo: 'AMARILLO', cubrimientoMin: 75, brixMin: 20, corte: 'J' },
  { variedad: 'DAGEN', timbrada: 'SUGAR PLUM', grupo: 'CIRUELA_DAGEN', firmezaMax: 8, firmezaMin: 6, firmezaUnica: true, zonaSensible: null, sensibleMin: null, fondo: 'CREMA', cubrimientoMin: 50, brixMin: 17, corte: 'XL' },
  // Garcés 1.2a: nectarines blancos adicionales
  cir('NECTARIN_BLANCO', 'AUGUST BRIGHT', 15, 13, 8, 'CREMA', 50, 12, 72), cir('NECTARIN_BLANCO', 'TIFFANY', 15, 13, 8, 'CREMA', 50, 12, 72, 'ARTIC RED'), cir('NECTARIN_BLANCO', 'GARCICA', 15, 13, 8, 'CREMA', 50, 12, 72), cir('NECTARIN_BLANCO', 'EXTREME 712 / PRO 712', 15, 13, 8, 'CREMA', 50, 12, 72, 'PRO 712'), cir('NECTARIN_BLANCO', 'EXTREME 79', 15, 12, 8, 'CREMA', 50, 12, 72, 'PRO 79'), cir('NECTARIN_BLANCO', 'EXTREME 333', 15, 12, 8, 'CREMA', 50, 12, 72, 'PRO 333'), cir('NECTARIN_BLANCO', 'BOREAL', 15, 13, 8, 'CREMA', 50, 12, 72),
  // Garcés 1.3: nectarines amarillos
  cir('NECTARIN_AMARILLO', 'ANDESNECUNO', 15, 13, 8, 'AMARILLO', 75, 12, 72), cir('NECTARIN_AMARILLO', 'ANDESNECDOS', 14, 12, 8, 'AMARILLO', 75, 14, 72),
  cir('NECTARIN_AMARILLO', 'ANDESNECTRES', 14, 12, 8, 'AMARILLO', 75, 13, 72), cir('NECTARIN_AMARILLO', 'AUGUST FIRE', 15, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'AUGUST GLO', 14, 12, 8, 'AMARILLO', 50, 13, 72), cir('NECTARIN_AMARILLO', 'AUGUST RED', 14, 12, 8, 'AMARILLO', 50, 11, 72),
  cir('NECTARIN_AMARILLO', 'HONEY DIVA', 14, 12, 8, 'AMARILLO', 75, 11, 72), cir('NECTARIN_AMARILLO', 'JULY RED', 14, 12, 8, 'AMARILLO', 50, 12, 72),
  cir('NECTARIN_AMARILLO', 'MAGNUM RED', 14, 12, 8, 'AMARILLO', 50, 11, 72), cir('NECTARIN_AMARILLO', 'NE-168', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'NE-269', 14, 12, 8, 'AMARILLO', 75, 12, 72), cir('NECTARIN_AMARILLO', 'NE-300', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'ORION', 14, 12, 8, 'AMARILLO', 50, 10, 72), cir('NECTARIN_AMARILLO', 'RED DIAMOND', 14, 12, 8, 'AMARILLO', 75, 13, 72),
  cir('NECTARIN_AMARILLO', 'RED DREAM', 14, 12, 8, 'AMARILLO', 75, 10, 72), cir('NECTARIN_AMARILLO', 'RED GLEN', 14, 12, 8, 'AMARILLO', 50, 14, 72),
  cir('NECTARIN_AMARILLO', 'RED JIM', 14, 12, 8, 'AMARILLO', 50, 13, 72), cir('NECTARIN_AMARILLO', 'RUBY DIAMOND', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'SEPTEMBER RED', 14, 12, 8, 'AMARILLO', 50, 12, 72), cir('NECTARIN_AMARILLO', 'SPRING BRIGHT', 14, 12, 8, 'AMARILLO', 75, 10, 72),
  cir('NECTARIN_AMARILLO', 'SPRING RED', 14, 12, 8, 'AMARILLO', 75, 12, 78), cir('NECTARIN_AMARILLO', 'SUMMER BRIGHT', 14, 12, 8, 'AMARILLO', 75, 11, 72),
  cir('NECTARIN_AMARILLO', 'SUMMER DIAMOND', 14, 12, 8, 'AMARILLO', 75, 12, 72), cir('NECTARIN_AMARILLO', 'SUMMER FIRE', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'SUPER AUGUST', 14, 12, 8, 'AMARILLO', 50, 12, 72), cir('NECTARIN_AMARILLO', 'SWEET RED DIAMOND', 14, 12, 8, 'AMARILLO', 75, 13, 72),
  cir('NECTARIN_AMARILLO', 'VENUS', 15, 12, 8, 'AMARILLO', 50, 10, 72), cir('NECTARIN_AMARILLO', 'ZEE GLO', 14, 12, 8, 'AMARILLO', 75, 11, 72),
  cir('NECTARIN_AMARILLO', 'GRAN DELIGHT', 14, 12, 8, 'AMARILLO', 50, 10, 72), cir('NECTARIN_AMARILLO', 'NE-308', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'AUGUST BRIGHT', 14, 12, 8, 'AMARILLO', 75, 12, 72), cir('NECTARIN_AMARILLO', 'GRAND BRIGHT', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'CLARISS', 14, 12, 8, 'AMARILLO', 75, 12, 72), cir('NECTARIN_AMARILLO', 'GARDETA', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'GARTAIRO', 14, 12, 8, 'AMARILLO', 75, 12, 72), cir('NECTARIN_AMARILLO', 'LUCIANA', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  cir('NECTARIN_AMARILLO', 'KINOLEA', 14, 12, 8, 'AMARILLO', 75, 12, 72),
  // Garcés 1.1a: duraznos amarillos
  cir('DURAZNO_AMARILLO', 'AUGUST FLAME', 14, 12, 8, 'AMARILLO', 50, 11, 72), cir('DURAZNO_AMARILLO', 'AUGUST LADY', 14, 12, 8, 'AMARILLO', 50, 12, 72),
  cir('DURAZNO_AMARILLO', 'AUTUMN ZEE', 14, 12, 8, 'AMARILLO', 50, 10, 72), cir('DURAZNO_AMARILLO', 'BEAUTY SWEET', 14, 12, 8, 'AMARILLO', 50, 11, 72),
  cir('DURAZNO_AMARILLO', 'ELEGANT LADY', 14, 12, 8, 'AMARILLO', 50, 11, 72), cir('DURAZNO_AMARILLO', 'JUNE LADY', 14, 12, 8, 'AMARILLO', 50, 10, 72),
  cir('DURAZNO_AMARILLO', 'RICH LADY', 13, 11, 8, 'AMARILLO', 75, 10, 72), cir('DURAZNO_AMARILLO', 'ROYAL GLORY', 13, 11, 8, 'AMARILLO', 50, 11, 72),
  cir('DURAZNO_AMARILLO', 'RYAN SUN', 14, 12, 8, 'AMARILLO', 50, 12, 72), cir('DURAZNO_AMARILLO', 'SEPTEMBER SUN', 14, 12, 8, 'AMARILLO', 50, 13, 72),
  cir('DURAZNO_AMARILLO', 'SWEET SEPTEMBER', 14, 12, 8, 'AMARILLO', 50, 12, 72), cir('DURAZNO_AMARILLO', 'ZEE LADY', 14, 12, 8, 'AMARILLO', 50, 12, 72),
  cir('DURAZNO_AMARILLO', 'DU 600', 14, 12, 8, 'AMARILLO', 50, 11, 72),
  // Garcés 1.1b: duraznos blancos
  cir('DURAZNO_BLANCO', 'SEPTEMBER SNOW', 14, 12, 8, 'AMARILLO', 50, 11, 52), cir('DURAZNO_BLANCO', 'AUGUST PRINCESS', 14, 12, 8, 'CREMA', 50, 10, 52),
  cir('DURAZNO_BLANCO', 'PEARL PRINCESS', 14, 12, 8, 'CREMA', 50, 10, 52), cir('DURAZNO_BLANCO', 'SNOW BEAUT', 14, 12, 8, 'CREMA', 50, 10, 52),
  cir('DURAZNO_BLANCO', 'SNOW KING', 14, 12, 8, 'CREMA', 50, 10, 52),
  // Garcés 1.6: candy plums (Fall Fiesta se timbra como Flavor Sweet)
  cir('CANDY_PLUM', 'CANDY STRIPE / CANDY RED', 7, 5, 5, 'AMARILLO', 50, 12, 88, 'CANDY RED'), cir('CANDY_PLUM', 'CRIMSON FALL', 8, 6, 5, 'ROJO', 75, 14, 78),
  cir('CANDY_PLUM', 'CRIMSON KAT / SWEET GARNET 1', 8, 6, 5, 'ROJO', 75, 14, 78, 'SWEET GARNET'), cir('CANDY_PLUM', 'FALL FIESTA', 8, 6, 6, 'AMARILLO', 75, 16, 72),
  cir('CANDY_PLUM', 'FLAVOR HEART', 8, 6, 5, 'ROJO', 75, 13, 72), cir('CANDY_PLUM', 'FLAVOR SWEET', 9, 7, 5, 'ROJO', 75, 17, 78),
  cir('CANDY_PLUM', 'M2022', 9, 7, 6, 'AMARILLO', 50, 20, 88), cir('CANDY_PLUM', 'RED GRANADE', 9, 7, 5, 'AMARILLO', 75, 15, 88),
  cir('CANDY_PLUM', 'RED LYON', 9, 7, 6, 'AMARILLO', 50, 15, 88), cir('CANDY_PLUM', 'SILVER RED / A13-16', 9, 7, 6, 'AMARILLO', 50, 18, 88, 'SILVER RED'),
  cir('CANDY_PLUM', 'SWEET MARY', 9, 7, 5, 'AMARILLO', 50, 14, 98), cir('CANDY_PLUM', 'SUMMER BREEZE', 9, 7, 5, 'AMARILLO', 75, 15, 88),
  cir('CANDY_PLUM', 'RED PHEONIX', 10, 8, 6, 'AMARILLO', 50, 14, 98), cir('CANDY_PLUM', 'FLAVOR BLAST / FLAVOR PUNCH / CI473', 10, 8, 6, 'AMARILLO', 50, 14, 98, 'FLAVOR PUNCH'),
]

// Busca por nombre exacto, luego por alias ("A / B") y por último por nombre
// timbrado. Si se indica el grupo, se prefiere esa especie (hay nombres que
// aparecen en dos tablas, ej. AUGUST BRIGHT en nectarín blanco y amarillo).
export function parametrosVariedad(variedad: string | null | undefined, grupo?: string | null): ParametrosVariedad | null {
  if (!variedad) return null
  const v = variedad.trim().toUpperCase().replace(/\s+/g, ' ')
  const criterios: ((p: ParametrosVariedad) => boolean)[] = [
    (p) => p.variedad === v,
    (p) => p.variedad.split(' / ').includes(v),
    (p) => p.timbrada === v,
  ]
  for (const c of criterios) {
    const candidatos = VARIEDADES_NORMA.filter(c)
    if (candidatos.length) return candidatos.find((p) => p.grupo === grupo) ?? candidatos[0]
  }
  return null
}

// Frutos que cumplen el color de fondo exigido: el exigido o uno más maduro.
// NO_ROJO (ciruelas negras) significa fruta virada.
export function fondosQueCumplen(escala: EscalaFondo, exigido: string): string[] {
  const lista = FONDOS[escala].map((c) => c.key)
  if (exigido === 'NO_ROJO') return lista.includes('VIRADA') ? ['VIRADA'] : lista.filter((k) => k !== 'VERDE')
  const i = lista.indexOf(exigido)
  return i < 0 ? lista.filter((k) => k !== 'VERDE') : lista.slice(i)
}

export const FONDO_LABEL: Record<string, string> = {
  CREMA: 'Crema', AMARILLO: 'Amarillo', ROJO: 'Rojo', NO_ROJO: 'Virada',
}
