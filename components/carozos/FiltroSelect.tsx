'use client'

// Select que navega cambiando un parámetro de la URL y conserva los demás.
export default function FiltroSelect({ nombre, valor, opciones, todos, ruta }: {
  nombre: string
  valor?: string
  opciones: { value: string; label: string }[]
  todos: string
  ruta: string
}) {
  return (
    <select
      className="input w-auto text-sm"
      value={valor ?? ''}
      onChange={(e) => {
        const params = new URLSearchParams(window.location.search)
        if (e.target.value) params.set(nombre, e.target.value)
        else params.delete(nombre)
        window.location.href = `${ruta}${params.toString() ? `?${params.toString()}` : ''}`
      }}
    >
      <option value="">{todos}</option>
      {opciones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}
