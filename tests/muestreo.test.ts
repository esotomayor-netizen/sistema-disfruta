// Pruebas del semáforo de cerezas (Apto exportación / Revisar / No apto) y del
// resumen que lo alimenta: clasificación de defectos, exportable y aptitud de
// viaje.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  MuestreoLike, TOLERANCIA_DEFECTO, TOLERANCIA_PUDRICION, TOLERANCIA_TOTAL,
  clasificar, diagnostico, resumenMuestreo,
} from '../lib/muestreo'

// Muestra base de 100 frutos, toda en calibre J, firme y sin defectos.
function muestra(cambios: Partial<MuestreoLike> = {}): MuestreoLike {
  return {
    tamanoMuestra: 100,
    calibres: { J: 100 },
    colores: { CAOBA: 100 },
    firmeza: { FIRME: 100 },
    brix: [18, 19, 20],
    defectosCalidad: {},
    defectosCondicion: {},
    ...cambios,
  }
}

describe('umbrales', () => {
  test('tolerancias referenciales no cambian sin aviso', () => {
    assert.deepEqual(TOLERANCIA_DEFECTO, { c1: 3, c2: 5 })
    assert.deepEqual(TOLERANCIA_TOTAL, { c1: 5, c2: 10 })
    assert.deepEqual(TOLERANCIA_PUDRICION, { c1: 0, c2: 1 })
  })

  test('clasificar: 1 hasta c1, 2 hasta c2, 3 sobre c2', () => {
    assert.equal(clasificar(3), 1)
    assert.equal(clasificar(3.1), 2)
    assert.equal(clasificar(5), 2)
    assert.equal(clasificar(5.1), 3)
  })
})

describe('resumenMuestreo', () => {
  test('porcentajes sobre la muestra y exportable descontando pre-calibre', () => {
    const r = resumenMuestreo(muestra({
      calibres: { PC: 10, J: 60, '2J': 30 },
      defectosCalidad: { FALTA_COLOR: 2 },
      defectosCondicion: { MACHUCON: 3 },
    }))
    assert.equal(r.pctCalidad, 2)
    assert.equal(r.pctCondicion, 3)
    assert.equal(r.pctPrecalibre, 10)
    assert.equal(r.pctExportable, 85)
    assert.equal(r.pctJMas, 90)
    assert.equal(r.pct2JMas, 30)
    assert.equal(r.calibreModal, 'J')
    assert.equal(r.brixPromedio, 19)
  })

  test('nota final toma la peor clasificación, por defecto individual o total', () => {
    // Un defecto de 4 % (clasif. 2) basta para nota 2.
    assert.equal(resumenMuestreo(muestra({ defectosCalidad: { RUSSET: 4 } })).notaFinal, 2)
    // Tres defectos de 2 % (clasif. 1 cada uno) suman 6 % → nota 2 por total.
    assert.equal(resumenMuestreo(muestra({ defectosCalidad: { RUSSET: 2, SUTURA: 2, DEFORME: 2 } })).notaFinal, 2)
    // Condición sobre 10 % total → nota 3.
    assert.equal(resumenMuestreo(muestra({ defectosCondicion: { MACHUCON: 3, PITTING: 3, BLANDO: 3, PARTIDURA: 2 } })).notaFinal, 3)
  })

  test('cualquier pudrición sube la nota a 2 como mínimo', () => {
    assert.equal(resumenMuestreo(muestra({ defectosCondicion: { PUDRICION: 1 } })).notaFinal, 2)
  })

  test('aptitud de viaje según condición y firmeza', () => {
    assert.equal(resumenMuestreo(muestra()).aptitudViaje, 'LARGO')
    assert.equal(resumenMuestreo(muestra({ defectosCondicion: { MACHUCON: 6 } })).aptitudViaje, 'MEDIO')
    assert.equal(resumenMuestreo(muestra({ firmeza: { FIRME: 70, BLANDO: 30 } })).aptitudViaje, 'MEDIO')
    assert.equal(resumenMuestreo(muestra({ defectosCondicion: { MACHUCON: 11 } })).aptitudViaje, 'CORTO')
    assert.equal(resumenMuestreo(muestra({ firmeza: { FIRME: 50, BLANDO: 50 } })).aptitudViaje, 'CORTO')
  })
})

