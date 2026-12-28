import { libraryData } from '#library'
import { readCatalog } from './libraryModel.ts'

export const { catalog, categories, archived } = readCatalog(libraryData)
