// Editorial tools must see every candidate, even before a production build exists.
import { libraryData } from '../src/libraryData.ts'
import { readCatalog, readTechniques } from '../src/libraryModel.ts'

export const { catalog } = readCatalog(libraryData)
export const { technique, alternatives } = readTechniques(libraryData)
