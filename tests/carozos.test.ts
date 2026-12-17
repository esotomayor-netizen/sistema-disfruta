// Pruebas del semáforo de carozos: estado del lote (Apto / Revisar / No apto)
// según la objeción de lote de la Norma Garcés Fruit 2.4 y las tolerancias de
// calidad (12 %) y condición (15 %), más el estado de madurez.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { CarozoLike, TOL, resumenCarozo } from '../lib/carozos'

// Lote base de ANDESNECUATRO (nectarín blanco, Tabla 1.1a): firmeza 13–15 lb,
// hombro ≥ 8 lb, fondo crema, cubrimiento ≥ 50 %, ≥ 11 °Brix, corte 72.
// Con estos datos el lote es Apto y de madurez óptima.
function lote(cambios: Partial<CarozoLike> = {}): CarozoLike {
  return {
    grupo: 'NECTARIN_BLANCO',
    variedad: 'ANDESNECUATRO',
    tamanoMuestra: 100,
    calibres: { '60': 100 },
    colorFondo: { CREMA: 100 },
    colorCubrimiento: { C50_75: 100 },
    madurez: [{ mejilla1: 14, mejilla2: 14, hombro1: 9, hombro2: 9, brix: 12 }],
    defectosCalidad: {},
    defectosCondicion: {},
    criticos: {},
    ...cambios,
  }
}

const firmeza = (mejillas: number, hombro = 9) => [{ mejilla1: mejillas, mejilla2: mejillas, hombro1: hombro, hombro2: hombro, brix: 12 }]

describe('umbrales de la norma', () => {
  test('objeción de lote Garcés 2.4 y tolerancias no cambian sin aviso', () => {
    assert.deepEqual(TOL.objecion, { firmezaSobre: 2, firmezaBajo: 1, condicion: 30, exportable: 50, fondoVerde: 15, pudricion: 3 })
    assert.equal(TOL.calidadTotal, 12)
    assert.equal(TOL.condicionTotal, 15)
    assert.equal(TOL.fondoCumple, 90)
    assert.equal(TOL.cubrimientoCumple, 90)
  })
})

describe('semáforo del lote: Apto', () => {
  test('lote dentro de norma es Apto y sin motivos', () => {
    const r = resumenCarozo(lote())
    assert.equal(r.calidad, 'APTO')
    assert.deepEqual(r.motivosCalidad, [])
    assert.equal(r.pctExportable, 100)
  })

  test('defectos justo en la tolerancia (calidad 12 %, condición 15 %) siguen Aptos', () => {
    const r = resumenCarozo(lote({ defectosCalidad: { RUSSET: 12 }, defectosCondicion: { MACHUCON: 15 } }))
    assert.equal(r.calidad, 'APTO')
    assert.equal(r.pctExportable, 73)
  })
})

describe('semáforo del lote: Revisar (fuera de tolerancia, sin objeción)', () => {
  test('calidad sobre 12 %', () => {
    const r = resumenCarozo(lote({ defectosCalidad: { RUSSET: 13 } }))
    assert.equal(r.calidad, 'REVISAR')
    assert.deepEqual(r.motivosCalidad, ['calidad 13% (tolerancia 12%)'])
  })

  test('condición sobre 15 % pero no sobre 30 %', () => {
    const r = resumenCarozo(lote({ defectosCondicion: { MACHUCON: 16 } }))
    assert.equal(r.calidad, 'REVISAR')
    assert.deepEqual(r.motivosCalidad, ['condición 16% (tolerancia 15%)'])
  })

  test('condición justo en 30 % no objeta el lote', () => {
    const r = resumenCarozo(lote({ defectosCondicion: { MACHUCON: 30 } }))
    assert.equal(r.calidad, 'REVISAR')
  })
})

