import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { getSession, isSupervisor } from '@/lib/session'
import Header from '@/components/Header'
import FiltroSelect from '@/components/carozos/FiltroSelect'
import { EvolucionMadurez } from '@/components/carozos/CarozoCharts'
import { ESPECIES, parametrosVariedad } from '@/lib/carozos-norma'
import { CALIDAD_INFO, MADUREZ_INFO, TIPOS_CAROZO, resumenCarozo } from '@/lib/carozos'

export const dynamic = 'force-dynamic'

interface SP { especie?: string; variedad?: string; tipo?: string; productor?: string; agrupar?: string }

const prom = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null && Number.isFinite(x))
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null
}

export default async function CarozosPage({ searchParams }: { searchParams: SP }) {
  const session = await getSession()
  if (!session) return null
  const { especie, variedad, tipo, productor } = searchParams
  const agrupar = searchParams.agrupar === 'variedad' ? 'variedad' : searchParams.agrupar === 'productor' ? 'productor' : productor ? 'variedad' : 'productor'

  const base = isSupervisor(session) ? {} : { tecnicoId: session.user.id }
  const [muestreos, variedades, productores] = await Promise.all([
    prisma.muestreoCarozo.findMany({
      where: { ...base, ...(especie ? { especie } : {}), ...(variedad ? { variedad } : {}), ...(tipo ? { tipo } : {}), ...(productor ? { productor } : {}) },
      orderBy: { fecha: 'desc' },
      take: 300,
      select: {
        id: true, fecha: true, tipo: true, grupo: true, especie: true, variedad: true, productor: true, cuartel: true, tamanoMuestra: true,
        calibres: true, colorFondo: true, colorCubrimiento: true, madurez: true, defectosCalidad: true, defectosCondicion: true, criticos: true,
        predio: { select: { nombre: true } },
      },
    }),
    prisma.muestreoCarozo.findMany({ where: { ...base, ...(especie ? { especie } : {}) }, distinct: ['variedad'], select: { variedad: true }, orderBy: { variedad: 'asc' } }),
    prisma.muestreoCarozo.findMany({ where: { ...base, productor: { not: null } }, distinct: ['productor'], select: { productor: true }, orderBy: { productor: 'asc' } }),
  ])

  const filas = muestreos.map((m) => ({ m, r: resumenCarozo(m), productor: m.productor || m.predio?.nombre || 'Sin productor' }))

  const grupos = new Map<string, typeof filas>()
  for (const f of filas) {
    const k = agrupar === 'variedad' ? f.m.variedad : f.productor
    grupos.set(k, [...(grupos.get(k) ?? []), f])
  }
  const comparativa = Array.from(grupos.entries()).map(([nombre, fs]) => {
    const evaluados = fs.flatMap((f) => f.r.cumplimiento.filter((c) => c.cumple !== null))
    return {
      nombre,
      n: fs.length,
      mejillas: prom(fs.map((f) => f.r.mejillas)),
      hombro: prom(fs.map((f) => f.r.sensible)),
      brix: prom(fs.map((f) => f.r.brix)),
      exportable: prom(fs.map((f) => f.r.pctExportable)),
      bajoCorte: prom(fs.map((f) => (f.r.calibreTotal ? f.r.pctBajoCorte : null))),
      calidad: prom(fs.map((f) => f.r.pctCalidad)),
      condicion: prom(fs.map((f) => f.r.pctCondicion)),
      cumpleNorma: evaluados.length ? Math.round((evaluados.filter((c) => c.cumple).length / evaluados.length) * 100) : null,
      optimos: fs.filter((f) => f.r.madurez === 'OPTIMO').length,
      aptos: fs.filter((f) => f.r.calidad === 'APTO').length,
    }
  }).sort((a, b) => (b.exportable ?? 0) - (a.exportable ?? 0))

  // Evolución de madurez: solo con una variedad filtrada.
  const normaVariedad = variedad ? parametrosVariedad(variedad) : null
  const evolucion = variedad
    ? filas.filter((f) => f.r.mejillas !== null || f.r.brix !== null).slice().reverse().map((f) => ({
        fecha: new Date(f.m.fecha).toLocaleDateString('es-CL', { timeZone: 'America/Santiago', day: '2-digit', month: '2-digit' }),
        mejillas: f.r.mejillas, brix: f.r.brix,
      }))
    : []

  const qs = (o: Partial<SP>) => {
    const p = new URLSearchParams()
    for (const [k, val] of Object.entries({ ...searchParams, ...o })) if (val) p.set(k, val)
    return `/carozos${p.toString() ? `?${p.toString()}` : ''}`
  }
  const chip = (activo: boolean) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${activo ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-gray-600 border-gray-300 hover:border-primary-400'}`
  const fecha = (d: Date) => new Date(d).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' })

  return (
    <div>
      <Header
        title="Muestreos de carozos"
        subtitle="Nectarines, duraznos y ciruelas · madurez y calidad en terreno según norma"
        action={<Link href="/carozos/nuevo" className="btn-primary">+ Nuevo muestreo</Link>}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="card"><p className="text-xs text-gray-500">Muestreos</p><p className="text-2xl font-bold">{filas.length}</p></div>
        <div className="card"><p className="text-xs text-gray-500">Madurez óptima</p><p className="text-2xl font-bold text-green-700">{filas.filter((f) => f.r.madurez === 'OPTIMO').length}</p></div>
        <div className="card"><p className="text-xs text-gray-500">Exportable promedio</p><p className="text-2xl font-bold text-primary-700">{prom(filas.map((f) => f.r.pctExportable)) ?? '–'}%</p></div>
        <div className="card"><p className="text-xs text-gray-500">°Brix promedio</p><p className="text-2xl font-bold">{prom(filas.map((f) => f.r.brix)) ?? '–'}</p></div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-4">
        <a href={qs({ especie: undefined, variedad: undefined })} className={chip(!especie)}>Todas</a>
        {ESPECIES.map((e) => <a key={e.key} href={qs({ especie: e.key, variedad: undefined })} className={chip(especie === e.key)}>{e.label}</a>)}
        <span className="mx-1 text-gray-300">|</span>
        <a href={qs({ tipo: undefined })} className={chip(!tipo)}>Todos los tipos</a>
        {TIPOS_CAROZO.map((t) => <a key={t.value} href={qs({ tipo: t.value })} className={chip(tipo === t.value)}>{t.label.split(' (')[0]}</a>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <FiltroSelect nombre="variedad" valor={variedad} todos="Todas las variedades" ruta="/carozos" opciones={variedades.map((v) => ({ value: v.variedad, label: v.variedad }))} />
        <FiltroSelect nombre="productor" valor={productor} todos="Todos los productores" ruta="/carozos"
          opciones={productores.map((p) => p.productor!).map((p) => ({ value: p, label: p }))} />
      </div>

      {evolucion.length >= 2 && (
        <div className="card mb-6">
          <h2 className="font-semibold text-gray-900">Evolución de madurez · {variedad}</h2>
          <p className="text-xs text-gray-500 mb-2">
            Firmeza de mejillas y °Brix por fecha de muestreo
            {normaVariedad && <> · franja verde: rango de cosecha {normaVariedad.firmezaMin}–{normaVariedad.firmezaMax} lb · línea naranja: °Brix mínimo {normaVariedad.brixMin}</>}
          </p>
          <EvolucionMadurez data={evolucion} firmezaMin={normaVariedad?.firmezaMin} firmezaMax={normaVariedad?.firmezaMax} brixMin={normaVariedad?.brixMin} />
        </div>
      )}

      {comparativa.length > 0 && (
        <div className="card mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-semibold text-gray-900">Comparativa por {agrupar}</h2>
              <p className="text-xs text-gray-500">Promedios de los muestreos filtrados, ordenados por % exportable</p>
            </div>
            <div className="flex gap-2">
              <a href={qs({ agrupar: 'productor' })} className={chip(agrupar === 'productor')}>Productor</a>
              <a href={qs({ agrupar: 'variedad' })} className={chip(agrupar === 'variedad')}>Variedad</a>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="table-th capitalize">{agrupar}</th>
                  <th className="table-th text-right">N°</th>
                  <th className="table-th text-right">Mejillas lb</th>
                  <th className="table-th text-right">Hombro lb</th>
                  <th className="table-th text-right">°Brix</th>
                  <th className="table-th text-right" title="Parámetros de la norma que se cumplen (sobre los evaluados)">Cumple norma</th>
                  <th className="table-th text-right">Bajo corte</th>
                  <th className="table-th text-right">Calidad</th>
                  <th className="table-th text-right">Condición</th>
                  <th className="table-th text-right">Exportable</th>
                  <th className="table-th text-right">Madurez óptima</th>
                  <th className="table-th text-right">Calidad apta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {comparativa.map((g) => (
                  <tr key={g.nombre}>
                    <td className="table-td font-medium">{g.nombre}</td>
                    <td className="table-td text-right">{g.n}</td>
                    <td className="table-td text-right">{g.mejillas ?? '–'}</td>
                    <td className="table-td text-right">{g.hombro ?? '–'}</td>
                    <td className="table-td text-right">{g.brix ?? '–'}</td>
                    <td className="table-td text-right">{g.cumpleNorma !== null ? `${g.cumpleNorma}%` : '–'}</td>
                    <td className="table-td text-right">{g.bajoCorte !== null ? `${g.bajoCorte}%` : '–'}</td>
                    <td className="table-td text-right">{g.calidad}%</td>
                    <td className="table-td text-right">{g.condicion}%</td>
                    <td className="table-td text-right font-semibold text-primary-700">{g.exportable}%</td>
                    <td className="table-td text-right">{g.optimos}/{g.n}</td>
                    <td className="table-td text-right">{g.aptos}/{g.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card p-0 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="table-th">Fecha</th>
              <th className="table-th">Especie / variedad</th>
              <th className="table-th">Productor / cuartel</th>
              <th className="table-th">Tipo</th>
              <th className="table-th">Madurez</th>
              <th className="table-th">Calidad</th>
              <th className="table-th text-right">Mejillas</th>
              <th className="table-th text-right">°Brix</th>
              <th className="table-th text-right">Exportable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filas.length === 0 && (
              <tr><td colSpan={9} className="table-td text-center text-gray-400 py-10">
                Aún no hay muestreos. <Link href="/carozos/nuevo" className="text-primary-700 underline">Registrar el primero</Link>
              </td></tr>
            )}
            {filas.map(({ m, r, productor: prod }) => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className="table-td whitespace-nowrap"><Link href={`/carozos/${m.id}`} className="text-primary-700 font-medium hover:underline">{fecha(m.fecha)}</Link></td>
                <td className="table-td"><span className="text-xs text-gray-500">{r.grupo.label}</span><br /><b>{m.variedad}</b></td>
                <td className="table-td">{prod}{m.cuartel ? ` · ${m.cuartel}` : ''}</td>
                <td className="table-td text-xs">{TIPOS_CAROZO.find((t) => t.value === m.tipo)?.label.split(' (')[0]}</td>
                <td className="table-td"><span className={`badge ${MADUREZ_INFO[r.madurez].badge} whitespace-nowrap`}>{MADUREZ_INFO[r.madurez].titulo.split(' –')[0]}</span></td>
                <td className="table-td"><span className={`badge ${CALIDAD_INFO[r.calidad].badge} whitespace-nowrap`}>{CALIDAD_INFO[r.calidad].titulo.replace('Calidad ', '').replace('Calidad: ', '')}</span></td>
                <td className="table-td text-right">{r.mejillas !== null ? `${r.mejillas} lb` : '–'}</td>
                <td className="table-td text-right">{r.brix ?? '–'}</td>
                <td className="table-td text-right font-semibold text-primary-700">{r.pctExportable}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
