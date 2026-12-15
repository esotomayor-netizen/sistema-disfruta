// Informe PDF del muestreo de carozos, generado en el servidor (jsPDF) para
// que funcione también en la app instalada en el celular.
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { FONDO_LABEL } from './carozos-norma'
import {
  CALIDAD_INFO, CRITICOS, LLEGADA, MADUREZ_INFO, TIPOS_CAROZO, TOL, ZONAS, frasesCarozo, resumenCarozo, toFlags, toFotos,
} from './carozos'
import { AMBAR, AZUL, BORDE, CLASIF, GRIS, RGB, VERDE, barras, caja, fmtPct, t, tituloCaja } from './muestreo-pdf'
import type { CarozoInforme } from '@/components/carozos/InformeCarozo'

const VERDE_OK: RGB = [22, 128, 61]
const ROJO: RGB = [220, 38, 38]
const CELESTE: RGB = [2, 132, 199]

// Barras de firmeza por zona (lb) con el rango de la norma.
function barrasFirmeza(doc: jsPDF, x: number, y: number, w: number, h: number, data: { label: string; prom: number | null; color: RGB }[], ref: { min?: number | null; max?: number | null; sens?: number | null }) {
  const valores = [...data.map((d) => d.prom ?? 0), ref.max ?? 0, ref.min ?? 0]
  const max = Math.max(5, Math.ceil(Math.max(...valores) / 5) * 5 + 5)
  const ejeX = 8
  const plotX = x + ejeX
  const plotW = w - ejeX
  const plotH = h - 8
  const base = y + plotH
  const yv = (v: number) => base - (plotH * v) / max
  doc.setFontSize(6.5)
  doc.setTextColor(...GRIS)
  doc.setDrawColor(...BORDE)
  doc.setLineWidth(0.2)
  for (let v = 0; v <= max; v += 5) {
    doc.line(plotX, yv(v), plotX + plotW, yv(v))
    doc.text(String(v), plotX - 1.5, yv(v) + 1, { align: 'right' })
  }
  if (ref.min != null && ref.max != null) {
    doc.setFillColor(220, 252, 231)
    doc.rect(plotX, yv(ref.max), plotW, yv(ref.min) - yv(ref.max), 'F')
  }
  const slot = plotW / data.length
  const bw = slot * 0.55
  data.forEach((d, i) => {
    const cx = plotX + slot * i + slot / 2
    if (d.prom !== null) {
      doc.setFillColor(...d.color)
      doc.rect(cx - bw / 2, yv(d.prom), bw, base - yv(d.prom), 'F')
      doc.setTextColor(55, 65, 81)
      doc.setFontSize(7)
      doc.text(String(d.prom), cx, yv(d.prom) - 1.2, { align: 'center' })
    }
    doc.setTextColor(...GRIS)
    doc.setFontSize(6.5)
    doc.text(t(d.label), cx, base + 3.5, { align: 'center' })
  })
  if (ref.sens != null) {
    doc.setDrawColor(...ROJO)
    doc.setLineWidth(0.4)
    doc.setLineDashPattern([1.2, 1], 0)
    doc.line(plotX, yv(ref.sens), plotX + plotW, yv(ref.sens))
    doc.setLineDashPattern([], 0)
  }
}

