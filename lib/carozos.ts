// Cálculos del módulo de Muestreo de Carozos (nectarines, duraznos y ciruelas).
// Los conteos se registran en unidades (frutos) y los porcentajes se calculan
// sobre el tamaño de la muestra, como en los informes de recepción de planta.

import {
  CALIBRES, CUBRIMIENTOS, FONDOS, FONDO_LABEL, GrupoCarozo, ParametrosVariedad,
  fondosQueCumplen, grupoInfo, parametrosVariedad,
} from './carozos-norma'

export type Conteos = Record<string, number>

export const TIPOS_CAROZO = [
  { value: 'PRECOSECHA', label: 'Pre-cosecha (madurez)' },
  { value: 'COSECHA', label: 'Cosecha' },
  { value: 'DESPACHO', label: 'Despacho a planta' },
]

// Zonas de la matriz de madurez (firmeza en lb). Mejillas = índice principal;
// hombros = zona más sensible de la norma.
export const ZONAS = [
  { key: 'mejilla1', label: 'Mejilla 1', corto: 'Mej. 1' },
  { key: 'mejilla2', label: 'Mejilla 2', corto: 'Mej. 2' },
  { key: 'hombro1', label: 'Hombro 1', corto: 'Hom. 1' },
  { key: 'hombro2', label: 'Hombro 2', corto: 'Hom. 2' },
  { key: 'punta', label: 'Punta', corto: 'Punta' },
  { key: 'quilla', label: 'Quilla', corto: 'Quilla' },
] as const

export type ZonaKey = (typeof ZONAS)[number]['key']
export type FrutoMadurez = Partial<Record<ZonaKey | 'brix', number | null>>

export interface Defecto { key: string; label: string; frecuente?: boolean }

// Defectos de calidad (no evolucionan). Tolerancia: 12% (Disfrutafruit).
export const DEFECTOS_CALIDAD: Defecto[] = [
  { key: 'RUSSET', label: 'Russet', frecuente: true },
  { key: 'FALTA_COLOR', label: 'Falta de color de cubrimiento', frecuente: true },
  { key: 'FONDO_VERDE', label: 'Color de fondo verde', frecuente: true },
  { key: 'DEFORME', label: 'Fruto deforme / quilla deforme', frecuente: true },
  { key: 'HERIDA_CICATRIZADA', label: 'Herida cicatrizada (>1 cm²)', frecuente: true },
  { key: 'RAMALEO', label: 'Ramaleo (>1 cm²)', frecuente: true },
  { key: 'TRIPS', label: 'Daño de trips', frecuente: true },
  { key: 'ROCE', label: 'Roce (>1 cm²)' },
  { key: 'INKING', label: 'Mancha inking' },
  { key: 'GOLPE_SOL', label: 'Golpe de sol leve' },
  { key: 'BRONCEADO', label: 'Bronceado' },
  { key: 'GOMOSIS', label: 'Gomosis' },
  { key: 'GRIETAS', label: 'Grietas' },
  { key: 'CLOCA', label: 'Daño de cloca' },
  { key: 'MANCHA', label: 'Mancha' },
  { key: 'ESCAMA', label: 'Daño de escama' },
  { key: 'OTRO_CALIDAD', label: 'Otros calidad' },
]

// Defectos de condición (evolutivos). Tolerancia: 15% (Garcés Fruit, Tabla 2).
export const DEFECTOS_CONDICION: Defecto[] = [
  { key: 'MACHUCON', label: 'Machucón', frecuente: true },
  { key: 'PARTIDURA_QUILLA', label: 'Partidura quilla', frecuente: true },
  { key: 'CAROZO_PARTIDO', label: 'Carozo partido', frecuente: true },
  { key: 'FRUTO_BLANDO', label: 'Fruto blando', frecuente: true },
  { key: 'HERIDA_ABIERTA', label: 'Herida abierta', frecuente: true },
  { key: 'PUDRICION', label: 'Pudrición (Monilinia, Botrytis, Rhizopus…)', frecuente: true },
  { key: 'PARTIDURA_PEDUNCULAR', label: 'Partidura peduncular' },
  { key: 'DESGARRO_PEDUNCULAR', label: 'Desgarro peduncular' },
  { key: 'HERIDA_INSECTO', label: 'Herida de insecto / pájaro' },
  { key: 'POLILLA', label: 'Daño de polilla' },
  { key: 'PUNTA_BLANDA', label: 'Punta blanda' },
  { key: 'HOMBRO_BLANDO', label: 'Hombro blando' },
  { key: 'DESHIDRATADO', label: 'Fruto deshidratado' },
  { key: 'QUEMADO_SOL', label: 'Quemado de sol' },
  { key: 'OIDIO', label: 'Oídio' },
  { key: 'MANCHA_ROCE', label: 'Mancha por roce' },
  { key: 'SUTURA', label: 'Sutura' },
  { key: 'DANO_PRODUCTO', label: 'Daño por producto' },
  { key: 'OTRO_CONDICION', label: 'Otros condición' },
]

