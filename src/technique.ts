import { libraryData } from '#library'
import { readTechniques } from './libraryModel.ts'

export const { technique, alternatives } = readTechniques(libraryData)
