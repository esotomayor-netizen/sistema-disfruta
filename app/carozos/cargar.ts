import { prisma } from '@/lib/prisma'
import { getSession, isSupervisor } from '@/lib/session'

export async function cargarCarozo(idStr: string) {
  const session = await getSession()
  if (!session) return null
  const id = parseInt(idStr)
  if (!Number.isFinite(id)) return null
  const m = await prisma.muestreoCarozo.findUnique({
    where: { id },
    include: {
      predio: { select: { nombre: true, csg: true } },
      tecnico: { select: { nombre: true, apellido: true, titulo: true } },
    },
  })
  if (!m) return null
  if (!isSupervisor(session) && m.tecnicoId !== session.user.id) return null
  return m
}

export function nombreArchivoCarozo(m: { id: number; variedad: string; fecha: Date }) {
  const f = new Date(m.fecha).toISOString().slice(0, 10)
  const v = m.variedad.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '')
  return `Carozos_${m.id}_${v}_${f}.pdf`
}