// Críticos: sin tolerancia (norma 4.5.3).
export const CRITICOS = [
  { key: 'insectos', label: 'Insectos vivos / cuarentenarios' },
  { key: 'residuos', label: 'Residuos, tierra o materias extrañas' },
  { key: 'danoInterno', label: 'Daño interno' },
]

// Calidad de llegada (cosecha / despacho).
export const LLEGADA = [
  { key: 'materiaVegetal', label: 'Materia vegetal' },
  { key: 'barroPiedras', label: 'Barro o piedras' },
  { key: 'llenadoIncorrecto', label: 'Llenado de envases incorrecto' },
  { key: 'sinSombra', label: 'Fruta sin sombra / sin cubrir' },
]

// Tolerancias.
//  - Calidad ≤ 12%: Norma Disfrutafruit (4.5.1).
//  - Condición ≤ 15%: Norma Garcés Fruit, Tabla 2.
//  - Objeción de lote: Norma Garcés Fruit 2.4 (firmeza 2 lb sobre / 1 lb bajo
//    el rango, condición > 30%, exportable < 50%, fondo verde > 15%,
//    pudrición > 3%, cualquier defecto crítico).
//  - Clasificación por defecto (1/2/3): referencial.
export const TOL = {
  calidadTotal: 12,
  condicionTotal: 15,
  fondoCumple: 90,
  cubrimientoCumple: 90,
  defecto: { c1: 0, c2: 5 },
  objecion: { firmezaSobre: 2, firmezaBajo: 1, condicion: 30, exportable: 50, fondoVerde: 15, pudricion: 3 },
}

export function toConteos(v: unknown): Conteos {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Conteos = {}
  for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
    const num = Number(n)
    if (Number.isFinite(num) && num > 0) out[k] = num
  }
  return out
}

export function toFrutos(v: unknown): FrutoMadurez[] {
  if (!Array.isArray(v)) return []
  return v
    .filter((f) => f && typeof f === 'object')
    .map((f) => {
      const o: FrutoMadurez = {}
      for (const k of [...ZONAS.map((z) => z.key), 'brix'] as const) {
        const n = Number((f as Record<string, unknown>)[k])
        o[k] = Number.isFinite(n) && n > 0 ? n : null
      }
      return o
    })
    .filter((f) => Object.values(f).some((x) => x !== null))
}

export function toFlags(v: unknown): Record<string, boolean> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
  const out: Record<string, boolean> = {}
  for (const [k, b] of Object.entries(v as Record<string, unknown>)) if (b === true) out[k] = true
  return out
}

export const suma = (c: Conteos) => Object.values(c).reduce((a, b) => a + (Number(b) || 0), 0)
export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0)
const r1 = (n: number) => Math.round(n * 10) / 10
const prom = (xs: (number | null | undefined)[]) => {
  const v = xs.filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
  return v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : null
}

export function clasifDefecto(p: number): 1 | 2 | 3 {
  if (p <= TOL.defecto.c1) return 1
  if (p <= TOL.defecto.c2) return 2
  return 3
}

export function clasifColor(c: 1 | 2 | 3) {
  return c === 1 ? 'bg-green-100 text-green-800' : c === 2 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
}

export interface CarozoLike {
  tipo?: string
  grupo: string
  variedad: string
  tamanoMuestra: number
  calibres: unknown
  colorFondo: unknown
  colorCubrimiento: unknown
  madurez: unknown
  defectosCalidad: unknown
  defectosCondicion: unknown
  criticos?: unknown
}

