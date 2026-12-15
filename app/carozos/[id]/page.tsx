import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import InformeCarozo from '@/components/carozos/InformeCarozo'
import EliminarMuestreo from '@/components/muestreo/EliminarMuestreo'
import PdfMuestreoBoton from '@/components/muestreo/PdfMuestreoBoton'
import { cargarCarozo, nombreArchivoCarozo } from '../cargar'

export const dynamic = 'force-dynamic'

export default async function CarozoPage({ params }: { params: { id: string } }) {
  const m = await cargarCarozo(params.id)
  if (!m) notFound()
  return (
    <div>
      <Header
        title="Informe de muestreo"
        subtitle={`${m.variedad} · ${m.productor || m.predio?.nombre || ''}`}
        action={
          <div className="flex flex-wrap gap-2 justify-end">
            <Link href="/carozos" className="btn-secondary">← Volver</Link>
            <Link href={`/carozos/${m.id}/editar`} className="btn-secondary">Editar</Link>
            <PdfMuestreoBoton id={m.id} nombreArchivo={nombreArchivoCarozo(m)} api="/api/carozos" />
            <EliminarMuestreo id={m.id} modulo="carozos" />
          </div>
        }
      />
      <InformeCarozo m={m} />
    </div>
  )
}
