import { libraryData } from '#library'
import { readCatalog } from './libraryModel.ts'

export const { catalog, categories, archived } = readCatalog(libraryData)
// The encoder and the suggestion engine must share the exact same order of eligible IDs.
export const suggestionCatalog = catalog.filter((entry) => !entry.motion)
