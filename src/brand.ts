// Choose a contrasting ink and, when necessary, adjust the tone for small text.
function luminance(rgb: number[]) {
  const [r, g, b] = rgb.map((n) =>
    n / 255 <= 0.04045 ? n / 3294.6 : Math.pow((n / 255 + 0.055) / 1.055, 2.4),
  )
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function themeColor(hex: string, dark: boolean) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const ink = luminance(rgb) > 0.179 ? '#000000' : '#ffffff'
  const bg = dark ? luminance([30, 33, 38]) : luminance([248, 249, 251])
  const tone = [...rgb]
  for (let i = 0; i < 25; i++) {
    const fg = luminance(tone)
    if ((Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) >= 4.5) break
    for (let i = 0; i < 3; i++) tone[i] = Math.round(tone[i] * 0.88 + (dark ? 255 : 0) * 0.12)
  }
  const text = '#' + tone.map((n) => n.toString(16).padStart(2, '0')).join('')
  return { color: hex, ink, text }
}