describe('semáforo del lote: No apto (objeción Norma Garcés)', () => {
  test('condición sobre 30 %', () => {
    const r = resumenCarozo(lote({ defectosCondicion: { MACHUCON: 31 } }))
    assert.equal(r.calidad, 'NO_APTO')
    assert.ok(r.motivosCalidad.includes('condición 31% (máx. 30%)'))
  })

  test('exportable bajo 50 %', () => {
    const r = resumenCarozo(lote({ defectosCalidad: { RUSSET: 51 } }))
    assert.equal(r.pctExportable, 49)
    assert.equal(r.calidad, 'NO_APTO')
    assert.ok(r.motivosCalidad.includes('exportable 49% (mín. 50%)'))
  })

  test('exportable justo en 50 % no objeta el lote', () => {
    const r = resumenCarozo(lote({ defectosCalidad: { RUSSET: 50 } }))
    assert.equal(r.pctExportable, 50)
    assert.equal(r.calidad, 'REVISAR')
  })

  test('el exportable descuenta la fruta bajo el calibre de corte', () => {
    // Corte 72: 78 y PC quedan fuera.
    const r = resumenCarozo(lote({ calibres: { '60': 40, '78': 30, PC: 30 } }))
    assert.equal(r.pctBajoCorte, 60)
    assert.equal(r.pctExportable, 40)
    assert.equal(r.calidad, 'NO_APTO')
  })

  test('fondo verde sobre 15 %', () => {
    const r = resumenCarozo(lote({ colorFondo: { VERDE: 16, CREMA: 84 } }))
    assert.equal(r.pctFondoVerde, 16)
    assert.equal(r.calidad, 'NO_APTO')
    assert.ok(r.motivosCalidad.includes('fondo verde 16% (máx. 15%)'))
  })

  test('fondo verde justo en 15 % no objeta el lote', () => {
    const r = resumenCarozo(lote({ colorFondo: { VERDE: 15, CREMA: 85 } }))
    assert.equal(r.calidad, 'APTO')
  })

  test('sin registro de color de fondo no se evalúa fondo verde', () => {
    const r = resumenCarozo(lote({ colorFondo: {} }))
    assert.equal(r.calidad, 'APTO')
  })

  test('pudrición sobre 3 %', () => {
    const r = resumenCarozo(lote({ defectosCondicion: { PUDRICION: 4 } }))
    assert.equal(r.pctPudricion, 4)
    assert.equal(r.calidad, 'NO_APTO')
    assert.deepEqual(r.motivosCalidad, ['pudrición 4% (máx. 3%)'])
  })

  test('pudrición justo en 3 % no objeta el lote', () => {
    const r = resumenCarozo(lote({ defectosCondicion: { PUDRICION: 3 } }))
    assert.equal(r.calidad, 'APTO')
  })

  test('cualquier defecto crítico', () => {
    const r = resumenCarozo(lote({ criticos: { insectos: true } }))
    assert.equal(r.calidad, 'NO_APTO')
    assert.deepEqual(r.motivosCalidad, ['defectos críticos presentes'])
    assert.equal(r.cumplimiento.find((c) => c.parametro === 'Defectos críticos')?.cumple, false)
  })

  test('firmeza más de 2 lb sobre el rango (máx. 15 → objeta sobre 17)', () => {
    assert.equal(resumenCarozo(lote({ madurez: firmeza(17) })).calidad, 'APTO')
    const r = resumenCarozo(lote({ madurez: firmeza(17.1) }))
    assert.equal(r.calidad, 'NO_APTO')
    assert.deepEqual(r.motivosCalidad, ['mejillas 17.1 lb, más de 2 lb sobre el rango'])
  })

  test('firmeza más de 1 lb bajo el rango (mín. 13 → objeta bajo 12)', () => {
    assert.equal(resumenCarozo(lote({ madurez: firmeza(12) })).calidad, 'APTO')
    const r = resumenCarozo(lote({ madurez: firmeza(11.9) }))
    assert.equal(r.calidad, 'NO_APTO')
    assert.deepEqual(r.motivosCalidad, ['mejillas 11.9 lb, más de 1 lb bajo el rango'])
  })

  test('firmeza de una sola cifra (D\'Agen 7 ±1 lb): objeta sobre 10 y bajo 5', () => {
    const dagen = (mej: number) => lote({ grupo: 'CIRUELA_DAGEN', variedad: 'DAGEN', calibres: { XL: 100 }, madurez: firmeza(mej) })
    assert.equal(resumenCarozo(dagen(10)).calidad, 'APTO')
    assert.equal(resumenCarozo(dagen(10.1)).calidad, 'NO_APTO')
    assert.equal(resumenCarozo(dagen(5)).calidad, 'APTO')
    assert.equal(resumenCarozo(dagen(4.9)).calidad, 'NO_APTO')
  })

  test('variedad sin norma: no se objeta por firmeza, sí por defectos', () => {
    const sinNorma = (c: Partial<CarozoLike>) => lote({ variedad: 'VARIEDAD INVENTADA', ...c })
    assert.equal(resumenCarozo(sinNorma({ madurez: firmeza(30) })).calidad, 'APTO')
    assert.equal(resumenCarozo(sinNorma({ defectosCondicion: { PUDRICION: 4 } })).calidad, 'NO_APTO')
  })

  test('la objeción gana sobre las tolerancias y junta todos los motivos', () => {
    const r = resumenCarozo(lote({
      criticos: { residuos: true },
      defectosCalidad: { RUSSET: 20 },
      defectosCondicion: { PUDRICION: 10, MACHUCON: 25 },
      colorFondo: { VERDE: 20, CREMA: 80 },
    }))
    assert.equal(r.calidad, 'NO_APTO')
    assert.deepEqual(r.motivosCalidad, [
      'defectos críticos presentes',
      'pudrición 10% (máx. 3%)',
      'condición 35% (máx. 30%)',
      'exportable 45% (mín. 50%)',
      'fondo verde 20% (máx. 15%)',
    ])
  })
})