describe('semáforo de cerezas (diagnostico)', () => {
  test('Apto: nota 1 y exportable 100 %', () => {
    const d = diagnostico(muestra())
    assert.equal(d.estado, 'APTO')
    assert.deepEqual(d.motivos, [])
  })

  test('Apto justo en 85 % exportable con nota 1', () => {
    const d = diagnostico(muestra({
      calibres: { PC: 10, J: 90 }, defectosCalidad: { FALTA_COLOR: 3 }, defectosCondicion: { MACHUCON: 2 },
    }))
    assert.equal(d.estado, 'APTO')
  })

  test('Revisar: exportable bajo 85 % con nota 1', () => {
    const d = diagnostico(muestra({ calibres: { PC: 16, J: 84 } }))
    assert.equal(d.estado, 'REVISAR')
    assert.deepEqual(d.motivos, ['exportable 84%'])
  })

  test('Revisar: defectos fuera de tolerancia con buen exportable', () => {
    const d = diagnostico(muestra({ defectosCalidad: { RUSSET: 4 } }))
    assert.equal(d.estado, 'REVISAR')
    assert.deepEqual(d.motivos, ['defectos fuera de tolerancia (nota 2)'])
  })

  test('Revisar: pudrición justo en 1 % no es No apto', () => {
    const d = diagnostico(muestra({ defectosCondicion: { PUDRICION: 1 } }))
    assert.equal(d.estado, 'REVISAR')
  })

  test('No apto: pudrición sobre 1 %', () => {
    const d = diagnostico(muestra({ defectosCondicion: { PUDRICION: 2 } }))
    assert.equal(d.estado, 'NO_APTO')
    assert.deepEqual(d.motivos, ['pudrición 2%'])
  })

  test('No apto: pudrición con decimales (11 de 1000 = 1,1 %)', () => {
    const d = diagnostico(muestra({ tamanoMuestra: 1000, calibres: { J: 1000 }, defectosCondicion: { PUDRICION: 11 } }))
    assert.equal(d.estado, 'NO_APTO')
    assert.deepEqual(d.motivos, ['pudrición 1.1%'])
  })

  test('exportable justo en 70 % es Revisar; bajo 70 % es No apto', () => {
    assert.equal(diagnostico(muestra({ calibres: { PC: 30, J: 70 } })).estado, 'REVISAR')
    const d = diagnostico(muestra({ calibres: { PC: 31, J: 69 } }))
    assert.equal(d.estado, 'NO_APTO')
    assert.deepEqual(d.motivos, ['exportable bajo 70% (69%)'])
  })

  test('No apto junta pudrición y exportable bajo', () => {
    const d = diagnostico(muestra({ calibres: { PC: 40, J: 60 }, defectosCondicion: { PUDRICION: 5 } }))
    assert.equal(d.estado, 'NO_APTO')
    assert.deepEqual(d.motivos, ['pudrición 5%', 'exportable bajo 70% (55%)'])
  })

  test('frases del informe', () => {
    const d = diagnostico(muestra({ calibres: { PC: 10, J: 90 }, defectosCondicion: { MACHUCON: 3 } }))
    assert.equal(d.frases[0], 'Exportable estimado 87% · daños 3% (calidad 0%, condición 3%).')
    assert.ok(d.frases.some((f) => f.startsWith('Principal problema: machucón (3%, condición).')))
  })
})

// Comportamiento actual a revisar con negocio: se fija para que un cambio se
// note, no porque sea lo correcto.
describe('comportamiento actual a revisar', () => {
  test('una muestra vacía (sin conteos) queda Apto exportación', () => {
    const d = diagnostico({ tamanoMuestra: 0, calibres: {}, colores: {}, firmeza: {}, brix: [], defectosCalidad: {}, defectosCondicion: {} })
    assert.equal(d.estado, 'APTO')
  })
})