export function muestraAutomatica(m: Pick<CarozoLike, 'calibres' | 'colorFondo' | 'colorCubrimiento' | 'defectosCalidad' | 'defectosCondicion'>) {
  return Math.max(
    suma(toConteos(m.calibres)),
    suma(toConteos(m.colorFondo)),
    suma(toConteos(m.colorCubrimiento)),
    suma(toConteos(m.defectosCalidad)) + suma(toConteos(m.defectosCondicion)),
  )
}

export function distribucion(items: { key: string; label?: string; color?: string }[], c: Conteos) {
  const total = suma(c)
  return items.map((i) => ({ key: i.key, label: i.label ?? i.key, color: i.color, n: c[i.key] ?? 0, pct: pct(c[i.key] ?? 0, total) }))
}

export function defectosDetalle(items: Defecto[], c: Conteos, muestra: number) {
  return items
    .map((i) => {
      const n = c[i.key] ?? 0
      const p = pct(n, muestra)
      return { key: i.key, label: i.label, n, pct: p, clasif: clasifDefecto(p) }
    })
    .filter((d) => d.n > 0)
}

export type EstadoMadurez = 'INMADURO' | 'OPTIMO' | 'SOBREMADURO' | 'SIN_DATOS' | 'SIN_NORMA'
export type EstadoCalidad = 'APTO' | 'REVISAR' | 'NO_APTO'

export const MADUREZ_INFO: Record<EstadoMadurez, { titulo: string; detalle: string; badge: string; fondo: string; rgb: [number, number, number] }> = {
  OPTIMO: { titulo: 'Madurez óptima', detalle: 'Dentro de los índices de cosecha de la norma', badge: 'bg-green-600 text-white', fondo: 'bg-green-50 border-green-200', rgb: [22, 128, 61] },
  INMADURO: { titulo: 'Inmaduro – esperar', detalle: 'Aún no alcanza los índices de cosecha', badge: 'bg-sky-600 text-white', fondo: 'bg-sky-50 border-sky-200', rgb: [2, 132, 199] },
  SOBREMADURO: { titulo: 'Sobremaduro – cosechar ya', detalle: 'Bajo la firmeza mínima de la norma', badge: 'bg-red-600 text-white', fondo: 'bg-red-50 border-red-200', rgb: [220, 38, 38] },
  SIN_DATOS: { titulo: 'Sin datos de madurez', detalle: 'No se registró firmeza', badge: 'bg-gray-500 text-white', fondo: 'bg-gray-50 border-gray-200', rgb: [107, 114, 128] },
  SIN_NORMA: { titulo: 'Variedad sin norma', detalle: 'La norma no trae parámetros para esta variedad', badge: 'bg-gray-500 text-white', fondo: 'bg-gray-50 border-gray-200', rgb: [107, 114, 128] },
}

export const CALIDAD_INFO: Record<EstadoCalidad, { titulo: string; badge: string; rgb: [number, number, number] }> = {
  APTO: { titulo: 'Cumple objetivos', badge: 'bg-green-600 text-white', rgb: [22, 128, 61] },
  REVISAR: { titulo: 'No cumple objetivos', badge: 'bg-amber-500 text-white', rgb: [217, 119, 6] },
  NO_APTO: { titulo: 'Lote objetable', badge: 'bg-red-600 text-white', rgb: [220, 38, 38] },
}

export interface Cumplimiento {
  parametro: string
  norma: string
  medido: string
  cumple: boolean | null
}

