import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import CarozoForm, { CarozoFormData } from '@/components/carozos/CarozoForm'
import { GRUPOS, GrupoCarozo } from '@/lib/carozos-norma'
import { toConteos, toFlags, toFotos, toFrutos } from '@/lib/carozos'
import { cargarCarozo } from '../../cargar'

export const dynamic = 'force-dynamic'

const s = (v: unknown) => (v === null || v === undefined ? '' : String(v))

export default async function EditarCarozoPage({ params }: { params: { id: string } }) {
  const m = await cargarCarozo(params.id)
  if (!m) notFound()
  // datetime-local en hora de Chile.
  const local = new Date(new Date(m.fecha).toLocaleString('en-US', { timeZone: 'America/Santiago' }))
  const pad = (n: number) => String(n).padStart(2, '0')
  const fecha = `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}T${pad(local.getHours())}:${pad(local.getMinutes())}`
  const inicial: CarozoFormData = {
    tipo: m.tipo, fecha,
    grupo: (GRUPOS.some((g) => g.key === m.grupo) ? m.grupo : 'NECTARIN_BLANCO') as GrupoCarozo,
    variedad: m.variedad, predioId: s(m.predioId), productor: s(m.productor), cuartel: s(m.cuartel),
    lote: s(m.lote), guia: s(m.guia), nEnvases: s(m.nEnvases), kilos: s(m.kilos), tamanoMuestra: s(m.tamanoMuestra), tempPulpa: s(m.tempPulpa),
    calibres: toConteos(m.calibres), medidas: m.medidas, colorFondo: toConteos(m.colorFondo), colorCubrimiento: toConteos(m.colorCubrimiento),
    madurez: toFrutos(m.madurez), defectosCalidad: toConteos(m.defectosCalidad), defectosCondicion: toConteos(m.defectosCondicion),
    criticos: toFlags(m.criticos), llegada: toFlags(m.llegada), fotos: toFotos(m.fotos),
    observaciones: s(m.observaciones), latitud: s(m.latitud), longitud: s(m.longitud),
  }
  return (
    <div>
      <Header title={`Editar muestreo #${m.id}`} subtitle={m.variedad}
        action={<Link href={`/carozos/${m.id}`} className="btn-secondary">← Volver</Link>} />
      <CarozoForm inicial={inicial} muestreoId={m.id} />
    </div>
  )
}
