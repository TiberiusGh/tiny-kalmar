import { readFile } from 'node:fs/promises'
import { loadCreatureModels } from '../../src/kalmar/world/creatures/creatureModels'

function readCreatureFile(fileName: string) {
  return readFile(`public/creatures/${fileName}`).then((buffer) => buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer)
}

export function loadCreatureModelsFromDisk() {
  return loadCreatureModels(readCreatureFile, async () => null)
}
