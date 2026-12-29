// Runs inside the browser. The button must remain actionable through two more frames.
export function watchStart() {
  function candidate() {
    const button = document.querySelector('.bottomAction button.go')
    if (
      !button ||
      button.textContent.trim() !== 'Iniciar treino' ||
      button.matches(':disabled') ||
      !button.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
    )
      return
    const { x, y, width, height } = button.getBoundingClientRect()
    if (width && height && button.contains(document.elementFromPoint(x + width / 2, y + height / 2)))
      return button
  }
  let previous
  let frames = 0
  function observe() {
    const current = candidate()
    frames = current && current === previous ? frames + 1 : 0
    previous = current
    if (frames === 2) performance.mark('pm-ready')
    else requestAnimationFrame(observe)
  }
  observe()
}

export async function calibrate(browser) {
  const page = await browser.newPage()
  try {
    await page.setContent('<div class="bottomAction"></div>')
    await page.evaluate(watchStart)
    await page.evaluate(async () => {
      const next = () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))),
        )
      const parent = document.querySelector('.bottomAction')
      const button = document.createElement('button')
      button.className = 'go'
      button.textContent = 'Concluir série'
      parent.append(button)
      const early = () => {
        if (performance.getEntriesByName('pm-ready').length) throw Error('Cronômetro antecipado')
      }
      await next()
      early()
      button.textContent = 'Iniciar treino'
      button.disabled = true
      await next()
      early()
      button.disabled = false
      button.style.visibility = 'hidden'
      await next()
      early()
      button.style.visibility = 'visible'
      requestAnimationFrame(() => button.remove())
      await next()
      early()
      parent.append(button)
      await next()
    })
    await page.waitForFunction(() => performance.getEntriesByName('pm-ready').length === 1, null, {
      timeout: 2500,
    })
  } finally {
    await page.close()
  }
}
