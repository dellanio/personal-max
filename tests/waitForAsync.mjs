// Playwright 1.66 can return the first Promise from waitForFunction even when
// it resolves to false. Poll the resolved value before cutting off the network.
export async function waitForAsync(page, predicate, timeout = 10000, arg = undefined) {
  const deadline = Date.now() + timeout
  const failure = new Error('Condição não satisfeita em ' + timeout + ' ms: ' + predicate)
  let timer
  const expired = new Promise((_, reject) => {
    timer = setTimeout(() => reject(failure), timeout)
  })
  try {
    while (Date.now() < deadline) {
      const result = await Promise.race([page.evaluate(predicate, arg), expired])
      if (result && Date.now() < deadline) return
      await Promise.race([new Promise((resolve) => setTimeout(resolve, 75)), expired])
    }
    throw failure
  } finally {
    clearTimeout(timer)
  }
}
