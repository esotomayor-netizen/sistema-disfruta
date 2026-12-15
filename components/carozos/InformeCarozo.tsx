import { FONDO_LABEL } from '@/lib/carozos-norma'
import {
  CALIDAD_INFO, CRITICOS, LLEGADA, MADUREZ_INFO, TIPOS_CAROZO, TOL, ZONAS, clasifColor, defectosDetalle,
  frasesCarozo, resumenCarozo, toFlags, toFotos,
} from '@/lib/carozos'
import { BarrasDefectos, DistribucionColor } from '@/components/muestreo/MuestreoCharts'
import { CurvaCalibreCarozo, FirmezaZonas } from './CarozoCharts'

export interface CarozoInforme {
  id: number
  fecha: Date
  tipo: string
  grupo: string
  especie: string
  variedad: string
  productor: string | null
  cuartel: string | null
  lote: string | null
  guia: string | null
  nEnvases: string | null
  kilos: number | null
  tamanoMuestra: number
  tempPulpa: number | null
  calibres: unknown
  medidas: number[]
  colorFondo: unknown
  colorCubrimiento: unknown
  madurez: unknown
  defectosCalidad: unknown
  defectosCondicion: unknown
  criticos: unknown
  llegada: unknown
  fotos: unknown
  observaciones: string | null
  latitud: number | null
  longitud: number | null
  predio: { nombre: string; csg: string } | null
  tecnico: { nombre: string; apellido: string; titulo?: string | null }
}

function Dato({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-gray-400">{k}</p>
      <p className="text-sm font-semibold text-gray-900">{v || '–'}</p>
    </div>
  )
}

function Kpi({ k, v, sub, tone = 'text-gray-900' }: { k: string; v: React.ReactNode; sub?: string; tone?: string }) {
  return (
    <div className="card p-3 lg:p-4">
      <p className="text-[11px] uppercase tracking-wide text-gray-500">{k}</p>
      <p className={`text-2xl font-bold mt-0.5 ${tone}`}>{v}</p>
      {sub && <p className="text-[11px] text-gray-500">{sub}</p>}
    </div>
  )
}

function TablaDefectos({ titulo, filas, total, tone }: {
  titulo: string; filas: ReturnType<typeof defectosDetalle>; total: { n: number; pct: number }; tone: string
}) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className={tone}>
          <th className="text-left px-2 py-1.5 font-semibold">{titulo}</th>
          <th className="px-2 py-1.5 font-semibold w-12">(u)</th>
          <th className="px-2 py-1.5 font-semibold w-16">%</th>
          <th className="px-2 py-1.5 font-semibold w-14">Clasif.</th>
        </tr>
      </thead>
      <tbody>
        {filas.length === 0 && <tr><td colSpan={4} className="px-2 py-2 text-gray-400">Sin defectos registrados</td></tr>}
        {filas.map((d) => (
          <tr key={d.key} className="border-b border-gray-100">
            <td className="px-2 py-1.5">{d.label}</td>
            <td className="px-2 py-1.5 text-center">{d.n}</td>
            <td className="px-2 py-1.5 text-center">{d.pct.toFixed(1)}%</td>
            <td className="px-2 py-1.5 text-center"><span className={`badge ${clasifColor(d.clasif)}`}>{d.clasif}</span></td>
          </tr>
        ))}
        <tr className="font-semibold bg-gray-50">
          <td className="px-2 py-1.5">Total</td>
          <td className="px-2 py-1.5 text-center">{total.n}</td>
          <td className="px-2 py-1.5 text-center">{total.pct.toFixed(1)}%</td>
          <td />
        </tr>
      </tbody>
    </table>
  )
}

