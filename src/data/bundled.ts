import { validateMapping } from '../core/mapping'
import dnd from './dungeons-and-dragons-5e-hexaco.json'
import wow from './world-of-warcraft-hexaco.json'
import lineage from './lineage-2-interlude-hexaco.json'
import dndDownload from './dungeons-and-dragons-5e-hexaco.json?url'
import wowDownload from './world-of-warcraft-hexaco.json?url'
import lineageDownload from './lineage-2-interlude-hexaco.json?url'

export const defaultMappingId = dnd.id
export const bundledCatalogues = [
  { source: dnd, download: dndDownload, legacyId: 'dnd-5e-2014' },
  { source: wow, download: wowDownload, legacyId: 'wow-wotlk' },
  { source: lineage, download: lineageDownload, legacyId: 'lineage-2-c6' },
].map(({ source, download, legacyId }) => {
  const { mapping, issue } = validateMapping(source, true)
  if (!mapping) throw new Error(`Invalid bundled mapping ${source.id}: ${JSON.stringify(issue)}`)
  return { mapping, download, legacyId }
})
export const bundledMappings = new Map(bundledCatalogues.map(({ mapping }) => [mapping.id, mapping]))
export const bundledMappingAliases = new Map(bundledCatalogues.flatMap(({ mapping, legacyId }) => [
  [legacyId, mapping.id],
  [`${legacyId}-unbalanced`, mapping.id],
] as const))
