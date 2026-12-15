'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList, Cell, ReferenceLine, ReferenceArea,
  ComposedChart, Line, Legend,
} from 'recharts'

const pctFmt = (v: unknown) => `${Number(v).toFixed(1)}%`

// Curva de calibres: barras en % con los calibres bajo el corte de cosecha en gris.
export function CurvaCalibreCarozo({ data, bajoCorte, height = 240 }: {
  data: { key: string; label: string; pct: number; n: number }[]
  bajoCorte: string[]
  height?: number
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 20, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} />
        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
        <Tooltip formatter={(v, _n, p) => [`${pctFmt(v)} (${p?.payload?.n} frutos)`, bajoCorte.includes(p?.payload?.key) ? 'Bajo calibre de corte' : 'Calibre']}
          contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Bar dataKey="pct" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((d) => <Cell key={d.key} fill={bajoCorte.includes(d.key) ? '#9ca3af' : '#c2410c'} />)}
          <LabelList dataKey="pct" position="top" formatter={(v: unknown) => (Number(v) ? `${v}%` : '')} style={{ fontSize: 9, fill: '#374151' }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// Firmeza promedio por zona (lb) y °Brix, con el rango de la norma marcado.
export function FirmezaZonas({ data, firmezaMin, firmezaMax, sensibleMin, height = 240 }: {
  data: { label: string; prom: number | null; min: number | null; max: number | null; tipo: 'mejilla' | 'hombro' | 'otra' }[]
  firmezaMin?: number | null
  firmezaMax?: number | null
  sensibleMin?: number | null
  height?: number
}) {
  const rows = data.map((d) => ({ ...d, valor: d.prom ?? 0 }))
  const color = (d: (typeof rows)[number]) => {
    if (d.prom === null) return '#e5e7eb'
    if (d.tipo === 'mejilla' && firmezaMin != null && firmezaMax != null) return d.prom < firmezaMin ? '#dc2626' : d.prom > firmezaMax ? '#0284c7' : '#16a34a'
    if (d.tipo === 'hombro' && sensibleMin != null) return d.prom < sensibleMin ? '#dc2626' : '#16a34a'
    return '#6b7280'
  }
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={rows} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} />
        <YAxis tick={{ fontSize: 11 }} />
        {firmezaMin != null && firmezaMax != null && (
          <ReferenceArea y1={firmezaMin} y2={firmezaMax} fill="#16a34a" fillOpacity={0.08} />
        )}
        {firmezaMin != null && <ReferenceLine y={firmezaMin} stroke="#16a34a" strokeDasharray="4 3" />}
        {firmezaMax != null && <ReferenceLine y={firmezaMax} stroke="#16a34a" strokeDasharray="4 3" />}
        {sensibleMin != null && <ReferenceLine y={sensibleMin} stroke="#dc2626" strokeDasharray="2 3" />}
        <Tooltip
          formatter={(v, _n, p) => [p?.payload?.prom === null ? 'sin datos' : `${v} lb (mín ${p?.payload?.min} · máx ${p?.payload?.max})`, 'Promedio']}
          contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Bar dataKey="valor" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {rows.map((d, i) => <Cell key={i} fill={color(d)} />)}
          <LabelList dataKey="prom" position="top" formatter={(v: unknown) => (v === null || v === undefined ? '' : String(v))} style={{ fontSize: 10, fill: '#374151' }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

// Evolución de la madurez de una variedad en el tiempo (pre-cosecha): firmeza
// de mejillas y °Brix por fecha, con el rango de cosecha de la norma.

export function EvolucionMadurez({ data, firmezaMin, firmezaMax, brixMin }: {
  data: { fecha: string; mejillas: number | null; brix: number | null }[]
  firmezaMin?: number | null
  firmezaMax?: number | null
  brixMin?: number | null
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eee" vertical={false} />
        <XAxis dataKey="fecha" tick={{ fontSize: 10 }} />
        <YAxis yAxisId="lb" tick={{ fontSize: 11 }} />
        <YAxis yAxisId="bx" orientation="right" tick={{ fontSize: 11 }} />
        {firmezaMin != null && firmezaMax != null && <ReferenceArea yAxisId="lb" y1={firmezaMin} y2={firmezaMax} fill="#16a34a" fillOpacity={0.1} />}
        {brixMin != null && <ReferenceLine yAxisId="bx" y={brixMin} stroke="#d97706" strokeDasharray="4 3" />}
        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line yAxisId="lb" type="monotone" dataKey="mejillas" name="Firmeza mejillas (lb)" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
        <Line yAxisId="bx" type="monotone" dataKey="brix" name="°Brix" stroke="#d97706" strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
