import { validateMapping } from '../core/mapping'
import dnd from './dnd-5e-2014-hexaco.json'
import wow from './wow-wotlk-hexaco.json'
import lineage from './lineage-2-c6-hexaco.json'
import dndUnbalanced from './dnd-5e-2014-hexaco-unbalanced.json'
import wowUnbalanced from './wow-wotlk-hexaco-unbalanced.json'
import lineageUnbalanced from './lineage-2-c6-hexaco-unbalanced.json'
import dndDownload from './dnd-5e-2014-hexaco.json?url'
import wowDownload from './wow-wotlk-hexaco.json?url'
import lineageDownload from './lineage-2-c6-hexaco.json?url'
import dndUnbalancedDownload from './dnd-5e-2014-hexaco-unbalanced.json?url'
import wowUnbalancedDownload from './wow-wotlk-hexaco-unbalanced.json?url'
import lineageUnbalancedDownload from './lineage-2-c6-hexaco-unbalanced.json?url'

export const defaultMappingId = dnd.id
export const bundledCatalogues = [
  { source: dnd, download: dndDownload, label: 'D&D 5e (2014)' },
  { source: wow, download: wowDownload, label: 'WoW WotLK' },
  { source: lineage, download: lineageDownload, label: 'Lineage II' },
  { source: dndUnbalanced, download: dndUnbalancedDownload, label: 'D&D 5e (2014)', unbalanced: true },
  { source: wowUnbalanced, download: wowUnbalancedDownload, label: 'WoW WotLK', unbalanced: true },
  { source: lineageUnbalanced, download: lineageUnbalancedDownload, label: 'Lineage II', unbalanced: true },
].map(({ source, download, label, unbalanced }) => {
  const { mapping, issue } = validateMapping(source, true)
  if (!mapping) throw new Error(`Invalid bundled mapping ${source.id}: ${JSON.stringify(issue)}`)
  return { mapping, download, label, unbalanced }
})
export const bundledMappings = new Map(bundledCatalogues.map(({ mapping }) => [mapping.id, mapping]))
