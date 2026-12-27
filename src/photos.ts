export const views = { front: 'Frente', side: 'Perfil', back: 'Costas' }
export type Pose = keyof typeof views
export const poses = Object.keys(views) as Pose[]
export type PhotoInfo = { version: string; authorized: string }
export type Photos = Partial<Record<Pose, PhotoInfo>>
