import { type Session, shift, signals, loadOf } from './evolution.ts'
import { repTarget, today } from './model.ts'

// Local instance-based regression (k nearest neighbours). One observation per
// day, comparing peak load, completed reps per set and set count against RPE.
export function progression(points: Session[], day = today()) {
  const { discomfort, difficult } = signals(points, day)
  if (discomfort)
    return { reason: 'Há relato de desconforto. Converse com o aluno antes de alterar a carga.' }
  if (difficult) return { reason: 'Dificuldade recorrente. Revise a execução e o esforço com o aluno.' }
  const samples = points.filter((p) => p.date <= day && p.date >= shift(day, -55))
  const latest = samples[0]
  if (!latest || latest.date < shift(day, -13))
    return { reason: 'Aguarde uma sessão recente antes de avaliar a carga.' }
  if (latest.partial)
    return { reason: 'Registro parcial. Revise a ficha com o aluno antes de alterar a carga.' }
  if (latest.advanced)
    return {
      reason: 'Esta sessão usa uma técnica de intensidade. Revise as cargas e as pausas com o aluno.',
    }
  const usable = (p: Session) =>
    !p.advanced &&
    p.load > 0 &&
    !p.discomfort &&
    p.sets.every((s) => repTarget(s.reps) && s.actualReps && s.feedback?.rpe && loadOf(s.load) === p.load)
  const last = samples.slice(0, 2)
  if (
    last.some((p) => !usable(p) || p.hard || p.rpe > 7 || !p.achieved || p.load !== latest.load) ||
    last.length < 2 ||
    last[0].date === last[1].date
  )
    return {
      reason:
        'Para avaliar um aumento, complete a meta em dois dias diferentes com a mesma carga e RPE até 7 em todas as séries.',
    }
  const seen = new Set<string>()
  const history = samples.filter((p) => {
    if (seen.has(p.date) || !usable(p)) return false
    seen.add(p.date)
    return true
  })
  if (history.length < 4)
    return {
      reason:
        'Registre carga, repetições e RPE em todas as séries de pelo menos quatro dias nas últimas oito semanas.',
    }
  const proposed = Math.floor(latest.load * 102.5 + 1e-8) / 100
  if (proposed <= latest.load || proposed > 9999.99)
    return { reason: 'Sem incremento disponível para esta carga.' }
  const mean = (p: Session) => p.reps / p.sets.length
  const neighbors = history
    .map((p) => {
      const distance = Math.hypot(
        (p.load - proposed) / proposed,
        (mean(p) - mean(latest)) / mean(latest),
        (p.sets.length - latest.sets.length) / latest.sets.length,
      )
      return { distance, weight: 1 / (0.05 + distance), rpe: p.rpe }
    })
    .filter((n) => n.distance <= 0.35)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 4)
  if (neighbors.length < 4)
    return { reason: 'Ainda faltam quatro sessões com carga, repetições e séries comparáveis.' }
  const estimate =
    neighbors.reduce((v, n) => v + n.rpe * n.weight, 0) / neighbors.reduce((v, n) => v + n.weight, 0)
  if (estimate > 7)
    return { reason: 'O esforço estimado ficou acima de 7. Revise o treino antes de progredir.' }
  return {
    load: proposed,
    estimate: Math.round(estimate * 10) / 10,
    reason:
      'As duas últimas sessões atingiram a meta com RPE até 7. Confira a técnica e o incremento disponível antes de decidir.',
  }
}
