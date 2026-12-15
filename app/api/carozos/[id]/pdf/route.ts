export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { cargarCarozo, nombreArchivoCarozo } from '@/app/carozos/cargar'
import { generarPdfCarozo } from '@/lib/carozos-pdf'

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const m = await cargarCarozo(params.id)
  if (!m) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  const pdf = generarPdfCarozo(m).output('arraybuffer')
  const descargar = new URL(req.url).searchParams.get('descargar') === '1'
  return new NextResponse(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${descargar ? 'attachment' : 'inline'}; filename="${nombreArchivoCarozo(m)}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