export function resumenCarozo(m: CarozoLike) {
  const g = grupoInfo(m.grupo)
  const norma: ParametrosVariedad | null = parametrosVariedad(m.variedad, m.grupo)
  const escala = CALIBRES[g.calibres]
  const cal = toConteos(m.calibres)
  const fondo = toConteos(m.colorFondo)
  const cub = toConteos(m.colorCubrimiento)
  const frutos = toFrutos(m.madurez)
  const dCal = toConteos(m.defectosCalidad)
  const dCon = toConteos(m.defectosCondicion)
  const crit = toFlags(m.criticos)
  const muestra = m.tamanoMuestra || 0

  // Calibres
  const calibreTotal = suma(cal)
  const curva = escala.lista.map((c) => ({ key: c.key, label: c.key, n: cal[c.key] ?? 0, pct: pct(cal[c.key] ?? 0, calibreTotal) }))
  const corte = norma?.corte ?? null
  const idxCorte = corte ? escala.lista.findIndex((c) => c.key === corte) : -1
  const bajoCorteKeys = idxCorte >= 0 ? escala.lista.slice(idxCorte + 1).map((c) => c.key) : ['PC']
  const nBajoCorte = bajoCorteKeys.reduce((a, k) => a + (cal[k] ?? 0), 0)
  const pctBajoCorte = pct(nBajoCorte, calibreTotal)
  const pctPrecalibre = pct(cal.PC ?? 0, calibreTotal)
  const calibreModal = curva.reduce<{ label: string; pct: number } | null>((a, b) => (b.n > 0 && (!a || b.pct > a.pct) ? b : a), null)

  // Color de fondo y cubrimiento
  const fondos = FONDOS[g.fondo]
  const fondoTotal = suma(fondo)
  const fondoDist = distribucion(fondos, fondo)
  const exigidoFondo = norma?.fondo ?? null
  const fondoOk = exigidoFondo ? fondosQueCumplen(g.fondo, exigidoFondo) : fondos.filter((f) => f.key !== 'VERDE').map((f) => f.key)
  const pctFondoCumple = pct(fondoOk.reduce((a, k) => a + (fondo[k] ?? 0), 0), fondoTotal)
  const pctFondoVerde = pct(fondo.VERDE ?? 0, fondoTotal)

  const cubTotal = suma(cub)
  const cubDist = distribucion(CUBRIMIENTOS, cub)
  const umbral = norma?.cubrimientoMin ?? null
  const cubOkKeys = umbral === 75 ? ['C75_100'] : ['C50_75', 'C75_100']
  const pctCubCumple = pct(cubOkKeys.reduce((a, k) => a + (cub[k] ?? 0), 0), cubTotal)

  // Matriz de madurez
  const zonas = Object.fromEntries(
    ZONAS.map((z) => {
      const vals = frutos.map((f) => f[z.key]).filter((x): x is number => typeof x === 'number')
      return [z.key, { prom: prom(vals), min: vals.length ? Math.min(...vals) : null, max: vals.length ? Math.max(...vals) : null, n: vals.length }]
    }),
  ) as Record<ZonaKey, { prom: number | null; min: number | null; max: number | null; n: number }>
  const mejillas = prom(frutos.flatMap((f) => [f.mejilla1, f.mejilla2]))
  const sensible = prom(frutos.flatMap((f) => [f.hombro1, f.hombro2]))
  const brixVals = frutos.map((f) => f.brix).filter((x): x is number => typeof x === 'number')
  const brix = prom(brixVals)

  // Defectos
  const calidadN = suma(dCal)
  const condicionN = suma(dCon)
  const pctCalidad = pct(calidadN, muestra)
  const pctCondicion = pct(condicionN, muestra)
  const pctPudricion = pct(dCon.PUDRICION ?? 0, muestra)
  const detalleCalidad = defectosDetalle(DEFECTOS_CALIDAD, dCal, muestra)
  const detalleCondicion = defectosDetalle(DEFECTOS_CONDICION, dCon, muestra)
  const hayCriticos = Object.values(crit).some(Boolean)

  // Exportable: sin defectos y sobre el calibre de corte. Se asume que cada
  // fruto se registra con un solo defecto (el principal).
  const pctExportable = Math.max(0, r1(100 - pctCalidad - pctCondicion - pctBajoCorte))

  // Cumplimiento de norma
  const cumplimiento: Cumplimiento[] = []
  if (norma) {
    const rango = norma.firmezaUnica ? `${norma.firmezaMin + 1} lb (±1)` : `${norma.firmezaMin}–${norma.firmezaMax} lb`
    cumplimiento.push({
      parametro: 'Firmeza mejillas (prom.)', norma: rango, medido: mejillas !== null ? `${mejillas} lb` : '–',
      cumple: mejillas === null ? null : mejillas >= norma.firmezaMin && mejillas <= norma.firmezaMax,
    })
    if (norma.sensibleMin !== null) {
      cumplimiento.push({
        parametro: 'Zona sensible: hombro (prom.)', norma: `≥ ${norma.sensibleMin} lb`, medido: sensible !== null ? `${sensible} lb` : '–',
        cumple: sensible === null ? null : sensible >= norma.sensibleMin,
      })
    }
    cumplimiento.push({
      parametro: 'Sólidos solubles (prom.)', norma: `≥ ${norma.brixMin} °Brix`, medido: brix !== null ? `${brix} °Brix` : '–',
      cumple: brix === null ? null : brix >= norma.brixMin,
    })
    cumplimiento.push({
      parametro: 'Color de fondo', norma: `${FONDO_LABEL[norma.fondo] ?? norma.fondo} en ≥ ${TOL.fondoCumple}%`, medido: fondoTotal ? `${pctFondoCumple}% cumple` : '–',
      cumple: fondoTotal ? pctFondoCumple >= TOL.fondoCumple : null,
    })
    cumplimiento.push({
      parametro: 'Color de cubrimiento', norma: `≥ ${norma.cubrimientoMin}% en ≥ ${TOL.cubrimientoCumple}%`, medido: cubTotal ? `${pctCubCumple}% cumple` : '–',
      cumple: cubTotal ? pctCubCumple >= TOL.cubrimientoCumple : null,
    })
    cumplimiento.push({
      parametro: 'Calibre de corte', norma: `${norma.corte} o mayor`, medido: calibreTotal ? `${pctBajoCorte}% bajo corte` : '–',
      cumple: calibreTotal ? pctBajoCorte === 0 : null,
    })
  }
  cumplimiento.push({
    parametro: 'Defectos de calidad', norma: `≤ ${TOL.calidadTotal}%`, medido: `${pctCalidad}%`, cumple: pctCalidad <= TOL.calidadTotal,
  })
  cumplimiento.push({
    parametro: 'Defectos de condición', norma: `≤ ${TOL.condicionTotal}%`, medido: `${pctCondicion}%`, cumple: pctCondicion <= TOL.condicionTotal,
  })
  cumplimiento.push({
    parametro: 'Defectos críticos', norma: 'Sin tolerancia', medido: hayCriticos ? 'Presentes' : 'No', cumple: !hayCriticos,
  })

  // Estado de madurez (índice de cosecha)
  let madurez: EstadoMadurez
  const motivosMadurez: string[] = []
  if (!norma) madurez = 'SIN_NORMA'
  else if (mejillas === null) madurez = 'SIN_DATOS'
  else if (mejillas < norma.firmezaMin || (norma.sensibleMin !== null && sensible !== null && sensible < norma.sensibleMin)) {
    madurez = 'SOBREMADURO'
    if (mejillas < norma.firmezaMin) motivosMadurez.push(`mejillas ${mejillas} lb (mín. ${norma.firmezaMin})`)
    if (norma.sensibleMin !== null && sensible !== null && sensible < norma.sensibleMin) motivosMadurez.push(`hombro ${sensible} lb (mín. ${norma.sensibleMin})`)
  } else if (mejillas > norma.firmezaMax || (fondoTotal > 0 && pctFondoCumple < TOL.fondoCumple)) {
    madurez = 'INMADURO'
    if (mejillas > norma.firmezaMax) motivosMadurez.push(`mejillas ${mejillas} lb (máx. ${norma.firmezaMax})`)
    if (fondoTotal > 0 && pctFondoCumple < TOL.fondoCumple) motivosMadurez.push(`color de fondo ${pctFondoCumple}% (exige ${TOL.fondoCumple}%)`)
  } else madurez = 'OPTIMO'

  // Estado del lote: objetable (criterios de objeción), no cumple objetivos
  // (fuera de tolerancias) o cumple.
  let calidad: EstadoCalidad
  const motivosCalidad: string[] = []
  const ob = TOL.objecion
  if (hayCriticos) motivosCalidad.push('defectos críticos presentes')
  if (pctPudricion > ob.pudricion) motivosCalidad.push(`pudrición ${pctPudricion}% (máx. ${ob.pudricion}%)`)
  if (pctCondicion > ob.condicion) motivosCalidad.push(`condición ${pctCondicion}% (máx. ${ob.condicion}%)`)
  if (pctExportable < ob.exportable) motivosCalidad.push(`exportable ${pctExportable}% (mín. ${ob.exportable}%)`)
  if (fondoTotal > 0 && pctFondoVerde > ob.fondoVerde) motivosCalidad.push(`fondo verde ${pctFondoVerde}% (máx. ${ob.fondoVerde}%)`)
  if (norma && mejillas !== null && mejillas > norma.firmezaMax + ob.firmezaSobre) motivosCalidad.push(`mejillas ${mejillas} lb, más de ${ob.firmezaSobre} lb sobre el rango`)
  if (norma && mejillas !== null && mejillas < norma.firmezaMin - ob.firmezaBajo) motivosCalidad.push(`mejillas ${mejillas} lb, más de ${ob.firmezaBajo} lb bajo el rango`)
  if (motivosCalidad.length) calidad = 'NO_APTO'
  else {
    if (pctCalidad > TOL.calidadTotal) motivosCalidad.push(`calidad ${pctCalidad}% (tolerancia ${TOL.calidadTotal}%)`)
    if (pctCondicion > TOL.condicionTotal) motivosCalidad.push(`condición ${pctCondicion}% (tolerancia ${TOL.condicionTotal}%)`)
    calidad = motivosCalidad.length ? 'REVISAR' : 'APTO'
  }

  return {
    grupo: g, norma, muestra, escala, curva, calibreTotal, corte, bajoCorteKeys, pctBajoCorte, pctPrecalibre,
    calibreModal: calibreModal?.label ?? null,
    fondoDist, fondoTotal, pctFondoCumple, pctFondoVerde, cubDist, cubTotal, pctCubCumple,
    frutos, zonas, mejillas, sensible, brix, brixMin: brixVals.length ? Math.min(...brixVals) : null, brixMax: brixVals.length ? Math.max(...brixVals) : null,
    calidadN, condicionN, pctCalidad, pctCondicion, pctDanos: r1(pctCalidad + pctCondicion), pctPudricion,
    detalleCalidad, detalleCondicion, criticos: crit, hayCriticos,
    pctExportable, cumplimiento, madurez, motivosMadurez, calidad, motivosCalidad,
  }
}

