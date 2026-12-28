import type { Block } from './model.ts'
export const goals = [
  'Hipertrofia',
  'Força',
  'Condicionamento',
  'Cardio',
  'Funcional',
  'Core',
  'Mobilidade',
  'Alongamento',
  'Liberação',
] as const
export const levels = ['Iniciante', 'Intermediário', 'Avançado'] as const
export const equipment = [
  'Barra',
  'Barra fixa',
  'Barra fixa baixa',
  'Paralelas',
  'Halteres',
  'Máquina',
  'Polia',
  'Peso corporal',
  'Banco',
  'Bola medicinal',
  'Bola suíça',
  'Bola de massagem',
  'Caixa',
  'Corda',
  'Corda naval',
  'Bastão',
  'Elástico',
  'Fita de suspensão',
  'Kettlebell',
  'Rolo',
  'Trenó',
  'Alças de tração',
  'Corda de tração',
  'Cinto de tração',
  'Cones',
  'Base para barra',
  'Suporte de segurança',
  'Barra hexagonal',
  'Blocos',
] as const
export type Brief = {
  prompt: string
  goal: (typeof goals)[number]
  level: (typeof levels)[number]
  available: (typeof equipment)[number][]
  exclude: string[]
  minutes: number
  variation: number
}
export type Suggestion = { block: Block; summary: string; alternatives: string[] }
