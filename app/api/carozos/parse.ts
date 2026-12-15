import { GRUPOS, grupoInfo } from '@/lib/carozos-norma'
import { muestraAutomatica, toConteos, toFlags, toFotos, toFrutos } from '@/lib/carozos'

const num = (v: unknown) => {
  if (v === '' || v === null || v === undefined) return null
  const n = parseFloat(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : null
}
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)

// Normaliza el cuerpo recibido desde el formulario de muestreo de carozos.
export function parseCarozo(d: any) {
  const grupo = GRUPOS.some((g) => g.key === d.grupo) ? d.grupo : 'NECTARIN_BLANCO'
  const datos = {
    calibres: toConteos(d.calibres),
    colorFondo: toConteos(d.colorFondo),
    colorCubrimiento: toConteos(d.colorCubrimiento),
    defectosCalidad: toConteos(d.defectosCalidad),
    defectosCondicion: toConteos(d.defectosCondicion),
  }
  const medidas = (Array.isArray(d.medidas) ? d.medidas : [])
    .map(num)
    .filter((x: number | null): x is number => x !== null && x > 0 && x < 1000)
    .slice(0, 500)
  return {
    fecha: d.fecha ? new Date(d.fecha) : new Date(),
    tipo: ['PRECOSECHA', 'COSECHA', 'DESPACHO'].includes(d.tipo) ? d.tipo : 'PRECOSECHA',
    grupo,
    especie: grupoInfo(grupo).especie,
    variedad: str(d.variedad)?.toUpperCase() ?? '',
    predioId: d.predioId ? parseInt(d.predioId) : null,
    productor: str(d.productor),
    cuartel: str(d.cuartel),
    lote: str(d.lote),
    guia: str(d.guia),
    nEnvases: str(d.nEnvases),
    kilos: num(d.kilos),
    // Libre: si no se indica, se usa la sección con más frutos contados.
    tamanoMuestra: Math.max(1, parseInt(d.tamanoMuestra) || muestraAutomatica(datos)),
    tempPulpa: num(d.tempPulpa),
    ...datos,
    medidas,
    madurez: toFrutos(d.madurez).slice(0, 200),
    criticos: toFlags(d.criticos),
    llegada: toFlags(d.llegada),
    fotos: toFotos(d.fotos).slice(0, 12).map((f) => ({ src: f.src, nota: f.nota?.slice(0, 200) || '' })),
    observaciones: str(d.observaciones),
    latitud: num(d.latitud),
    longitud: num(d.longitud),
    clienteId: str(d.clienteId)?.slice(0, 64) ?? null,
  }
}
