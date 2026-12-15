'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function EliminarMuestreo({ id, modulo = 'muestreos' }: { id: number; modulo?: 'muestreos' | 'carozos' }) {
  const router = useRouter()
  const [cargando, setCargando] = useState(false)
  const eliminar = async () => {
    if (!confirm('¿Eliminar este muestreo? No se puede deshacer.')) return
    setCargando(true)
    const res = await fetch(`/api/${modulo}/${id}`, { method: 'DELETE' })
    setCargando(false)
    if (res.ok) { router.push(`/${modulo}`); router.refresh() } else alert('No se pudo eliminar')
  }
  return <button onClick={eliminar} disabled={cargando} className="btn-danger">{cargando ? '…' : 'Eliminar'}</button>
}
