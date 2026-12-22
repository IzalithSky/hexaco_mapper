import { validateMapping } from '../core/mapping'
import dnd from './dungeons-and-dragons-5e-hexaco.json'
import dnd35 from './dungeons-and-dragons-35e-hexaco.json'
import wow from './world-of-warcraft-hexaco.json'
import lineage from './lineage2-kamael-classes-hexaco.json'
import finalFantasyJobs from './final-fantasy-14-jobs-hexaco.json'
import finalFantasyCharacters from './final-fantasy-characters-hexaco.json'
import leagueOfLegends from './league-of-legends-hexaco.json'
import naruto from './naruto-hexaco.json'
import anime from './iconic-anime-characters-hexaco.json'
import mythology from './world-religions-mythology-hexaco.json'
import scp from './scp-foundation-universe-hexaco-v2.json'
import harryPotter from './harry-potter-wizarding-world-hexaco.json'
import middleEarth from './middle-earth-tolkien-hexaco.json'
import firearms from './firearms-hexaco.json'
import ukrainianCulture from './ukrainian-culture-characters-v2-hexaco.json'
import militaryHardware from './military-hardware-hexaco.json'
import pokemon from './all-pokemon-national-dex-hexaco.json'
import dere from './dere-archetypes-hexaco.json'
import myersBriggs from './myers-briggs-types-hexaco.json'
import valve from './valve-universe-hexaco.json'
import guiltyGear from './guilty-gear-hexaco.json'
import apexLegends from './apex-legends-hexaco.json'
import signalis from './signalis-replikas-hexaco.json'
import eveOnline from './eve-online-ships-hexaco.json'
import dndDownload from './dungeons-and-dragons-5e-hexaco.json?url'
import dnd35Download from './dungeons-and-dragons-35e-hexaco.json?url'
import wowDownload from './world-of-warcraft-hexaco.json?url'
import lineageDownload from './lineage2-kamael-classes-hexaco.json?url'
import finalFantasyJobsDownload from './final-fantasy-14-jobs-hexaco.json?url'
import finalFantasyCharactersDownload from './final-fantasy-characters-hexaco.json?url'
import leagueOfLegendsDownload from './league-of-legends-hexaco.json?url'
import narutoDownload from './naruto-hexaco.json?url'
import animeDownload from './iconic-anime-characters-hexaco.json?url'
import mythologyDownload from './world-religions-mythology-hexaco.json?url'
import scpDownload from './scp-foundation-universe-hexaco-v2.json?url'
import harryPotterDownload from './harry-potter-wizarding-world-hexaco.json?url'
import middleEarthDownload from './middle-earth-tolkien-hexaco.json?url'
import firearmsDownload from './firearms-hexaco.json?url'
import ukrainianCultureDownload from './ukrainian-culture-characters-v2-hexaco.json?url'
import militaryHardwareDownload from './military-hardware-hexaco.json?url'
import pokemonDownload from './all-pokemon-national-dex-hexaco.json?url'
import dereDownload from './dere-archetypes-hexaco.json?url'
import myersBriggsDownload from './myers-briggs-types-hexaco.json?url'
import valveDownload from './valve-universe-hexaco.json?url'
import guiltyGearDownload from './guilty-gear-hexaco.json?url'
import apexLegendsDownload from './apex-legends-hexaco.json?url'
import signalisDownload from './signalis-replikas-hexaco.json?url'
import eveOnlineDownload from './eve-online-ships-hexaco.json?url'

export const defaultMappingId = dnd.id
export const personalityTypesMappingId = myersBriggs.id
export const bundledCatalogues = [
  { source: dnd, download: dndDownload, legacyIds: ['dnd-5e-2014', 'dnd-5e-2014-unbalanced'] },
  { source: dnd35, download: dnd35Download, legacyIds: [] },
  { source: wow, download: wowDownload, legacyIds: ['wow-wotlk', 'wow-wotlk-unbalanced'] },
  { source: lineage, download: lineageDownload, legacyIds: ['lineage-2-interlude', 'lineage-2-c6', 'lineage-2-c6-unbalanced'] },
  { source: finalFantasyJobs, download: finalFantasyJobsDownload, legacyIds: ['ffxiv-jobs-unbalanced'] },
  { source: finalFantasyCharacters, download: finalFantasyCharactersDownload, legacyIds: ['final-fantasy-characters-unbalanced'] },
  { source: leagueOfLegends, download: leagueOfLegendsDownload, legacyIds: ['league-of-legends-unbalanced'] },
  { source: naruto, download: narutoDownload, legacyIds: ['naruto-unbalanced'] },
  { source: anime, download: animeDownload, legacyIds: [] },
  { source: mythology, download: mythologyDownload, legacyIds: [] },
  { source: scp, download: scpDownload, legacyIds: [] },
  { source: harryPotter, download: harryPotterDownload, legacyIds: [] },
  { source: middleEarth, download: middleEarthDownload, legacyIds: [] },
  { source: firearms, download: firearmsDownload, legacyIds: [] },
  { source: ukrainianCulture, download: ukrainianCultureDownload, legacyIds: [] },
  { source: militaryHardware, download: militaryHardwareDownload, legacyIds: [] },
  { source: pokemon, download: pokemonDownload, legacyIds: [] },
  { source: dere, download: dereDownload, legacyIds: [] },
  { source: myersBriggs, download: myersBriggsDownload, legacyIds: [] },
  { source: valve, download: valveDownload, legacyIds: [] },
  { source: guiltyGear, download: guiltyGearDownload, legacyIds: [] },
  { source: apexLegends, download: apexLegendsDownload, legacyIds: [] },
  { source: signalis, download: signalisDownload, legacyIds: [] },
  { source: eveOnline, download: eveOnlineDownload, legacyIds: [] },
].map(({ source, download, legacyIds }) => {
  const { mapping, issue } = validateMapping(source, true)
  if (!mapping) throw new Error(`Invalid bundled mapping ${source.id}: ${JSON.stringify(issue)}`)
  return { mapping, download, legacyIds }
})
export const bundledMappings = new Map(bundledCatalogues.map(({ mapping }) => [mapping.id, mapping]))
export const bundledMappingAliases = new Map(bundledCatalogues.flatMap(({ mapping, legacyIds }) =>
  legacyIds.map(id => [id, mapping.id] as const)))
