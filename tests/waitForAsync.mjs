// Playwright 1.66 can return the first Promise from waitForFunction even when
// it resolves to false. Poll the resolved value before cutting off the network.
export async function waitForAsync(page, predicate, timeout = 10000) {
  const deadline = Date.now() + timeout
  do {
    if (await page.evaluate(predicate)) return
    await new Promise((resolve) => setTimeout(resolve, 75))
  } while (Date.now() < deadline)
  throw new Error('Condição não satisfeita em ' + timeout + ' ms: ' + predicate)
}
