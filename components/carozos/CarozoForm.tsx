'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { compressImageFile } from '@/lib/image'
import { VARIEDADES_POR_CULTIVO } from '@/lib/constants'
import {
  CALIBRES, CUBRIMIENTOS, FONDOS, FONDO_LABEL, GRUPOS, GrupoCarozo, VARIEDADES_NORMA, calibrePorMedida, grupoInfo, parametrosVariedad,
} from '@/lib/carozos-norma'
import {
  CRITICOS, Conteos, DEFECTOS_CALIDAD, DEFECTOS_CONDICION, Defecto, Foto, FrutoMadurez, LLEGADA, MADUREZ_INFO, TIPOS_CAROZO, ZONAS,
  ZonaKey, muestraAutomatica, resumenCarozo, suma,
} from '@/lib/carozos'
import { encolar, esErrorDeRed, nuevoClienteId } from '@/lib/cola-muestreos'
import { Contador, Progreso } from '@/components/muestreo/Contadores'
import { BarraApilada } from '@/components/muestreo/MuestreoCharts'
import { CurvaCalibreCarozo } from './CarozoCharts'

interface Predio {
  id: number
  nombre: string
  activa: boolean
  empresa?: { razonSocial: string }
  cultivos?: { cultivo: string; variedades: string | null }[]
}

export interface CarozoFormData {
  tipo: string
  fecha: string
  grupo: GrupoCarozo
  variedad: string
  predioId: string
  productor: string
  cuartel: string
  lote: string
  guia: string
  nEnvases: string
  kilos: string
  tamanoMuestra: string
  tempPulpa: string
  calibres: Conteos
  medidas: number[]
  colorFondo: Conteos
  colorCubrimiento: Conteos
  madurez: FrutoMadurez[]
  defectosCalidad: Conteos
  defectosCondicion: Conteos
  criticos: Record<string, boolean>
  llegada: Record<string, boolean>
  fotos: Foto[]
  observaciones: string
  latitud: string
  longitud: string
  clienteId?: string
}

const DRAFT_KEY = 'carozo-borrador'
const CAMPOS_FRUTO: (ZonaKey | 'brix')[] = ['mejilla1', 'mejilla2', 'hombro1', 'hombro2', 'punta', 'quilla', 'brix']