export type ResumenCarozo = ReturnType<typeof resumenCarozo>

// Frases para quien recibe el informe.
export function frasesCarozo(r: ResumenCarozo): string[] {
  const f: string[] = []
  if (r.mejillas !== null) {
    let s = `Firmeza mejillas ${r.mejillas} lb`
    if (r.norma) s += ` (norma ${r.norma.firmezaUnica ? `${r.norma.firmezaMin + 1} ±1` : `${r.norma.firmezaMin}–${r.norma.firmezaMax}`} lb)`
    if (r.sensible !== null) s += `; hombro ${r.sensible} lb${r.norma?.sensibleMin ? ` (mín. ${r.norma.sensibleMin})` : ''}`
    f.push(s + '.')
  }
  if (r.brix !== null) f.push(`Sólidos solubles ${r.brix} °Brix${r.norma ? ` (mín. ${r.norma.brixMin})` : ''}.`)
  if (r.fondoTotal) {
    const dom = r.fondoDist.reduce((a, b) => (b.pct > a.pct ? b : a))
    f.push(`Color de fondo dominante ${dom.label.toLowerCase()} (${dom.pct}%)${r.norma ? `; ${r.pctFondoCumple}% cumple la norma` : ''}.`)
  }
  if (r.cubTotal) f.push(`Color de cubrimiento: ${r.pctCubCumple}% de los frutos sobre ${r.norma?.cubrimientoMin ?? 50}%.`)
  if (r.calibreTotal) f.push(`Calibre dominante ${r.calibreModal}; ${r.pctBajoCorte}% bajo el calibre de corte${r.corte ? ` (${r.corte})` : ''}.`)
  const todos = [...r.detalleCalidad.map((d) => ({ ...d, tipo: 'calidad' })), ...r.detalleCondicion.map((d) => ({ ...d, tipo: 'condición' }))]
  if (todos.length) {
    const peor = todos.reduce((a, b) => (b.pct > a.pct ? b : a))
    f.push(`Principal problema: ${peor.label.toLowerCase()} (${peor.pct}%, ${peor.tipo}). Exportable estimado ${r.pctExportable}%.`)
  } else f.push(`Sin defectos registrados. Exportable estimado ${r.pctExportable}%.`)
  if (r.hayCriticos) f.push('ATENCIÓN: se registraron defectos críticos (sin tolerancia).')
  return f
}

export interface Foto { src: string; nota?: string }

export function toFotos(v: unknown): Foto[] {
  if (!Array.isArray(v)) return []
  return v
    .map((f) => (typeof f === 'string' ? { src: f } : f && typeof f === 'object' ? (f as Foto) : null))
    .filter((f): f is Foto => !!f && typeof f.src === 'string' && f.src.length > 0)
}

export const GRUPO_POR_DEFECTO: GrupoCarozo = 'NECTARIN_BLANCO'
