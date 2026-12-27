// Generalized body-density equations (Jackson & Pollock, 1978 and
// Jackson, Pollock & Ward, 1980). Sum of skinfolds in mm, age in years.
export const sites = {
  chest: 'Peitoral',
  axillary: 'Axilar média',
  triceps: 'Tricipital',
  subscapular: 'Subescapular',
  abdomen: 'Abdominal',
  suprailiac: 'Supra-ilíaca',
  thigh: 'Coxa',
}
export type Site = keyof typeof sites
export const siteKeys = Object.keys(sites) as Site[]
export type Protocol = { count: 3 | 7; equation: 'F' | 'M'; age: number; mm: Partial<Record<Site, number>> }
export function requiredSites(count: 3 | 7, equation: 'F' | 'M'): Site[] {
  if (count === 7) return siteKeys
  return equation === 'F' ? ['triceps', 'suprailiac', 'thigh'] : ['chest', 'abdomen', 'thigh']
}
export function estimate(protocol: Protocol) {
  const { count, equation, age, mm } = protocol
  const required = requiredSites(count, equation)
  if (!Number.isInteger(age) || age < 18 || age > 55 || Object.keys(mm).length !== count) return
  let sum = 0
  for (const site of required) {
    const n = mm[site]
    if (
      n === undefined ||
      !Number.isFinite(n) ||
      n < 1 ||
      n > 80 ||
      Math.abs(Math.round(n * 10) - n * 10) > 1e-7
    )
      return
    sum += n
  }
  const female = equation === 'F'
  const [a, b, c, d] =
    count === 3
      ? female
        ? [1.0994921, 0.0009929, 0.0000023, 0.0001392]
        : [1.10938, 0.0008267, 0.0000016, 0.0002574]
      : female
        ? [1.097, 0.00046971, 0.00000056, 0.00012828]
        : [1.112, 0.00043499, 0.00000055, 0.00028826]
  // Values outside the monotonic part of the curve are not extrapolated.
  if (sum >= b / (2 * c)) return
  const density = a - b * sum + c * sum ** 2 - d * age
  const fat = Math.round((495 / density - 450) * 10) / 10
  if (fat < 1 || fat > 85) return
  return {
    sum: Math.round(sum * 10) / 10,
    density,
    fat,
    method: 'Jackson e Pollock · ' + count + ' dobras / Siri',
  }
}
