import type { Block } from './model.ts'
export const goals = ['Hipertrofia', 'Força', 'Condicionamento', 'Mobilidade', 'Alongamento'] as const
export const levels = ['Iniciante', 'Intermediário', 'Avançado'] as const
export const equipment = ['Barra', 'Halteres', 'Máquina', 'Polia', 'Peso corporal'] as const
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