export default function InformeCarozo({ m }: { m: CarozoInforme }) {
  const r = resumenCarozo(m)
  const frases = frasesCarozo(r)
  const mad = MADUREZ_INFO[r.madurez]
  const cal = CALIDAD_INFO[r.calidad]
  const fotos = toFotos(m.fotos)
  const llegada = toFlags(m.llegada)
  const tipo = TIPOS_CAROZO.find((t) => t.value === m.tipo)?.label ?? m.tipo
  const fecha = new Date(m.fecha).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' })
  const n = r.norma
  const tono = (v: number | null, min?: number | null, max?: number | null) =>
    v === null || min == null ? 'text-gray-900' : v < min ? 'text-red-600' : max != null && v > max ? 'text-sky-700' : 'text-green-700'
  const celda = (k: string, v: number | null | undefined) => {
    if (v == null || !n) return ''
    if (k === 'mejilla1' || k === 'mejilla2') return v < n.firmezaMin ? 'bg-red-50 text-red-700' : v > n.firmezaMax ? 'bg-sky-50 text-sky-800' : ''
    if ((k === 'hombro1' || k === 'hombro2') && n.sensibleMin !== null) return v < n.sensibleMin ? 'bg-red-50 text-red-700' : ''
    if (k === 'brix') return v < n.brixMin ? 'bg-amber-50 text-amber-800' : ''
    return ''
  }
  const camposMatriz = ['brix', ...ZONAS.map((z) => z.key)] as const
  const promZona = (k: string) => (k === 'brix' ? r.brix : r.zonas[k as keyof typeof r.zonas]?.prom ?? null)

  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-primary-600 font-semibold">{tipo} · {r.grupo.label}</p>
            <h2 className="text-xl font-bold text-gray-900">{m.variedad} · {m.productor || m.predio?.nombre || 'Sin productor'}</h2>
          </div>
          <span className="badge bg-primary-50 text-primary-700">Muestreo #{m.id}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Dato k="Fecha" v={fecha} />
          <Dato k="Predio" v={m.predio ? `${m.predio.nombre} (CSG ${m.predio.csg})` : null} />
          <Dato k="Cuartel" v={m.cuartel} />
          <Dato k="Lote / guía" v={[m.lote, m.guia].filter(Boolean).join(' / ')} />
          <Dato k="Envases / kilos" v={[m.nEnvases, m.kilos ? `${m.kilos.toLocaleString('es-CL')} kg` : null].filter(Boolean).join(' · ')} />
          <Dato k="Muestra" v={`${m.tamanoMuestra} frutos`} />
          <Dato k="T° pulpa" v={m.tempPulpa !== null ? `${m.tempPulpa} °C` : null} />
          <Dato k="Inspector" v={`${m.tecnico.nombre} ${m.tecnico.apellido}`} />
          <Dato k="GPS" v={m.latitud ? <a className="text-primary-700 underline" href={`https://maps.google.com/?q=${m.latitud},${m.longitud}`} target="_blank">Ver mapa</a> : null} />
        </div>
      </div>

      <div className={`card border ${mad.fondo}`}>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className={`px-4 py-2 rounded-lg text-lg font-bold ${mad.badge}`}>{mad.titulo}</span>
          <span className={`px-4 py-2 rounded-lg text-lg font-bold ${cal.badge}`}>{cal.titulo}</span>
        </div>
        <p className="text-sm text-gray-700 mb-3">
          {r.motivosMadurez.length ? `Madurez: ${r.motivosMadurez.join(' y ')}. ` : `${mad.detalle}. `}
          {r.motivosCalidad.length ? `Calidad: ${r.motivosCalidad.join(' y ')}.` : ''}
        </p>
        <ul className="space-y-1.5">
          {frases.map((f, i) => <li key={i} className="text-sm text-gray-800 flex gap-2"><span className="text-gray-400">•</span><span>{f}</span></li>)}
        </ul>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Kpi k="Firmeza mejillas" v={r.mejillas !== null ? `${r.mejillas} lb` : '–'} tone={tono(r.mejillas, n?.firmezaMin, n?.firmezaMax)}
          sub={n ? `Norma ${n.firmezaUnica ? `${n.firmezaMin + 1} ±1` : `${n.firmezaMin}–${n.firmezaMax}`} lb` : undefined} />
        <Kpi k="Hombro" v={r.sensible !== null ? `${r.sensible} lb` : '–'} tone={tono(r.sensible, n?.sensibleMin)}
          sub={n?.sensibleMin != null ? `Mín. ${n.sensibleMin} lb` : undefined} />
        <Kpi k="°Brix" v={r.brix ?? '–'} tone={tono(r.brix, n?.brixMin)} sub={n ? `Mín. ${n.brixMin}` : undefined} />
        <Kpi k="Exportable" v={`${r.pctExportable}%`} tone="text-primary-700" sub="estimado" />
        <Kpi k="Bajo calibre de corte" v={`${r.pctBajoCorte}%`} sub={r.corte ? `Corte ${r.corte}` : 'Pre-calibre'} />
        <Kpi k="Total daños" v={`${r.pctDanos}%`} sub={`Cal. ${r.pctCalidad}% · Cond. ${r.pctCondicion}%`} />
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900">Cumplimiento de norma</h3>
        <p className="text-xs text-gray-500 mb-3">{n ? `Normas de carozos Disfrutafruit 2025-2026 y Garcés Fruit 2023-2024 · ${n.variedad}` : 'Variedad sin parámetros en la norma: solo se evalúan defectos.'}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-600">
                <th className="text-left px-2 py-1.5">Parámetro</th>
                <th className="text-left px-2 py-1.5">Norma</th>
                <th className="text-left px-2 py-1.5">Medido</th>
                <th className="px-2 py-1.5 w-20">Cumple</th>
              </tr>
            </thead>
            <tbody>
              {r.cumplimiento.map((c) => (
                <tr key={c.parametro} className="border-b border-gray-100">
                  <td className="px-2 py-1.5">{c.parametro}</td>
                  <td className="px-2 py-1.5 text-gray-600">{c.norma}</td>
                  <td className="px-2 py-1.5 font-medium">{c.medido}</td>
                  <td className="px-2 py-1.5 text-center">
                    {c.cumple === null ? <span className="text-gray-400">–</span>
                      : c.cumple ? <span className="badge bg-green-100 text-green-800">Sí</span>
                        : <span className="badge bg-red-100 text-red-800">No</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {r.frutos.length > 0 && (
        <div className="card">
          <h3 className="font-semibold text-gray-900">Matriz de madurez</h3>
          <p className="text-xs text-gray-500 mb-2">
            Firmeza promedio por zona (lb), {r.frutos.length} frutos.
            {n && <> Franja verde: rango de mejillas de la norma; línea roja: mínimo del hombro.</>}
          </p>
          <FirmezaZonas
            data={ZONAS.map((z) => ({
              label: z.label, ...r.zonas[z.key],
              tipo: z.key.startsWith('mejilla') ? 'mejilla' as const : z.key.startsWith('hombro') ? 'hombro' as const : 'otra' as const,
            }))}
            firmezaMin={n?.firmezaMin} firmezaMax={n?.firmezaMax} sensibleMin={n?.sensibleMin}
          />
          <div className="overflow-x-auto mt-3">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-600">
                  <th className="px-2 py-1.5 text-left">#</th>
                  <th className="px-2 py-1.5 text-right">°Brix</th>
                  {ZONAS.map((z) => <th key={z.key} className="px-2 py-1.5 text-right">{z.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {r.frutos.map((f, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="px-2 py-1 text-gray-500">{i + 1}</td>
                    {camposMatriz.map((k) => <td key={k} className={`px-2 py-1 text-right ${celda(k, f[k])}`}>{f[k] ?? '–'}</td>)}
                  </tr>
                ))}
                <tr className="font-semibold bg-gray-50">
                  <td className="px-2 py-1">PROM</td>
                  {camposMatriz.map((k) => <td key={k} className={`px-2 py-1 text-right ${celda(k, promZona(k))}`}>{promZona(k) ?? '–'}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">Rojo: bajo el mínimo (sobremaduro) · celeste: sobre el máximo (inmaduro) · ámbar: °Brix bajo el mínimo.</p>
        </div>
      )}

      {(r.calibreTotal > 0 || r.fondoTotal > 0 || r.cubTotal > 0) && (
        <div className="grid lg:grid-cols-2 gap-4">
          {r.calibreTotal > 0 && (
            <div className="card">
              <h3 className="font-semibold text-gray-900">Distribución de calibres</h3>
              <p className="text-xs text-gray-500 mb-2">
                % sobre {r.calibreTotal} frutos · moda {r.calibreModal} · en gris bajo el corte{r.corte ? ` (${r.corte})` : ''}: {r.pctBajoCorte}%
                {m.medidas.length > 0 && ` · ${r.escala.unidad === 'g' ? 'peso' : 'diámetro'} medio ${Math.round(m.medidas.reduce((a, b) => a + b, 0) / m.medidas.length)} ${r.escala.unidad}`}
              </p>
              <CurvaCalibreCarozo data={r.curva} bajoCorte={r.bajoCorteKeys} />
            </div>
          )}
          {(r.fondoTotal > 0 || r.cubTotal > 0) && (
            <div className="card">
              <h3 className="font-semibold text-gray-900">Color</h3>
              <div className="grid sm:grid-cols-2 gap-2">
                {r.fondoTotal > 0 && (
                  <div>
                    <p className="text-xs text-gray-500">Color de fondo · {n ? `${r.pctFondoCumple}% cumple ${FONDO_LABEL[n.fondo] ?? n.fondo}` : `${r.fondoTotal} frutos`}</p>
                    <DistribucionColor data={r.fondoDist} />
                  </div>
                )}
                {r.cubTotal > 0 && (
                  <div>
                    <p className="text-xs text-gray-500">Cubrimiento · {r.pctCubCumple}% sobre {n?.cubrimientoMin ?? 50}%</p>
                    <DistribucionColor data={r.cubDist} />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="font-semibold text-blue-900 mb-2">Defectos de calidad <span className="text-xs font-normal text-gray-500">(tolerancia {TOL.calidadTotal}%)</span></h3>
          <BarrasDefectos data={r.detalleCalidad} color="#2563eb" />
          <div className="mt-3"><TablaDefectos titulo="Parámetro" filas={r.detalleCalidad} total={{ n: r.calidadN, pct: r.pctCalidad }} tone="bg-blue-50 text-blue-900" /></div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-amber-900 mb-2">Defectos de condición <span className="text-xs font-normal text-gray-500">(tolerancia {TOL.condicionTotal}%)</span></h3>
          <BarrasDefectos data={r.detalleCondicion} color="#d97706" />
          <div className="mt-3"><TablaDefectos titulo="Parámetro" filas={r.detalleCondicion} total={{ n: r.condicionN, pct: r.pctCondicion }} tone="bg-amber-50 text-amber-900" /></div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className={`card ${r.hayCriticos ? 'border-red-300 bg-red-50' : ''}`}>
          <h3 className="font-semibold text-red-900 mb-2">Defectos críticos</h3>
          <ul className="text-sm space-y-1">
            {CRITICOS.map((c) => (
              <li key={c.key} className="flex justify-between"><span>{c.label}</span><b className={r.criticos[c.key] ? 'text-red-700' : 'text-green-700'}>{r.criticos[c.key] ? 'Sí' : 'No'}</b></li>
            ))}
          </ul>
        </div>
        {m.tipo !== 'PRECOSECHA' && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-2">Calidad de llegada</h3>
            <ul className="text-sm space-y-1">
              {LLEGADA.map((c) => (
                <li key={c.key} className="flex justify-between"><span>{c.label}</span><b className={llegada[c.key] ? 'text-red-700' : 'text-green-700'}>{llegada[c.key] ? 'Sí' : 'No'}</b></li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {(fotos.length > 0 || m.observaciones) && (
        <div className="card">
          {m.observaciones && (
            <div className="mb-4">
              <h3 className="font-semibold text-gray-900 mb-1">Observaciones</h3>
              <p className="text-sm text-gray-700 whitespace-pre-line">{m.observaciones}</p>
            </div>
          )}
          {fotos.length > 0 && (
            <>
              <h3 className="font-semibold text-gray-900 mb-2">Registro fotográfico</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {fotos.map((f, i) => (
                  <figure key={i} className="border border-gray-200 rounded-lg overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.src} alt={f.nota || `Foto ${i + 1}`} className="w-full h-48 object-cover" />
                    <figcaption className="text-xs text-gray-600 px-2 py-1.5">#{i + 1} {f.nota}</figcaption>
                  </figure>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <p className="text-[11px] text-gray-400">
        Porcentajes en base a la muestra tomada. Madurez según firmeza de mejillas, hombro y color de fondo de la norma. Tolerancias: calidad {TOL.calidadTotal}% (Disfrutafruit) y condición {TOL.condicionTotal}% (Garcés Fruit). Lote objetable (Garcés Fruit 2.4): defectos críticos, pudrición &gt; {TOL.objecion.pudricion}%, condición &gt; {TOL.objecion.condicion}%, exportable &lt; {TOL.objecion.exportable}%, fondo verde &gt; {TOL.objecion.fondoVerde}%, o mejillas {TOL.objecion.firmezaSobre} lb sobre / {TOL.objecion.firmezaBajo} lb bajo el rango. Exportable = 100% − daños − fruta bajo el calibre de corte.
      </p>
    </div>
  )
}
