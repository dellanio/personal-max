import { readFileSync } from 'node:fs'
import type { LibraryData } from '../src/libraryData.ts'

// Vite and the API must use the same snapshot. A local candidate build never has
// a release manifest, so it cannot be mistaken for a deployable version.
function published(): LibraryData {
  try {
    const { libraryData } = JSON.parse(readFileSync('dist/.vite/library.json', 'utf8'))
    if (
      libraryData?.source &&
      !libraryData.interactive &&
      libraryData.families &&
      Array.isArray(libraryData.variations) &&
      Array.isArray(libraryData.specificGroups)
    )
      return libraryData
  } catch {
    // Give the same recovery instruction for a missing or incomplete build.
  }
  throw Error('Biblioteca de produção ausente ou inválida. Execute npm run build:release.')
}
export const libraryData =
  process.env.NODE_ENV === 'production'
    ? published()
    : (await import('../src/libraryPreview.ts')).libraryData
