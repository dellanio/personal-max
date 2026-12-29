import { compileSteps, techniqueFor, describeGroup, reductions } from './techniques'
import { estimate, sites, requiredSites } from './skinfolds'
import { themeColor } from './brand'
import type { Sheet } from './model'
import { comparison, type Assessment } from './assessment'
import { stats, formatDate } from './model'
async function documentBase(sheet: Pick<Sheet, 'trainer' | 'branding'>) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })

  const ink = '#1B2028',
    mute = '#626a77',
    orange = '#e54a13'
  const brand = sheet.branding
  const accent = brand ? themeColor(brand.color, false).text : orange
  let logo: string | undefined
  if (brand?.logo) {
    try {
      const res = await fetch(brand.logo)
      if (res.ok) {
        // jsPDF decodes WebP via JPEG, which discards transparent pixels.
        const bitmap = await createImageBitmap(await res.blob())
        const canvas = document.createElement('canvas')
        canvas.width = bitmap.width
        canvas.height = bitmap.height
        const context = canvas.getContext('2d')
        if (context) {
          context.drawImage(bitmap, 0, 0)
          logo = canvas.toDataURL('image/png')
        }
        bitmap.close()
      }
    } catch {
      /* The text header is usable offline even if the logo has not been cached. */
    }
  }
  function line(t: string, x: number, yy: number, size = 10, bold = false, color = ink) {
    doc
      .setFont('helvetica', bold ? 'bold' : 'normal')
      .setTextColor(color)
      .setFontSize(size)
      .text(t, x, yy)
  }
  function header() {
    doc.setFillColor(brand?.color || '#ff591f').rect(0, 0, 210, 2, 'F')
    let left = 15
    if (logo) {
      try {
        const { width, height } = doc.getImageProperties(logo)
        const factor = Math.min(28 / width, 15 / height)
        doc.addImage(logo, 'PNG', 15, 15 - (height * factor) / 2, width * factor, height * factor, 'logo')
        left += width * factor + 4
      } catch {
        logo = undefined
      }
    }
    doc.setFont('helvetica', 'bold').setFontSize(16)
    const heading = brand?.name || 'PersonalMax'
    line(heading, left, 14, Math.min(16, (16 * (193 - left)) / doc.getTextWidth(heading)), true, accent)
    line(sheet.trainer.name.slice(0, 60), left, 20, 10, true, mute)
  }
  return { doc, header, line, brand, mute, accent }
}
export async function pdf(sheet: Sheet) {
  const { doc, header, line, brand, mute } = await documentBase(sheet)
  const entries = compileSteps(sheet.block).filter((step) => step.set === 1)
  let y = 0
  function newPage() {
    if (y) doc.addPage()
    header()
    y = 34
    for (const l of doc
      .setFont('helvetica', 'bold')
      .setFontSize(18)
      .splitTextToSize(sheet.label + ' - ' + sheet.block.title, 178)) {
      line(l, 15, y, 18, true)
      y += 8
    }
    for (const l of doc.setFontSize(11).splitTextToSize(sheet.student.name, 175)) {
      line(l, 15, y, 11, true)
      y += 6
    }
    line(
      'Semana ' +
        sheet.week +
        '   /   ' +
        sheet.block.rows.length +
        ' exercícios   /   ' +
        stats(sheet.block).sets +
        (sheet.block.techniques?.length ? ' etapas' : ' séries'),
      15,
      y,
      10,
      false,
      mute,
    )
    y += 6
    doc.setFillColor(244, 245, 247).rect(15, y, 180, 10, 'F')
    ;['Exercício', 'Séries', 'Reps', 'Carga (kg)', 'Descanso'].forEach((h, i) =>
      line(h, [18, 92, 108, 144, 171][i], y + 6.4, 9, true, mute),
    )
    y += 18
    if (!brand?.hideCredit) line('Feito com PersonalMax', 15, 287, 9, false, mute)
    line('Pág. ' + doc.getNumberOfPages(), 181, 287, 9, false, mute)
  }
  function writeNote(t: string) {
    if (!t) return
    for (const l of doc.setFont('helvetica', 'normal').setFontSize(10).splitTextToSize(t, 170)) {
      if (y > 272) newPage()
      line(l, 18, y, 10, false, mute)
      y += 5
    }
  }
  newPage()
  sheet.block.rows.forEach((r, i) => {
    const ex = sheet.library.find((e) => e.id === r.exercise)!
    const title = doc
      .setFont('helvetica', 'bold')
      .setFontSize(10)
      .splitTextToSize(i + 1 + '. ' + ex.name, 71)
    const group = techniqueFor(sheet.block, r.id)
    const first = group?.rows[0] === r.id
    const step = entries.find((s) => s.row === r.id)
    const pageBreak = y + title.length * 5 + 8 + (first ? 12 : 0) + (group?.drops ? 10 : 0) > 271
    if (pageBreak) newPage()
    if (group && (first || pageBreak)) {
      const start = i + 1 - group.rows.indexOf(r.id)
      const range = group.drops
        ? 'Exercício ' + start
        : 'Exercícios ' + start + ' a ' + (start + group.rows.length - 1)
      writeNote(range + ' · ' + describeGroup(sheet.block, group))
    }
    ;[r.sets, r.reps, r.load || '-', (group ? step?.rest : r.rest) + ' s'].forEach((v, j) =>
      line(v, [92, 108, 144, 171][j], y, 10),
    )
    for (const l of title) {
      line(l, 18, y, 10, true)
      y += 5
    }
    if (group?.drops) writeNote(reductions(group)!)
    for (const option of r.alternatives ?? []) {
      const e = sheet.library.find((x) => x.id === option.exercise)!
      writeNote(
        'Alternativa ao exercício ' +
          (i + 1) +
          ' · ' +
          e.name +
          ' · ' +
          e.equipment +
          ' · ' +
          r.sets +
          ' × ' +
          option.reps +
          ' · ' +
          (option.load ? option.load + ' kg' : 'Sem carga'),
      )
    }
    writeNote([r.tempo ? 'Cadência ' + r.tempo : '', r.note].filter(Boolean).join(' / '))
    doc.setDrawColor(225, 228, 232).line(15, y, 195, y)
    y += 8
  })
  if (sheet.block.note) {
    if (y > 258) newPage()
    line('Observações do treino', 18, y, 11, true)
    y += 6
    writeNote(sheet.block.note)
  }
  doc.save(sheet.label + ' - ' + sheet.student.name + '.pdf')
}

