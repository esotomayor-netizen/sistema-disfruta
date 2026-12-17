// Pruebas de las tablas de norma de carozos (Disfrutafruit 2025-2026 y
// Garcés Fruit 2023-2024): búsqueda de variedad, calibres y color de fondo.
import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { calibrePorMedida, fondosQueCumplen, parametrosVariedad } from '../lib/carozos-norma'

describe('parametrosVariedad', () => {
  test('encuentra por nombre exacto, sin importar mayúsculas ni espacios', () => {
    const p = parametrosVariedad('  andesnecuatro ')
    assert.equal(p?.variedad, 'ANDESNECUATRO')
    assert.equal(p?.grupo, 'NECTARIN_BLANCO')
    assert.equal(p?.firmezaMin, 13)
    assert.equal(p?.firmezaMax, 15)
  })

  test('encuentra por alias dentro de "A / B"', () => {
    assert.equal(parametrosVariedad('BLACK KAT')?.variedad, 'BLACK KAT / BIG KAT')
    assert.equal(parametrosVariedad('dapple dandy')?.variedad, 'DAPPLE DELIGHT / DAPPLE DANDY')
  })

  test('encuentra por nombre timbrado', () => {
    assert.equal(parametrosVariedad('BLACK MAGIC')?.variedad, 'BLUE GUSTO')
    assert.equal(parametrosVariedad('SUGAR PLUM')?.variedad, 'DAGEN')
  })

  test('el nombre exacto gana sobre el timbrado de otra variedad', () => {
    // RUBY KAT se timbra como CRIMSON DAWN, pero CRIMSON DAWN existe como variedad.
    assert.equal(parametrosVariedad('CRIMSON DAWN')?.variedad, 'CRIMSON DAWN')
  })

  test('prefiere el grupo indicado cuando el nombre está en dos tablas', () => {
    assert.equal(parametrosVariedad('AUGUST BRIGHT', 'NECTARIN_BLANCO')?.grupo, 'NECTARIN_BLANCO')
    assert.equal(parametrosVariedad('AUGUST BRIGHT', 'NECTARIN_AMARILLO')?.grupo, 'NECTARIN_AMARILLO')
  })

  test('variedad fuera de norma o vacía devuelve null', () => {
    assert.equal(parametrosVariedad('VARIEDAD INVENTADA'), null)
    assert.equal(parametrosVariedad(''), null)
    assert.equal(parametrosVariedad(null), null)
  })
})

describe('calibrePorMedida', () => {
  test('nectarín por peso: límites de la tabla 3.A', () => {
    assert.equal(calibrePorMedida('PESO_NECTARIN', 100), '78')
    assert.equal(calibrePorMedida('PESO_NECTARIN', 99.9), 'PC')
    assert.equal(calibrePorMedida('PESO_NECTARIN', 130), '60')
    assert.equal(calibrePorMedida('PESO_NECTARIN', 500), '28')
  })

  test('ciruela por peso: pre-calibre bajo 64 g', () => {
    assert.equal(calibrePorMedida('PESO_CIRUELA', 64), '108')
    assert.equal(calibrePorMedida('PESO_CIRUELA', 63), 'PC')
  })

  test('cherry plum por diámetro (Garcés 3.D)', () => {
    assert.equal(calibrePorMedida('MM_CHERRY', 30), 'J')
    assert.equal(calibrePorMedida('MM_CHERRY', 26.9), 'PC')
    assert.equal(calibrePorMedida('MM_CHERRY', 44), '5J')
  })

  test('medidas inválidas devuelven null', () => {
    assert.equal(calibrePorMedida('PESO_NECTARIN', 0), null)
    assert.equal(calibrePorMedida('PESO_NECTARIN', -5), null)
    assert.equal(calibrePorMedida('PESO_NECTARIN', NaN), null)
  })
})

describe('fondosQueCumplen', () => {
  test('cumple el color exigido o uno más maduro', () => {
    assert.deepEqual(fondosQueCumplen('NECTARIN', 'CREMA'), ['CREMA', 'AMARILLO'])
    assert.deepEqual(fondosQueCumplen('AMARILLA', 'AMARILLO'), ['AMARILLO'])
    assert.deepEqual(fondosQueCumplen('CIRUELA', 'AMARILLO'), ['AMARILLO', 'ROJO'])
  })

  test('ciruela negra NO_ROJO significa fruta virada', () => {
    assert.deepEqual(fondosQueCumplen('CIRUELA_NEGRA', 'NO_ROJO'), ['VIRADA'])
  })

  test('color exigido desconocido: cumple todo lo que no es verde', () => {
    assert.deepEqual(fondosQueCumplen('DAGEN', 'XYZ'), ['CREMA', 'AMARILLO'])
  })
})