describe('estado de madurez (índice de cosecha)', () => {
  test('óptimo dentro de rango', () => {
    assert.equal(resumenCarozo(lote()).madurez, 'OPTIMO')
  })

  test('inmaduro por firmeza sobre el máximo', () => {
    const r = resumenCarozo(lote({ madurez: firmeza(16) }))
    assert.equal(r.madurez, 'INMADURO')
    assert.deepEqual(r.motivosMadurez, ['mejillas 16 lb (máx. 15)'])
  })

  test('inmaduro por color de fondo bajo 90 % de cumplimiento', () => {
    const r = resumenCarozo(lote({ colorFondo: { VERDE_CREMA: 11, CREMA: 89 } }))
    assert.equal(r.madurez, 'INMADURO')
    assert.deepEqual(r.motivosMadurez, ['color de fondo 89% (exige 90%)'])
  })

  test('sobremaduro por mejillas bajo el mínimo', () => {
    const r = resumenCarozo(lote({ madurez: firmeza(12.5) }))
    assert.equal(r.madurez, 'SOBREMADURO')
  })

  test('sobremaduro por hombro bajo el mínimo aunque las mejillas cumplan', () => {
    const r = resumenCarozo(lote({ madurez: firmeza(14, 7) }))
    assert.equal(r.madurez, 'SOBREMADURO')
    assert.deepEqual(r.motivosMadurez, ['hombro 7 lb (mín. 8)'])
  })

  test('sin firmeza registrada', () => {
    assert.equal(resumenCarozo(lote({ madurez: [] })).madurez, 'SIN_DATOS')
  })

  test('variedad sin norma', () => {
    assert.equal(resumenCarozo(lote({ variedad: 'VARIEDAD INVENTADA' })).madurez, 'SIN_NORMA')
  })

  test('ciruela negra exige fondo virado (NO_ROJO)', () => {
    const negra = (fondo: Record<string, number>) => lote({
      grupo: 'CIRUELA_NEGRA', variedad: 'ANGELENO', calibres: { '88': 100 }, colorFondo: fondo,
      colorCubrimiento: { C75_100: 100 }, madurez: [{ mejilla1: 8, mejilla2: 8, hombro1: 6, hombro2: 6, brix: 15 }],
    })
    assert.equal(resumenCarozo(negra({ VIRADA: 100 })).madurez, 'OPTIMO')
    assert.equal(resumenCarozo(negra({ VIRADA: 80, VERDE: 20 })).madurez, 'INMADURO')
  })
})

// Comportamiento actual que vale la pena revisar con negocio. Estas pruebas
// fijan lo que hace hoy el código para que un cambio se note; no afirman que
// sea lo correcto.
describe('comportamiento actual a revisar', () => {
  test('una muestra vacía (sin conteos) queda Apta con 100 % exportable', () => {
    const r = resumenCarozo(lote({ tamanoMuestra: 0, calibres: {}, colorFondo: {}, colorCubrimiento: {}, madurez: [] }))
    assert.equal(r.calidad, 'APTO')
    assert.equal(r.pctExportable, 100)
  })

  test('brix, cubrimiento y calibre de corte no cumplen y el lote igual queda Apto', () => {
    const r = resumenCarozo(lote({
      calibres: { '60': 55, '78': 45 },
      colorCubrimiento: { C0_30: 100 },
      madurez: [{ mejilla1: 14, mejilla2: 14, hombro1: 9, hombro2: 9, brix: 8 }],
    }))
    const noCumple = r.cumplimiento.filter((c) => c.cumple === false).map((c) => c.parametro)
    assert.deepEqual(noCumple, ['Sólidos solubles (prom.)', 'Color de cubrimiento', 'Calibre de corte'])
    assert.equal(r.calidad, 'APTO')
  })
})