export async function assessmentPdf(
  profile: Pick<Sheet, 'trainer' | 'branding' | 'student'>,
  current: Assessment,
  previous?: Assessment,
) {
  const { doc, header, line, brand, mute, accent } = await documentBase(profile)
  header()
  line('Avaliação física', 15, 37, 21, true)
  line(formatDate(current.date), 166, 37, 11, true, accent)
  const name = profile.student.name
  doc.setFontSize(13)
  line(name, 15, 47, Math.min(13, (13 * 175) / doc.getTextWidth(name)), true)
  doc.setFillColor(244, 245, 247).rect(15, 56, 180, 12, 'F')
  const positions = [18, 89, 128, 166]
  const headings = [
    'Medida',
    formatDate(current.date),
    previous ? formatDate(previous.date) : '',
    previous ? 'Variação' : '',
  ]
  headings.forEach((v, i) => line(v, positions[i], 63.5, 9, true, i === 1 ? accent : mute))
  let y = 76
  for (const r of comparison(current, previous)) {
    line(r.label, 18, y, 10)
    line(r.current, 89, y, 10, true)
    if (previous) {
      line(r.previous, 128, y, 10, false, mute)
      line(r.delta, 166, y, 10, false, mute)
    }
    doc.setDrawColor(230, 232, 235).line(15, y + 3.5, 195, y + 3.5)
    y += current.protocol ? 7.4 : 9.5
  }
  const protocol = current.protocol
  const calc = protocol && estimate(protocol)
  if (protocol && calc) {
    const keys = requiredSites(protocol.count, protocol.equation)
    const height = protocol.count === 3 ? 35 : 50
    y += 3
    doc.setFillColor(246, 247, 249).roundedRect(15, y, 180, height, 2, 2, 'F')
    line(current.method, 20, y + 8, 11, true, accent)
    line('Soma de ' + calc.sum.toLocaleString('pt-BR') + ' mm', 151, y + 8, 10, true)
    line(
      'Equação ' +
        (protocol.equation === 'F' ? 'feminina' : 'masculina') +
        '   /   ' +
        protocol.age +
        ' anos   /   Densidade de ' +
        calc.density.toFixed(4).replace('.', ',') +
        ' g/cm³',
      20,
      y + 15,
      9,
      false,
      mute,
    )
    for (const [i, k] of keys.entries()) {
      const x = 20 + (i % 4) * 43,
        top = y + 23 + Math.floor(i / 4) * 14
      line(sites[k], x, top, 9, false, mute)
      line(protocol.mm[k]!.toLocaleString('pt-BR') + ' mm', x, top + 6, 10, true)
    }
    y += height + 5
  } else if (current.values.fat && current.method) {
    for (const l of doc
      .setFontSize(9)
      .splitTextToSize('Método de avaliação da gordura corporal · ' + current.method, 174)) {
      line(l, 16, y, 9, false, mute)
      y += 5
    }
  }
  if (current.values.fat && previous?.values.fat && current.method !== previous.method) {
    line(
      'Os métodos de avaliação da gordura corporal diferem entre as datas. Compare com cautela.',
      16,
      y + 2,
      9,
      true,
      mute,
    )
    y += 6
  }
  line(
    'Os indicadores são descritivos e não constituem diagnóstico.' +
      (protocol ? ' Gordura corporal estimada por dobras cutâneas.' : ''),
    16,
    y + 3,
    9,
    false,
    mute,
  )
  if (!brand?.hideCredit) line('Feito com PersonalMax', 15, 286, 9, false, mute)
  line('Uso pessoal', 174, 286, 9, true, mute)
  doc.save('Avaliação - ' + name + ' - ' + current.date + '.pdf')
}
