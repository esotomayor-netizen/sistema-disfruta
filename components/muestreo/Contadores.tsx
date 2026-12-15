'use client'

// Controles de conteo compartidos por los formularios de muestreo en terreno:
// botones grandes − / + pensados para usar con el pulgar en el huerto.

export function Contador({ label, sub, value, onChange, swatch, destacado }: {
  label: string
  sub?: string
  value: number
  onChange: (n: number) => void
  swatch?: string
  destacado?: boolean
}) {
  return (
    <div className={`flex items-center gap-2 py-1.5 ${destacado ? 'bg-amber-50 -mx-2 px-2 rounded-lg' : ''}`}>
      <div className="flex-1 min-w-0 flex items-center gap-2">
        {swatch && <span className="w-4 h-4 rounded-full flex-shrink-0 border border-black/10" style={{ background: swatch }} />}
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-800 leading-tight">{label}</p>
          {sub && <p className="text-[11px] text-gray-400">{sub}</p>}
        </div>
      </div>
      <button type="button" onClick={() => onChange(Math.max(0, value - 1))}
        className="w-10 h-10 rounded-lg border border-gray-300 text-lg font-bold text-gray-600 active:bg-gray-100">−</button>
      <input type="number" inputMode="numeric" min={0} value={value || ''} placeholder="0"
        onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0))}
        className="w-14 h-10 text-center border border-gray-300 rounded-lg text-sm font-semibold" />
      <button type="button" onClick={() => onChange(value + 1)}
        className="w-12 h-10 rounded-lg bg-primary-600 text-white text-lg font-bold active:bg-primary-700">+</button>
    </div>
  )
}

export function Progreso({ total, muestra, etiqueta }: { total: number; muestra: number; etiqueta: string }) {
  const ok = total === muestra
  const p = muestra ? Math.min(100, (total / muestra) * 100) : 0
  return (
    <div className="mb-2">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-500">{etiqueta}</span>
        <span className={ok ? 'text-green-700 font-semibold' : total > muestra ? 'text-red-600 font-semibold' : 'text-gray-600'}>
          {total} / {muestra} frutos {ok ? '✓' : total > muestra ? '(excede la muestra)' : ''}
        </span>
      </div>
      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${ok ? 'bg-green-600' : total > muestra ? 'bg-red-500' : 'bg-primary-500'}`} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}
