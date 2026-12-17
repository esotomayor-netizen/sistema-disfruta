export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const ROLES_TECNICOS = ['SUPERVISOR', 'TECNICO', 'APLICADOR']

// Quién puede quedar como encargado/responsable de un predio: los encargados
// de predio (rol ENCARGADO, p. ej. los importados desde productores) y también
// supervisores, técnicos y aplicadores. Así el selector nunca queda vacío y un
// predio ya asignado a un técnico sigue mostrando a su responsable al editar.
const ROLES_RESPONSABLE_PREDIO = ['ENCARGADO', ...ROLES_TECNICOS]

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const encargados = searchParams.get('encargados') === 'true'
  const responsablesPredio = searchParams.get('responsablesPredio') === 'true'
  const usuarios = await prisma.usuario.findMany({
    where: {
      rol: responsablesPredio
        ? { in: ROLES_RESPONSABLE_PREDIO }
        : encargados
          ? 'ENCARGADO'
          : { in: ROLES_TECNICOS },
    },
    orderBy: { apellido: 'asc' },
  })
  return NextResponse.json(usuarios)
}

export async function POST(req: Request) {
  const data = await req.json()
  const usuario = await prisma.usuario.create({
    data: {
      nombre: data.nombre,
      apellido: data.apellido,
      email: data.email,
      rol: data.rol,
      telefono: data.telefono || null,
      titulo: data.titulo || null,
      activo: data.activo !== false,
    },
  })
  return NextResponse.json(usuario, { status: 201 })
}
