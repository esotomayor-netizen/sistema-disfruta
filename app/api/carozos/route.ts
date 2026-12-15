export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession, unauthorized, isSupervisor } from '@/lib/session'
import { parseCarozo } from './parse'

export async function GET(req: Request) {
  const session = await getSession()
  if (!session) return unauthorized()
  const { searchParams } = new URL(req.url)
  const especie = searchParams.get('especie')
  const variedad = searchParams.get('variedad')
  const muestreos = await prisma.muestreoCarozo.findMany({
    where: {
      ...(isSupervisor(session) ? {} : { tecnicoId: session.user.id }),
      ...(especie ? { especie } : {}),
      ...(variedad ? { variedad } : {}),
    },
    orderBy: { fecha: 'desc' },
    take: 300,
    // Las fotos van en base64 y pesan; el listado no las necesita.
    select: {
      id: true, fecha: true, tipo: true, grupo: true, especie: true, variedad: true, productor: true, cuartel: true,
      tamanoMuestra: true, calibres: true, colorFondo: true, colorCubrimiento: true, madurez: true,
      defectosCalidad: true, defectosCondicion: true, criticos: true,
      predio: { select: { id: true, nombre: true } },
    },
  })
  return NextResponse.json(muestreos)
}

export async function POST(req: Request) {
  const session = await getSession()
  if (!session) return unauthorized()
  const data = parseCarozo(await req.json())
  if (!data.variedad) return NextResponse.json({ error: 'La variedad es obligatoria' }, { status: 400 })
  // Reenvío desde la cola sin señal: si ya llegó, se devuelve el existente.
  if (data.clienteId) {
    const existente = await prisma.muestreoCarozo.findUnique({ where: { clienteId: data.clienteId }, select: { id: true, tecnicoId: true } })
    if (existente) {
      if (existente.tecnicoId !== session.user.id) return NextResponse.json({ error: 'Identificador en uso' }, { status: 409 })
      return NextResponse.json({ id: existente.id, duplicado: true })
    }
  }
  const m = await prisma.muestreoCarozo.create({ data: { ...data, tecnicoId: session.user.id } })
  return NextResponse.json({ id: m.id }, { status: 201 })
}
