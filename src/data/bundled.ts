import { validateMapping } from '../core/mapping'
import dnd from './dnd-5e-2014-hexaco.json'
import wow from './wow-wotlk-hexaco.json'
import lineage from './lineage-2-c6-hexaco.json'
import dndDownload from './dnd-5e-2014-hexaco.json?url'
import wowDownload from './wow-wotlk-hexaco.json?url'
import lineageDownload from './lineage-2-c6-hexaco.json?url'

export const defaultMappingId = dnd.id
export const bundledCatalogues = [
  { source: dnd, download: dndDownload },
  { source: wow, download: wowDownload },
  { source: lineage, download: lineageDownload },
].map(({ source, download }) => {
  const { mapping, issue } = validateMapping(source, true)
  if (!mapping) throw new Error(`Invalid bundled mapping ${source.id}: ${JSON.stringify(issue)}`)
  return { mapping, download }
})
export const bundledMappings = new Map(bundledCatalogues.map(({ mapping }) => [mapping.id, mapping]))