function ahoraLocal() {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export function carozoVacio(): CarozoFormData {
  return {
    tipo: 'PRECOSECHA', fecha: ahoraLocal(), grupo: 'NECTARIN_BLANCO', variedad: '', predioId: '', productor: '', cuartel: '',
    lote: '', guia: '', nEnvases: '', kilos: '', tamanoMuestra: '', tempPulpa: '',
    calibres: {}, medidas: [], colorFondo: {}, colorCubrimiento: {}, madurez: [], defectosCalidad: {}, defectosCondicion: {},
    criticos: {}, llegada: {}, fotos: [], observaciones: '', latitud: '', longitud: '',
  }
}

type SeccionConteo = 'calibres' | 'colorFondo' | 'colorCubrimiento' | 'defectosCalidad' | 'defectosCondicion'

const CULTIVO_POR_ESPECIE: Record<string, string> = { NECTARIN: 'Nectarin', DURAZNO: 'Durazno', CIRUELA: 'Ciruela' }

export default function CarozoForm({ inicial, muestreoId }: { inicial?: CarozoFormData; muestreoId?: number }) {
  const router = useRouter()
  const [form, setForm] = useState<CarozoFormData>(inicial ?? carozoVacio())
  const [predios, setPredios] = useState<Predio[]>([])
  const [fruto, setFruto] = useState<Record<string, string>>({})
  const [medidaInput, setMedidaInput] = useState('')
  const [ultimaMedida, setUltimaMedida] = useState('')
  const [masDefectos, setMasDefectos] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [mensajeOk, setMensajeOk] = useState('')
  const [gps, setGps] = useState('')
  const [borrador, setBorrador] = useState(false)
  const [procesandoFotos, setProcesandoFotos] = useState(false)
  const fotoRef = useRef<HTMLInputElement>(null)
  const galeriaRef = useRef<HTMLInputElement>(null)
  const frutoRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const esNuevo = !muestreoId

  useEffect(() => {
    fetch('/api/predios').then((r) => r.json()).then((p: Predio[]) => setPredios(p.filter((x) => x.activa))).catch(() => {})
  }, [])

  // Borrador local (sin fotos): si se cierra la app no se pierde el conteo.
  useEffect(() => {
    if (!esNuevo) return
    try { if (localStorage.getItem(DRAFT_KEY)) setBorrador(true) } catch {}
  }, [esNuevo])
  useEffect(() => {
    if (!esNuevo) return
    const t = setTimeout(() => {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...form, fotos: [] })) } catch {}
    }, 600)
    return () => clearTimeout(t)
  }, [form, esNuevo])
  const recuperarBorrador = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY)
      if (raw) setForm({ ...carozoVacio(), ...JSON.parse(raw) })
    } catch {}
    setBorrador(false)
  }

  const set = <K extends keyof CarozoFormData>(k: K, v: CarozoFormData[K]) => setForm((f) => ({ ...f, [k]: v }))
  const setConteo = (sec: SeccionConteo, key: string, n: number) => setForm((f) => ({ ...f, [sec]: { ...f[sec], [key]: n } }))

  const g = grupoInfo(form.grupo)
  const escala = CALIBRES[g.calibres]
  const norma = parametrosVariedad(form.variedad, form.grupo)
  const predio = predios.find((p) => String(p.id) === form.predioId)

  // Variedades sugeridas: las de la norma para el grupo y las del predio.
  const variedadesSugeridas = useMemo(() => {
    const deNorma = VARIEDADES_NORMA.filter((v) => v.grupo === form.grupo).map((v) => v.variedad)
    const cultivo = CULTIVO_POR_ESPECIE[g.especie]
    const dePredio = (predio?.cultivos ?? [])
      .filter((c) => c.cultivo === cultivo)
      .flatMap((c) => (c.variedades ?? '').split(','))
      .map((v) => v.trim().toUpperCase())
      .filter(Boolean)
    // La lista general de nectarines incluye variedades de pulpa amarilla, que por ahora no se evalúan.
    const generales = g.especie === 'CIRUELA' ? VARIEDADES_POR_CULTIVO[cultivo] ?? [] : []
    return Array.from(new Set([...dePredio, ...deNorma, ...generales]))
  }, [form.grupo, g.especie, predio])

  const elegirVariedad = (v: string) => {
    const p = parametrosVariedad(v, form.grupo)
    // Si la variedad está en la norma, se ajusta el grupo (escala de calibre y color de fondo).
    setForm((f) => ({ ...f, variedad: v, ...(p && p.grupo !== f.grupo ? { grupo: p.grupo, calibres: {}, colorFondo: {}, medidas: [] } : {}) }))
  }

  const elegirGrupo = (grupo: GrupoCarozo) => {
    if (grupo === form.grupo) return
    const cambiaEscala = grupoInfo(grupo).calibres !== g.calibres || grupoInfo(grupo).fondo !== g.fondo
    if (cambiaEscala && (suma(form.calibres) || suma(form.colorFondo)) && !confirm('Cambiar la especie borra los calibres y el color de fondo ya contados. ¿Continuar?')) return
    setForm((f) => ({ ...f, grupo, ...(cambiaEscala ? { calibres: {}, colorFondo: {}, medidas: [] } : {}) }))
  }

  const elegirPredio = (id: string) => {
    const p = predios.find((x) => String(x.id) === id)
    setForm((f) => ({ ...f, predioId: id, productor: f.productor || p?.empresa?.razonSocial || '' }))
  }

  const muestraAuto = muestraAutomatica(form)
  const muestra = Math.max(1, parseInt(form.tamanoMuestra) || muestraAuto)
  const r = resumenCarozo({ ...form, tamanoMuestra: muestra })

  // ── Matriz de madurez: un fruto a la vez ────────────────────────────────
  const agregarFruto = () => {
    const nuevo: FrutoMadurez = {}
    let alguno = false
    for (const k of CAMPOS_FRUTO) {
      const n = parseFloat((fruto[k] ?? '').replace(',', '.'))
      nuevo[k] = Number.isFinite(n) && n > 0 ? n : null
      if (nuevo[k] !== null) alguno = true
    }
    if (!alguno) return
    setForm((f) => ({ ...f, madurez: [...f.madurez, nuevo] }))
    setFruto({})
    setTimeout(() => frutoRefs.current[CAMPOS_FRUTO[0]]?.focus(), 0)
  }
  const siguienteCampo = (i: number) => {
    const sig = CAMPOS_FRUTO[i + 1]
    if (sig) frutoRefs.current[sig]?.focus()
    else agregarFruto()
  }

  // ── Calibre por peso o diámetro ─────────────────────────────────────────
  const agregarMedida = () => {
    const vals = medidaInput.split(/[\s;]+/).map((v) => parseFloat(v.replace(',', '.'))).filter((v) => v > 0 && v < 1000)
    if (!vals.length) return
    const cal = { ...form.calibres }
    const asignados: string[] = []
    for (const v of vals) {
      const k = calibrePorMedida(g.calibres, v)
      if (!k) continue
      cal[k] = (cal[k] ?? 0) + 1
      asignados.push(`${v} ${escala.unidad} → ${k}`)
    }
    setForm((f) => ({ ...f, calibres: cal, medidas: [...f.medidas, ...vals] }))
    setUltimaMedida(asignados.slice(-3).join(' · '))
    setMedidaInput('')
  }

  const capturarGps = () => {
    if (!navigator.geolocation) { setGps('GPS no disponible'); return }
    setGps('Obteniendo ubicación…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, latitud: pos.coords.latitude.toFixed(6), longitud: pos.coords.longitude.toFixed(6) }))
        setGps(`±${Math.round(pos.coords.accuracy)} m`)
      },
      () => setGps('No se pudo obtener la ubicación'),
      { enableHighAccuracy: true, timeout: 15000 },
    )
  }

  const agregarFotos = async (input: HTMLInputElement) => {
    const files = input.files
    if (!files || !files.length) return
    setProcesandoFotos(true)
    try {
      const nuevas: Foto[] = []
      for (const file of Array.from(files).slice(0, 12 - form.fotos.length)) {
        const src = await compressImageFile(file, 1280, 0.7)
        if (src) nuevas.push({ src, nota: '' })
      }
      setForm((f) => ({ ...f, fotos: [...f.fotos, ...nuevas].slice(0, 12) }))
    } finally {
      setProcesandoFotos(false)
      input.value = ''
    }
  }

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setMensajeOk('')
    if (!form.variedad.trim()) { setError('Indica la variedad.'); return }
    setGuardando(true)
    const clienteId = form.clienteId || (esNuevo ? nuevoClienteId() : undefined)
    if (clienteId && !form.clienteId) setForm((f) => ({ ...f, clienteId }))
    const cuerpo = { ...form, clienteId }

    const guardarEnTelefono = async (motivo: string) => {
      try {
        await encolar({ clienteId: clienteId!, endpoint: '/api/carozos', creado: Date.now(), datos: cuerpo })
      } catch {
        setError('Sin conexión y no se pudo guardar en el teléfono. No cierres esta pantalla e intenta de nuevo con señal.')
        return
      }
      try { localStorage.removeItem(DRAFT_KEY) } catch {}
      setForm(carozoVacio())
      setMensajeOk(`${motivo} El muestreo de ${cuerpo.variedad.toUpperCase()} quedó guardado en este teléfono y se enviará solo cuando haya señal. Ya puedes empezar el siguiente.`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    try {
      if (esNuevo && typeof navigator !== 'undefined' && navigator.onLine === false) {
        await guardarEnTelefono('Sin señal.')
        return
      }
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 25000)
      let res: Response
      try {
        res = await fetch(muestreoId ? `/api/carozos/${muestreoId}` : '/api/carozos', {
          method: muestreoId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cuerpo),
          signal: ctrl.signal,
        })
      } finally {
        clearTimeout(timer)
      }
      const esJson = res.headers.get('content-type')?.includes('application/json')
      if (res.redirected || !esJson || res.status === 401) {
        if (esNuevo) await guardarEnTelefono('La sesión expiró.')
        else setError('La sesión expiró. Inicia sesión de nuevo y vuelve a guardar.')
        return
      }
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        setError(j.error || (res.status === 413 ? 'Las fotos pesan demasiado; quita alguna e intenta de nuevo.' : 'No se pudo guardar.'))
        return
      }
      const { id } = await res.json()
      if (esNuevo) { try { localStorage.removeItem(DRAFT_KEY) } catch {} }
      router.push(`/carozos/${id}`)
      router.refresh()
    } catch (err) {
      if (esNuevo && (esErrorDeRed(err) || (err as Error)?.name === 'AbortError')) await guardarEnTelefono('Sin señal.')
      else setError('Sin conexión. Intenta de nuevo cuando tengas señal.')
    } finally {
      setGuardando(false)
    }
  }

  const seccion = (titulo: string, sub: string, children: React.ReactNode) => (
    <section className="card">
      <h2 className="text-base font-semibold text-gray-900">{titulo}</h2>
      <p className="text-xs text-gray-500 mb-3">{sub}</p>
      {children}
    </section>
  )

  const listaDefectos = (items: Defecto[], sec: 'defectosCalidad' | 'defectosCondicion') =>
    items
      .filter((d) => masDefectos || d.frecuente || (form[sec][d.key] ?? 0) > 0)
      .map((d) => (
        <Contador key={d.key} label={d.label} value={form[sec][d.key] ?? 0} onChange={(n) => setConteo(sec, d.key, n)}
          destacado={d.key === 'PUDRICION' && (form[sec][d.key] ?? 0) > 0} />
      ))

  const valorTono = (v: number | null, min?: number | null, max?: number | null) => {
    if (v === null || min == null) return 'text-gray-900'
    if (v < min) return 'text-red-600'
    if (max != null && v > max) return 'text-sky-700'
    return 'text-green-700'
  }
  const estado = MADUREZ_INFO[r.madurez]
  const ocultos = DEFECTOS_CALIDAD.filter((d) => !d.frecuente).length + DEFECTOS_CONDICION.filter((d) => !d.frecuente).length

  return (
    <form onSubmit={guardar} className="space-y-4 pb-28">
      {mensajeOk && (
        <div className="card bg-green-50 border-green-200 flex items-start gap-3">
          <span className="text-2xl">📥</span>
          <p className="text-sm text-green-900 flex-1">{mensajeOk}</p>
          <button type="button" onClick={() => setMensajeOk('')} className="text-green-800 text-sm">✕</button>
        </div>
      )}
      {borrador && (
        <div className="card bg-amber-50 border-amber-200 flex flex-wrap items-center gap-3">
          <p className="text-sm text-amber-800 flex-1">Hay un muestreo sin guardar en este equipo.</p>
          <button type="button" onClick={recuperarBorrador} className="btn-primary">Recuperar</button>
          <button type="button" onClick={() => { try { localStorage.removeItem(DRAFT_KEY) } catch {}; setBorrador(false) }} className="btn-secondary">Descartar</button>
        </div>
      )}

      {seccion('1. Identificación', 'Especie, variedad y lote', (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="col-span-2">
            <label className="label">Tipo de muestreo</label>
            <select className="input" value={form.tipo} onChange={(e) => set('tipo', e.target.value)}>
              {TIPOS_CAROZO.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Fecha y hora</label>
            <input type="datetime-local" className="input" value={form.fecha} onChange={(e) => set('fecha', e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="label">Especie</label>
            <select className="input" value={form.grupo} onChange={(e) => elegirGrupo(e.target.value as GrupoCarozo)}>
              {GRUPOS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Variedad *</label>
            <input className="input uppercase" list="variedades-carozo" required value={form.variedad}
              onChange={(e) => elegirVariedad(e.target.value)} placeholder="Ej. SWEET GIANT" />
            <datalist id="variedades-carozo">
              {variedadesSugeridas.map((v) => <option key={v} value={v} />)}
            </datalist>
          </div>
          <div className="col-span-2 lg:col-span-4">
            {norma ? (
              <div className="rounded-lg bg-primary-50 border border-primary-100 px-3 py-2 text-xs text-primary-900 grid grid-cols-2 md:grid-cols-6 gap-2">
                <span><b>Firmeza mejillas</b><br />{norma.firmezaUnica ? `${norma.firmezaMin + 1} ±1` : `${norma.firmezaMin}–${norma.firmezaMax}`} lb</span>
                <span><b>Hombro</b><br />{norma.sensibleMin !== null ? `≥ ${norma.sensibleMin} lb` : '—'}</span>
                <span><b>°Brix</b><br />≥ {norma.brixMin}</span>
                <span><b>Color de fondo</b><br />{FONDO_LABEL[norma.fondo] ?? norma.fondo} (90%)</span>
                <span><b>Cubrimiento</b><br />≥ {norma.cubrimientoMin}% (90%)</span>
                <span><b>Calibre de corte</b><br />{norma.corte}</span>
              </div>
            ) : form.variedad.trim() ? (
              <p className="text-xs text-gray-500">Variedad sin parámetros en la norma: se registra igual, sin evaluar madurez contra norma.</p>
            ) : null}
          </div>
          <div className="col-span-2">
            <label className="label">Predio / huerto</label>
            <select className="input" value={form.predioId} onChange={(e) => elegirPredio(e.target.value)}>
              <option value="">— Sin predio registrado —</option>
              {predios.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="label">Productor</label>
            <input className="input" value={form.productor} onChange={(e) => set('productor', e.target.value)} />
          </div>
          <div>
            <label className="label">Cuartel</label>
            <input className="input" value={form.cuartel} onChange={(e) => set('cuartel', e.target.value)} />
          </div>
          <div>
            <label className="label">Lote</label>
            <input className="input" value={form.lote} onChange={(e) => set('lote', e.target.value)} />
          </div>
          <div>
            <label className="label">N° guía</label>
            <input className="input" value={form.guia} onChange={(e) => set('guia', e.target.value)} />
          </div>
          <div>
            <label className="label">N° envases</label>
            <input className="input" value={form.nEnvases} onChange={(e) => set('nEnvases', e.target.value)} placeholder="Ej. 9 bins" />
          </div>
          <div>
            <label className="label">Kilos netos</label>
            <input className="input" inputMode="decimal" value={form.kilos} onChange={(e) => set('kilos', e.target.value)} />
          </div>
          <div>
            <label className="label">Tamaño muestra (frutos)</label>
            <input className="input" inputMode="numeric" value={form.tamanoMuestra} onChange={(e) => set('tamanoMuestra', e.target.value)}
              placeholder={muestraAuto ? `Auto: ${muestraAuto}` : 'Libre'} />
          </div>
          <div>
            <label className="label">T° pulpa (°C)</label>
            <input className="input" inputMode="decimal" value={form.tempPulpa} onChange={(e) => set('tempPulpa', e.target.value)} />
          </div>
          <div className="flex items-end gap-2">
            <button type="button" onClick={capturarGps} className="btn-secondary">📍 GPS</button>
            <span className="text-xs text-gray-500 pb-2">{form.latitud ? `${form.latitud}, ${form.longitud} ${gps}` : gps}</span>
          </div>
        </div>
      ))}

      {seccion('2. Matriz de madurez', 'Firmeza con presionómetro (lb) por zona y °Brix, fruto por fruto. Recomendado: 10 frutos en terreno (recepción: 30).', (
        <div className="space-y-3">
          <div className="rounded-xl border border-primary-200 bg-primary-50/40 p-3">
            <p className="text-sm font-semibold text-primary-900 mb-2">Fruto {form.madurez.length + 1}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {CAMPOS_FRUTO.map((k, i) => (
                <div key={k}>
                  <label className="block text-[11px] text-gray-600 mb-0.5">{k === 'brix' ? '°Brix' : ZONAS.find((z) => z.key === k)?.label}</label>
                  <input
                    ref={(el) => { frutoRefs.current[k] = el }}
                    className="input text-center text-base h-11" inputMode="decimal" enterKeyHint={i === CAMPOS_FRUTO.length - 1 ? 'done' : 'next'}
                    value={fruto[k] ?? ''} onChange={(e) => setFruto((f) => ({ ...f, [k]: e.target.value }))}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); siguienteCampo(i) } }}
                  />
                </div>
              ))}
            </div>
            <button type="button" onClick={agregarFruto} className="btn-primary w-full justify-center mt-3 py-3">✓ Guardar fruto {form.madurez.length + 1}</button>
            <p className="text-[11px] text-gray-500 mt-1">Punta y quilla son opcionales. Con “Siguiente” del teclado pasas al campo que sigue.</p>
          </div>

          {form.madurez.length > 0 && (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-[11px] text-gray-500">Mejillas prom.</p>
                  <p className={`text-lg font-bold ${valorTono(r.mejillas, norma?.firmezaMin, norma?.firmezaMax)}`}>{r.mejillas ?? '–'} lb</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-[11px] text-gray-500">Hombro prom.</p>
                  <p className={`text-lg font-bold ${valorTono(r.sensible, norma?.sensibleMin)}`}>{r.sensible ?? '–'} lb</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-2">
                  <p className="text-[11px] text-gray-500">°Brix prom.</p>
                  <p className={`text-lg font-bold ${valorTono(r.brix, norma?.brixMin)}`}>{r.brix ?? '–'}</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600">
                      <th className="px-1.5 py-1 text-left">#</th>
                      {CAMPOS_FRUTO.map((k) => <th key={k} className="px-1.5 py-1 text-right">{k === 'brix' ? '°Bx' : ZONAS.find((z) => z.key === k)?.corto}</th>)}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {form.madurez.map((f, i) => (
                      <tr key={i} className="border-b border-gray-100">
                        <td className="px-1.5 py-1 text-gray-500">{i + 1}</td>
                        {CAMPOS_FRUTO.map((k) => <td key={k} className="px-1.5 py-1 text-right">{f[k] ?? '–'}</td>)}
                        <td className="px-1 text-right">
                          <button type="button" className="text-red-600 px-1" onClick={() => set('madurez', form.madurez.filter((_, j) => j !== i))}>✕</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ))}

      {seccion('3. Calibres', `Cuenta cada fruto en su calibre, o ingresa ${escala.unidad === 'g' ? 'el peso (g)' : 'el diámetro (mm)'} y se asigna solo`, (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 [&>*]:min-w-0">
          <div>
            <div className="flex gap-2 mb-1">
              <input className="input" inputMode="decimal" value={medidaInput} onChange={(e) => setMedidaInput(e.target.value)}
                placeholder={escala.unidad === 'g' ? 'Peso en g (ej. 185 172)' : 'Diámetro en mm (ej. 38 35)'}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); agregarMedida() } }} />
              <button type="button" onClick={agregarMedida} className="btn-primary">Agregar</button>
            </div>
            {ultimaMedida && <p className="text-xs text-primary-700 mb-2">{ultimaMedida}</p>}
            <Progreso total={suma(form.calibres)} muestra={muestra} etiqueta="Frutos calibrados" />
            {escala.lista.map((c) => (
              <Contador key={c.key} label={c.key === 'PC' ? 'PC (pre-calibre)' : `Calibre ${c.key}`}
                sub={c.min === null ? `< ${c.max} ${escala.unidad}` : c.max === null ? `> ${c.min} ${escala.unidad}` : `${c.min}–${c.max} ${escala.unidad}`}
                value={form.calibres[c.key] ?? 0} onChange={(n) => setConteo('calibres', c.key, n)}
                destacado={r.bajoCorteKeys.includes(c.key) && (form.calibres[c.key] ?? 0) > 0} />
            ))}
          </div>
          <div>
            <CurvaCalibreCarozo data={r.curva} bajoCorte={r.bajoCorteKeys} />
            <p className="text-xs text-gray-500 mt-1">En gris: bajo el calibre de corte{r.corte ? ` (${r.corte})` : ''}. Bajo corte: <b>{r.pctBajoCorte}%</b></p>
          </div>
        </div>
      ))}

      {seccion('4. Color', 'Color de fondo y porcentaje de cubrimiento de cada fruto', (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 [&>*]:min-w-0">
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">Color de fondo</h3>
            {FONDOS[g.fondo].map((c) => (
              <Contador key={c.key} label={c.label} swatch={c.color} value={form.colorFondo[c.key] ?? 0} onChange={(n) => setConteo('colorFondo', c.key, n)} />
            ))}
            <div className="mt-2"><BarraApilada data={r.fondoDist.map((d) => ({ ...d, nombre: d.label }))} /></div>
            {norma && r.fondoTotal > 0 && (
              <p className={`text-xs mt-2 ${r.pctFondoCumple >= 90 ? 'text-green-700' : 'text-red-600'}`}>
                {r.pctFondoCumple}% cumple {FONDO_LABEL[norma.fondo] ?? norma.fondo} (exige 90%)
              </p>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-1">Color de cubrimiento</h3>
            {CUBRIMIENTOS.map((c) => (
              <Contador key={c.key} label={`${c.label} de cubrimiento`} swatch={c.color} value={form.colorCubrimiento[c.key] ?? 0}
                onChange={(n) => setConteo('colorCubrimiento', c.key, n)} />
            ))}
            <div className="mt-2"><BarraApilada data={r.cubDist.map((d) => ({ ...d, nombre: d.label }))} /></div>
            {norma && r.cubTotal > 0 && (
              <p className={`text-xs mt-2 ${r.pctCubCumple >= 90 ? 'text-green-700' : 'text-red-600'}`}>
                {r.pctCubCumple}% sobre {norma.cubrimientoMin}% de cubrimiento (exige 90%)
              </p>
            )}
          </div>
        </div>
      ))}

      {seccion('5. Defectos', 'Registra solo el defecto principal de cada fruto', (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 [&>*]:min-w-0">
            <div>
              <h3 className="text-sm font-semibold text-blue-800 mb-1">Calidad <span className="font-normal text-gray-500">(tolerancia 12%)</span></h3>
              {listaDefectos(DEFECTOS_CALIDAD, 'defectosCalidad')}
              <p className="text-sm mt-2">Total calidad: <b className={r.pctCalidad > 12 ? 'text-red-600' : ''}>{r.pctCalidad}%</b></p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-amber-800 mb-1">Condición <span className="font-normal text-gray-500">(tolerancia 15%)</span></h3>
              {listaDefectos(DEFECTOS_CONDICION, 'defectosCondicion')}
              <p className="text-sm mt-2">Total condición: <b>{r.pctCondicion}%</b></p>
            </div>
          </div>
          <button type="button" onClick={() => setMasDefectos(!masDefectos)} className="btn-secondary w-full justify-center">
            {masDefectos ? 'Mostrar solo los frecuentes' : `Ver todos los defectos (${ocultos} más)`}
          </button>
          <div className="rounded-lg border border-red-200 bg-red-50/50 p-3">
            <h3 className="text-sm font-semibold text-red-800 mb-2">Defectos críticos <span className="font-normal">(sin tolerancia)</span></h3>
            {CRITICOS.map((c) => (
              <label key={c.key} className="flex items-center gap-3 py-1.5 text-sm">
                <input type="checkbox" className="w-5 h-5" checked={!!form.criticos[c.key]}
                  onChange={(e) => set('criticos', { ...form.criticos, [c.key]: e.target.checked })} />
                {c.label}
              </label>
            ))}
          </div>
          {form.tipo !== 'PRECOSECHA' && (
            <div className="rounded-lg border border-gray-200 p-3">
              <h3 className="text-sm font-semibold text-gray-800 mb-2">Calidad de llegada</h3>
              {LLEGADA.map((c) => (
                <label key={c.key} className="flex items-center gap-3 py-1.5 text-sm">
                  <input type="checkbox" className="w-5 h-5" checked={!!form.llegada[c.key]}
                    onChange={(e) => set('llegada', { ...form.llegada, [c.key]: e.target.checked })} />
                  {c.label}
                </label>
              ))}
            </div>
          )}
        </div>
      ))}

      {seccion('6. Fotos y observaciones', 'Hasta 12 fotos; agrega una nota a cada una (ej. "Carozo partido")', (
        <div>
          <input ref={fotoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => agregarFotos(e.currentTarget)} />
          <input ref={galeriaRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => agregarFotos(e.currentTarget)} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fotoRef.current?.click()} className="btn-secondary" disabled={form.fotos.length >= 12 || procesandoFotos}>📷 Tomar foto</button>
            <button type="button" onClick={() => galeriaRef.current?.click()} className="btn-secondary" disabled={form.fotos.length >= 12 || procesandoFotos}>🖼️ Elegir de la galería</button>
            <span className="text-xs text-gray-500">{procesandoFotos ? 'Procesando fotos…' : `${form.fotos.length} / 12`}</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
            {form.fotos.map((f, i) => (
              <div key={i} className="border border-gray-200 rounded-lg overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.src} alt={f.nota || `Foto ${i + 1}`} className="w-full h-32 object-cover" />
                <div className="p-1.5 flex gap-1">
                  <input className="input py-1 text-xs" placeholder="Nota" value={f.nota ?? ''}
                    onChange={(e) => set('fotos', form.fotos.map((x, j) => (j === i ? { ...x, nota: e.target.value } : x)))} />
                  <button type="button" onClick={() => set('fotos', form.fotos.filter((_, j) => j !== i))} className="text-red-600 text-xs px-1">✕</button>
                </div>
              </div>
            ))}
          </div>
          <label className="label mt-4">Observaciones</label>
          <textarea className="input" rows={3} value={form.observaciones} onChange={(e) => set('observaciones', e.target.value)} />
        </div>
      ))}

      {/* Barra inferior fija con el resultado en vivo */}
      <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-30 bg-white border-t border-gray-200 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <span className={`px-2 py-1.5 rounded-lg text-[11px] leading-tight font-bold max-w-[34%] text-center ${estado.badge}`}>{estado.titulo.split(' –')[0]}</span>
          <div className="flex-1 min-w-0 grid grid-cols-2 gap-1 text-center">
            <div className="min-w-0"><p className="text-[10px] text-gray-500 uppercase truncate">Export.</p><p className="text-base font-bold text-primary-700">{r.pctExportable}%</p></div>
            <div className="min-w-0"><p className="text-[10px] text-gray-500 uppercase truncate">Daños</p><p className="text-base font-bold">{r.pctDanos}%</p></div>
          </div>
          <button type="submit" disabled={guardando} className="btn-primary px-4 py-3 disabled:opacity-60 shrink-0">{guardando ? 'Guardando…' : 'Guardar'}</button>
        </div>
        {error && <p className="text-center text-sm text-red-600 pb-2">{error}</p>}
      </div>
    </form>
  )
}