export function generarPdfCarozo(m: CarozoInforme) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = doc.internal.pageSize.getWidth()
  const H = doc.internal.pageSize.getHeight()
  const M = 12
  const CW = W - M * 2
  const half = (CW - 4) / 2
  const cx2 = M + half + 4

  const r = resumenCarozo(m)
  const n = r.norma
  const mad = MADUREZ_INFO[r.madurez]
  const cal = CALIDAD_INFO[r.calidad]
  const fotos = toFotos(m.fotos)
  const llegada = toFlags(m.llegada)
  const tipo = TIPOS_CAROZO.find((x) => x.value === m.tipo)?.label ?? m.tipo
  const fecha = new Date(m.fecha).toLocaleString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'short', timeStyle: 'short' })
  const emitido = new Date().toLocaleDateString('es-CL', { timeZone: 'America/Santiago', day: '2-digit', month: 'long', year: 'numeric' })
  const nuevaPagina = (alto: number, y: number) => (y + alto > H - 15 ? (doc.addPage(), M) : y)

  // ── Encabezado ──────────────────────────────────────────────────────────
  doc.setFillColor(...VERDE)
  doc.rect(0, 0, W, 22, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.text(t(`Informe de Muestreo de Calidad · ${r.grupo.label}`), M, 10)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(t('Exportadora Disfruta S.A. — Normas de carozos Disfrutafruit 2025-2026 y Garcés Fruit 2023-2024'), M, 16)
  doc.text(t(`Emitido ${emitido}`), W - M, 16, { align: 'right' })
  doc.text(`Muestreo N° ${m.id}`, W - M, 10, { align: 'right' })

  let y = 30
  doc.setTextColor(...VERDE)
  doc.setFontSize(7.5)
  doc.setFont('helvetica', 'bold')
  doc.text(t(tipo.toUpperCase()), M, y)
  doc.setTextColor(17, 24, 39)
  doc.setFontSize(13)
  doc.text(t(`${m.variedad} · ${m.productor || m.predio?.nombre || 'Sin productor'}`), M, y + 6)
  y += 10

  // ── Resumen: madurez + calidad ──────────────────────────────────────────
  const frases = frasesCarozo(r)
  const motivos = [
    r.motivosMadurez.length ? `Madurez: ${r.motivosMadurez.join('; ')}` : '',
    r.motivosCalidad.length ? `Calidad: ${r.motivosCalidad.join('; ')}` : '',
  ].filter(Boolean)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.3)
  const anchoTexto = CW - 56
  const lineas = [...motivos, ...frases].flatMap((f) => doc.splitTextToSize(t(f), anchoTexto) as string[])
  const alto = Math.max(30, 8 + lineas.length * 4)
  doc.setFillColor(249, 250, 251)
  doc.setDrawColor(...mad.rgb)
  doc.setLineWidth(0.6)
  doc.roundedRect(M, y, CW, alto, 2, 2, 'FD')
  const chip = (texto: string, rgb: RGB, cy: number, ch: number) => {
    doc.setFillColor(...rgb)
    doc.roundedRect(M + 3, cy, 46, ch, 2, 2, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.text(doc.splitTextToSize(t(texto.toUpperCase()), 42) as string[], M + 26, cy + ch / 2 + 1, { align: 'center', baseline: 'middle' })
  }
  const ch = (alto - 9) / 2
  chip(mad.titulo, mad.rgb, y + 3, ch)
  chip(cal.titulo, cal.rgb, y + 6 + ch, ch)
  let ly = y + 6.5
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.3)
  for (const f of [...motivos, ...frases]) {
    const ls = doc.splitTextToSize(t(f), anchoTexto) as string[]
    const esMotivo = motivos.includes(f)
    doc.setTextColor(...(esMotivo ? ROJO : ([31, 41, 55] as RGB)))
    doc.setFillColor(...mad.rgb)
    doc.circle(M + 52, ly - 1.1, 0.7, 'F')
    doc.text(ls, M + 54.5, ly)
    ly += ls.length * 4
  }
  y += alto + 5

  // ── Datos del lote ──────────────────────────────────────────────────────
  const datos: [string, string][] = [
    ['Fecha', fecha], ['Predio', m.predio ? `${m.predio.nombre} (CSG ${m.predio.csg})` : '–'],
    ['Cuartel', m.cuartel || '–'], ['Lote / guía', [m.lote, m.guia].filter(Boolean).join(' / ') || '–'],
    ['Envases / kilos', [m.nEnvases, m.kilos ? `${m.kilos.toLocaleString('es-CL')} kg` : null].filter(Boolean).join(' · ') || '–'],
    ['Muestra', `${m.tamanoMuestra} frutos`], ['T° pulpa', m.tempPulpa !== null ? `${m.tempPulpa} °C` : '–'],
    ['Inspector', `${m.tecnico.nombre} ${m.tecnico.apellido}`],
  ]
  const filas: string[][] = []
  for (let i = 0; i < datos.length; i += 2) filas.push([t(datos[i][0]), t(datos[i][1]), t(datos[i + 1]?.[0] ?? ''), t(datos[i + 1]?.[1] ?? '')])
  autoTable(doc, {
    startY: y, body: filas, theme: 'plain', margin: { left: M, right: M },
    styles: { fontSize: 8, cellPadding: { top: 1.2, bottom: 1.2, left: 2, right: 2 }, textColor: [17, 24, 39] },
    columnStyles: { 0: { textColor: GRIS, fontSize: 7, cellWidth: 26 }, 1: { fontStyle: 'bold', cellWidth: CW / 2 - 26 }, 2: { textColor: GRIS, fontSize: 7, cellWidth: 26 }, 3: { fontStyle: 'bold' } },
    didParseCell: (h) => { h.cell.styles.fillColor = h.row.index % 2 ? [255, 255, 255] : [249, 250, 251] },
  })
  y = (doc as any).lastAutoTable.finalY + 5

  // ── Cumplimiento de norma ───────────────────────────────────────────────
  y = nuevaPagina(30, y)
  tituloCaja(doc, M, y, 'Cumplimiento de norma', n ? `Parámetros de la variedad ${n.variedad}` : 'Variedad sin parámetros en la norma: solo se evalúan defectos')
  autoTable(doc, {
    startY: y + 6,
    head: [['Parámetro', 'Norma', 'Medido', 'Cumple']],
    body: r.cumplimiento.map((c) => [t(c.parametro), t(c.norma), t(c.medido), c.cumple === null ? '–' : c.cumple ? 'Sí' : 'No']),
    theme: 'grid', margin: { left: M, right: M },
    styles: { fontSize: 7.8, cellPadding: 1.5, lineColor: BORDE, lineWidth: 0.2, textColor: [31, 41, 55] },
    headStyles: { fillColor: VERDE, textColor: [255, 255, 255], fontStyle: 'bold' },
    columnStyles: { 3: { halign: 'center', cellWidth: 18 } },
    didParseCell: (h) => {
      if (h.section === 'body' && h.column.index === 3) {
        if (h.cell.raw === 'Sí') { h.cell.styles.fillColor = CLASIF[1].fill; h.cell.styles.textColor = CLASIF[1].text; h.cell.styles.fontStyle = 'bold' }
        if (h.cell.raw === 'No') { h.cell.styles.fillColor = CLASIF[3].fill; h.cell.styles.textColor = CLASIF[3].text; h.cell.styles.fontStyle = 'bold' }
      }
    },
  })
  y = (doc as any).lastAutoTable.finalY + 6

  // ── Matriz de madurez ───────────────────────────────────────────────────
  if (r.frutos.length) {
    y = nuevaPagina(62, y)
    caja(doc, M, y, CW, 58)
    tituloCaja(doc, M + 4, y + 6, 'Firmeza promedio por zona (lb)', `${r.frutos.length} frutos · franja verde: rango de mejillas · línea roja: mínimo del hombro`)
    const colorZona = (k: string, v: number | null): RGB => {
      if (v === null || !n) return [107, 114, 128]
      if (k.startsWith('mejilla')) return v < n.firmezaMin ? ROJO : v > n.firmezaMax ? CELESTE : VERDE_OK
      if (k.startsWith('hombro') && n.sensibleMin !== null) return v < n.sensibleMin ? ROJO : VERDE_OK
      return [107, 114, 128]
    }
    barrasFirmeza(doc, M + 3, y + 14, CW - 7, 41,
      ZONAS.map((z) => ({ label: z.label, prom: r.zonas[z.key].prom, color: colorZona(z.key, r.zonas[z.key].prom) })),
      { min: n?.firmezaMin, max: n?.firmezaMax, sens: n?.sensibleMin })
    y += 63

    const campos = ['brix', ...ZONAS.map((z) => z.key)] as const
    const prom = (k: string) => (k === 'brix' ? r.brix : r.zonas[k as keyof typeof r.zonas].prom)
    const body = r.frutos.map((f, i) => [String(i + 1), ...campos.map((k) => (f[k] ?? '–').toString())])
    body.push(['PROM', ...campos.map((k) => (prom(k) ?? '–').toString())])
    autoTable(doc, {
      startY: y,
      head: [['#', '°Brix', ...ZONAS.map((z) => t(z.label))]],
      body, theme: 'grid', margin: { left: M, right: M },
      styles: { fontSize: 7.3, cellPadding: 1.2, halign: 'right', lineColor: BORDE, lineWidth: 0.2, textColor: [31, 41, 55] },
      headStyles: { fillColor: VERDE, textColor: [255, 255, 255], fontStyle: 'bold', halign: 'right' },
      columnStyles: { 0: { halign: 'left', cellWidth: 12 } },
      didParseCell: (h) => {
        if (h.section !== 'body') return
        if (h.row.index === body.length - 1) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [249, 250, 251] }
        const k = h.column.index > 0 ? campos[h.column.index - 1] : null
        const v = parseFloat(String(h.cell.raw))
        if (!k || !n || !Number.isFinite(v)) return
        const malo = (k.startsWith('mejilla') && (v < n.firmezaMin || v > n.firmezaMax)) || (k.startsWith('hombro') && n.sensibleMin !== null && v < n.sensibleMin) || (k === 'brix' && v < n.brixMin)
        if (malo) { h.cell.styles.textColor = v < (k === 'brix' ? n.brixMin : k.startsWith('hombro') ? (n.sensibleMin ?? 0) : n.firmezaMin) ? ROJO : CELESTE; h.cell.styles.fontStyle = 'bold' }
      },
    })
    y = (doc as any).lastAutoTable.finalY + 6
  }

  // ── Calibres (ancho completo) y color (mitad y mitad) ──────────────────
  if (r.calibreTotal) {
    y = nuevaPagina(64, y)
    caja(doc, M, y, CW, 60)
    tituloCaja(doc, M + 4, y + 6, 'Distribución de calibres', `% sobre ${r.calibreTotal} frutos · gris: bajo el corte${r.corte ? ` (${r.corte})` : ''} ${fmtPct(r.pctBajoCorte)}`)
    barras(doc, M + 3, y + 14, CW - 7, 43, r.curva.map((c) => ({ label: c.label, pct: c.pct, color: r.bajoCorteKeys.includes(c.key) ? '#9ca3af' : '#c2410c' })), {})
    y += 65
  }
  const colores: { titulo: string; sub: string; data: { label: string; pct: number; color?: string }[] }[] = []
  if (r.fondoTotal) colores.push({ titulo: 'Color de fondo', sub: n ? `${fmtPct(r.pctFondoCumple)} cumple ${FONDO_LABEL[n.fondo] ?? n.fondo} (exige ${TOL.fondoCumple}%)` : `${r.fondoTotal} frutos`, data: r.fondoDist.map((d) => ({ label: d.label, pct: d.pct, color: d.color })) })
  if (r.cubTotal) colores.push({ titulo: 'Color de cubrimiento', sub: `${fmtPct(r.pctCubCumple)} sobre ${n?.cubrimientoMin ?? 50}% (exige ${TOL.cubrimientoCumple}%)`, data: r.cubDist.map((d) => ({ label: d.label, pct: d.pct, color: d.color })) })
  if (colores.length) {
    y = nuevaPagina(64, y)
    const ancho = colores.length === 1 ? CW : half
    colores.forEach((p, i) => {
      const x = i === 0 ? M : cx2
      caja(doc, x, y, ancho, 60)
      tituloCaja(doc, x + 4, y + 6, p.titulo, p.sub)
      barras(doc, x + 3, y + 14, ancho - 7, 43, p.data, {})
    })
    y += 65
  }

  // ── Defectos ────────────────────────────────────────────────────────────
  y = nuevaPagina(40, y)
  const tabla = (titulo: string, color: RGB, filas: typeof r.detalleCalidad, total: { n: number; pct: number }, x: number) => {
    const body = filas.map((d) => [t(d.label), String(d.n), fmtPct(d.pct), String(d.clasif)])
    if (!body.length) body.push(['Sin defectos registrados', '', '', ''])
    body.push(['Total', String(total.n), fmtPct(total.pct), ''])
    autoTable(doc, {
      startY: y, head: [[t(titulo), '(u)', '%', 'Clasif.']], body, theme: 'grid',
      margin: { left: x, right: W - x - half }, tableWidth: half,
      styles: { fontSize: 7.5, cellPadding: 1.5, lineColor: BORDE, lineWidth: 0.2, textColor: [31, 41, 55] },
      headStyles: { fillColor: color, textColor: [255, 255, 255], fontStyle: 'bold' },
      columnStyles: { 1: { halign: 'center', cellWidth: 11 }, 2: { halign: 'center', cellWidth: 14 }, 3: { halign: 'center', cellWidth: 13 } },
      didParseCell: (h) => {
        if (h.section !== 'body') return
        if (h.row.index === body.length - 1) { h.cell.styles.fontStyle = 'bold'; h.cell.styles.fillColor = [249, 250, 251] }
        if (h.column.index === 3 && h.cell.raw) {
          const c = Number(h.cell.raw) as 1 | 2 | 3
          if (CLASIF[c]) { h.cell.styles.fillColor = CLASIF[c].fill; h.cell.styles.textColor = CLASIF[c].text; h.cell.styles.fontStyle = 'bold' }
        }
      },
    })
    return { y: (doc as any).lastAutoTable.finalY as number, p: doc.getNumberOfPages() }
  }
  const p0 = doc.getNumberOfPages()
  const a = tabla(`Defectos de calidad (tol. ${TOL.calidadTotal}%)`, AZUL, r.detalleCalidad, { n: r.calidadN, pct: r.pctCalidad }, M)
  doc.setPage(p0)
  const b = tabla(`Defectos de condición (tol. ${TOL.condicionTotal}%)`, AMBAR, r.detalleCondicion, { n: r.condicionN, pct: r.pctCondicion }, cx2)
  doc.setPage(Math.max(a.p, b.p))
  y = (a.p === b.p ? Math.max(a.y, b.y) : a.p > b.p ? a.y : b.y) + 6

  // ── Críticos y llegada ──────────────────────────────────────────────────
  y = nuevaPagina(22, y)
  const lista = (titulo: string, items: { key: string; label: string }[], valores: Record<string, boolean>, x: number) => {
    tituloCaja(doc, x, y, titulo)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    items.forEach((c, i) => {
      doc.setTextColor(55, 65, 81)
      doc.text(t(c.label), x, y + 5 + i * 4.2)
      doc.setTextColor(...(valores[c.key] ? ROJO : VERDE_OK))
      doc.setFont('helvetica', 'bold')
      doc.text(valores[c.key] ? 'Sí' : 'No', x + half - 4, y + 5 + i * 4.2, { align: 'right' })
      doc.setFont('helvetica', 'normal')
    })
  }
  lista('Defectos críticos (sin tolerancia)', CRITICOS, r.criticos, M)
  if (m.tipo !== 'PRECOSECHA') lista('Calidad de llegada', LLEGADA, llegada, cx2)
  y += 5 + Math.max(CRITICOS.length, m.tipo !== 'PRECOSECHA' ? LLEGADA.length : 0) * 4.2 + 5

  // ── Observaciones ───────────────────────────────────────────────────────
  if (m.observaciones) {
    const ls = doc.splitTextToSize(t(m.observaciones), CW) as string[]
    y = nuevaPagina(10 + ls.length * 4, y)
    tituloCaja(doc, M, y, 'Observaciones')
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(55, 65, 81)
    doc.text(ls, M, y + 5.5)
    y += 8 + ls.length * 4
  }

  // ── Fotos ───────────────────────────────────────────────────────────────
  if (fotos.length) {
    const fw = (CW - 6) / 2
    const fh = 62
    y = nuevaPagina(fh + 14, y)
    tituloCaja(doc, M, y, 'Registro fotográfico')
    y += 4
    fotos.forEach((f, i) => {
      const col = i % 2
      if (col === 0 && i > 0) y += fh + 10
      if (col === 0 && y + fh + 8 > H - 15) { doc.addPage(); y = M }
      const x = M + col * (fw + 6)
      doc.setFillColor(243, 244, 246)
      doc.rect(x, y, fw, fh, 'F')
      try {
        const props = doc.getImageProperties(f.src)
        const esc = Math.min(fw / props.width, fh / props.height)
        doc.addImage(f.src, props.fileType, x + (fw - props.width * esc) / 2, y + (fh - props.height * esc) / 2, props.width * esc, props.height * esc, undefined, 'FAST')
      } catch {
        doc.setFontSize(7)
        doc.setTextColor(...GRIS)
        doc.text('Imagen no disponible en PDF', x + fw / 2, y + fh / 2, { align: 'center' })
      }
      doc.setFontSize(7.5)
      doc.setTextColor(55, 65, 81)
      doc.text(doc.splitTextToSize(t(`#${i + 1} ${f.nota ?? ''}`), fw) as string[], x, y + fh + 4)
    })
    y += fh + 12
  }

  // ── Firma ───────────────────────────────────────────────────────────────
  y = nuevaPagina(24, y) + 10
  doc.setDrawColor(156, 163, 175)
  doc.setLineWidth(0.3)
  doc.line(M, y, M + 70, y)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8.5)
  doc.setTextColor(17, 24, 39)
  doc.text(t(`${m.tecnico.nombre} ${m.tecnico.apellido}`), M, y + 4.5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7.5)
  doc.setTextColor(...GRIS)
  doc.text(t(m.tecnico.titulo || 'Inspector de calidad'), M, y + 8.5)

  // ── Pie ─────────────────────────────────────────────────────────────────
  const paginas = doc.getNumberOfPages()
  for (let p = 1; p <= paginas; p++) {
    doc.setPage(p)
    doc.setDrawColor(...BORDE)
    doc.line(M, H - 11, W - M, H - 11)
    doc.setFontSize(6.5)
    doc.setTextColor(...GRIS)
    doc.text(t(`Tolerancias: calidad ${TOL.calidadTotal}%, condición ${TOL.condicionTotal}%. Objetable: críticos, pudrición > ${TOL.objecion.pudricion}%, condición > ${TOL.objecion.condicion}%, exportable < ${TOL.objecion.exportable}%, fondo verde > ${TOL.objecion.fondoVerde}%, firmeza fuera de rango.`), M, H - 7.5)
    doc.text(`DLC Export · Muestreo carozos N° ${m.id} · Página ${p} de ${paginas}`, W - M, H - 4.5, { align: 'right' })
  }
  return doc
}
