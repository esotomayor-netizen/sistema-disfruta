import Link from 'next/link'
import Header from '@/components/Header'
import CarozoForm from '@/components/carozos/CarozoForm'

export default function NuevoCarozoPage() {
  return (
    <div>
      <Header
        title="Nuevo muestreo de carozos"
        subtitle="Nectarines, duraznos y ciruelas · madurez, calibre, color y defectos según norma"
        action={<Link href="/carozos" className="btn-secondary">← Volver</Link>}
      />
      <CarozoForm />
    </div>
  )
}
