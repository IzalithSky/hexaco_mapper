import { expect, test, vi } from 'vitest'
import dnd from '../src/data/dungeons-and-dragons-5e-hexaco.json'
import instrument from '../src/data/ipip-hexaco.json'
import riverward from '../public/mappings/riverward-hexaco.json'
import schema from '../public/mappings/mapping.schema.json'
import wow from '../src/data/world-of-warcraft-hexaco.json'
import lineage from '../src/data/lineage2-kamael-classes-hexaco.json'
import { localized, validateMapping, type Mapping } from '../src/core/mapping'
import { mappingPrompt } from '../src/core/mapping-prompt'
import { affinityLevel, highAffinityThreshold, lowAffinityThreshold, matchStatus, qualityLevel } from '../src/core/match-indicators'
import { items, pageCount, pageSize, quizItems, quizProfile, type Answer } from '../src/core/quiz'
import { archetypeQuality, compareProfiles, mappingQuality, match, rank, summaryMatches } from '../src/core/scoring'
import { byDomain, defaults, domainModel, domains, facetModel, facets, profileSummary, traitSummary, type Profile } from '../src/core/traits'
import { bundledMappings, defaultMappingId } from '../src/data/bundled'
import { cookieNames } from '../src/cookies'
import { dataKey, fresh, languageKey, progressKey, saveProgress, start, startLanguage } from '../src/state'
import { formatScoreString, parseScoreString, scoreStringPrefix } from '../src/core/score-string'
import { profileShareLink, readProfileLink, readSharedProfile } from '../src/core/share-link'
import { startTheme, themeKey } from '../src/theme'
import { translator } from '../src/i18n'
import { shareResults } from '../src/share/results'

function validated(raw: unknown, bundled = false): Mapping {
  const result = validateMapping(raw, bundled)
  if (!result.mapping) throw new Error(JSON.stringify(result.issue))
  return result.mapping
}
const catalogue = validated(dnd, true)
const horizon = catalogue.archetypes.find(entry => entry.id === 'ranger-horizon-walker')!
const centres = Object.fromEntries(facets.map(facet => [facet, horizon.traits[facet][0]]))
const detailed: Profile = { source: 'manual24', values: centres }
const summary: Profile = { source: 'manual6', values: profileSummary(detailed) }

test('bundled roster is bilingual with 118 subclasses in 13 base classes', () => {
  const counts: Record<string, number> = {}
  for (const entry of catalogue.archetypes) {
    const [group, subclass] = entry.name.en.split(' → ')
    expect(subclass).toBeTruthy()
    counts[group] = (counts[group] ?? 0) + 1
    expect(entry.name.uk.split(' → ')[1]).toBeTruthy()
  }
  expect(counts).toEqual({ Artificer: 4, Barbarian: 9, Bard: 8, Cleric: 14, Druid: 7, Fighter: 10, Monk: 10,
    Paladin: 9, Ranger: 8, Rogue: 9, Sorcerer: 8, Warlock: 9, Wizard: 13 })
  expect(catalogue.archetypes).toHaveLength(118)
  for (const term of ['Horizon Walker', 'Мандрівник обріїв']) {
    expect(catalogue.archetypes.filter(entry => Object.values(entry.name).some(name => name.includes(term))))
      .toEqual([horizon])
  }
})

test('Horizon Walker scores at the highest shared resolution', () => {
  expect(Object.values(profileSummary(detailed))).toEqual([60, 31.25, 56.25, 57.5, 58.75, 82.5])
  expect(domains.map(axis => traitSummary(facetModel, horizon.traits)[axis][0])).toEqual(Object.values(summary.values))
  expect(match(detailed, facetModel, horizon).affinity).toBe(100)
  expect(match(detailed, facetModel, horizon).mismatch).toBeUndefined()
  expect(match(summary, facetModel, horizon)).toMatchObject({ affinity: 100, resolution: domainModel })
  const moved: Profile = { ...detailed, values: { ...centres, inquisitiveness: 85 } }
  const result = match(moved, facetModel, horizon)
  expect(result.affinity).toBeCloseTo(97.9382, 3)
  expect(result.mismatch?.axis).toBe('inquisitiveness')
  const swapped: Profile = { ...detailed, values: { ...centres, inquisitiveness: 80, aestheticAppreciation: 95 } }
  expect(profileSummary(swapped)).toEqual(profileSummary(detailed))
  expect(match(swapped, facetModel, horizon).affinity).toBeLessThan(100)
  const narrow = validated(riverward)
  expect(match(detailed, narrow.model, narrow.archetypes[0])).toEqual(match(summary, narrow.model, narrow.archetypes[0]))
})

test('direction and canonical explanation rules are deterministic', () => {
  const sample = validated(riverward).archetypes[0]
  const oneSpread: Profile = { source: 'manual6', values: Object.fromEntries(domains.map(axis => [axis, sample.traits[axis][0] - sample.traits[axis][1]])) }
  const result = match(oneSpread, domainModel, sample)
  expect(result.affinity).toBeCloseTo(60.6531, 3)
  expect(result.aligned.axis).toBe('O')
  expect(result.mismatch?.axis).toBe('H')
})

test('catalogues rank independently with stable ties, absolute scores and arbitrary lengths', () => {
  const mapping = validated(riverward)
  expect(mapping.archetypes[0].id).toBe(horizon.id)
  const archetypes = Array.from({ length: 120 }, (_, n) => ({ ...mapping.archetypes[0], id: `entry-${String(119 - n).padStart(3, '0')}` }))
  const scores = rank(summary, { ...mapping, archetypes })
  expect(scores).toHaveLength(120)
  expect(scores.every(entry => entry.rank === 1 && entry.joint && entry.affinity < 100)).toBe(true)
  expect(scores[0].archetype.id).toBe('entry-000')
  expect(rank(summary, { ...mapping, archetypes: [archetypes[0]] })[0]).toMatchObject({ rank: 1, joint: false, affinity: scores[0].affinity })
  expect(rank(summary, catalogue)).toHaveLength(118)
})

test('share results keep five matches per enabled category with independent IDs and stable ties', () => {
  const imported = validated(riverward)
  const mappingSubset = [catalogue, imported]
  const results = shareResults(detailed, mappingSubset)
  expect(results.map(entry => entry.mapping.id)).toEqual(mappingSubset.map(entry => entry.id))
  expect(results[0].matches).toEqual(rank(detailed, catalogue).slice(0, 5))
  expect(results[0].matches[0].archetype.id).toBe(horizon.id)
  expect(results[1].matches).toEqual(rank(detailed, imported).slice(0, 5))
  expect(results[1].matches.length).toBeLessThan(5)
  expect(results[1].matches[0].resolution).toBe(domainModel)
  expect(shareResults(detailed, [])).toEqual([])
  const tied = { ...imported, archetypes: Array.from({ length: 6 }, (_, n) => ({
    ...imported.archetypes[0], id: `tied-${5 - n}`,
  })) }
  const matches = shareResults(detailed, [tied])[0].matches
  expect(matches.map(entry => entry.archetype.id)).toEqual(['tied-0', 'tied-1', 'tied-2', 'tied-3', 'tied-4'])
  expect(matches.every(entry => entry.rank === 1 && entry.joint)).toBe(true)
})

test('shared validation covers both models and actionable error paths', () => {
  expect(schema.$defs.facets.required).toEqual(facets)
  expect(schema.$defs.domains.required).toEqual(domains)
  const sample = validated(structuredClone(riverward))
  sample.archetypes[0].traits.unknown = [50, 20]
  expect(validateMapping(sample).issue).toMatchObject({ code: 'unknownAxis', path: 'archetypes[0].traits["unknown"]' })
  delete sample.archetypes[0].traits.unknown
  sample.archetypes[0].traits.H = [50, 0]
  expect(validateMapping(sample).issue).toMatchObject({ code: 'spread', path: 'archetypes[0].traits.H[1]' })
  sample.archetypes[0].traits.H = [Infinity, 20]
  expect(validateMapping(sample).issue?.code).toBe('centre')
  delete sample.archetypes[0].traits.H
  expect(validateMapping(sample).issue?.code).toBe('pair')
  expect(validateMapping({ ...riverward, schemaVersion: 2 }).issue?.code).toBe('version')
  expect(validateMapping({ ...riverward, model: 'unrecognised' }).issue?.code).toBe('model')
  expect(validateMapping({ ...riverward, archetypes: Array(2).fill(riverward.archetypes[0]) }).issue?.code).toBe('duplicateClass')
  expect(validateMapping({ ...riverward, name: { en: 'Plain' } }, true).issue?.code).toBe('locales')
  expect(localized({ fr: 'Autre', en: '<tag>' }, 'uk')).toEqual({ locale: 'en', value: '<tag>' })
  expect(localized({ fr: 'Autre' }, 'uk')).toEqual({ locale: 'fr', value: 'Autre' })
})

test('IPIP contains 240 uniquely identified translated items with balanced page size and the published key counts', () => {
  const positives = [1, 5, 2, 4, 5, 5, 10, 5, 5, 5, 5, 8, 4, 4, 2, 5, 5, 5, 8, 3, 5, 6, 6, 5]
  expect(instrument.items).toHaveLength(240)
  expect(new Set(items.map(item => item.id)).size).toBe(240)
  expect(items.every(item => item.text.en.trim() && item.text.uk.trim() && [1, -1].includes(item.direction))).toBe(true)
  expect(facets.map(facet => items.filter(item => item.facet === facet).length)).toEqual(Array(24).fill(10))
  expect(facets.map(facet => items.filter(item => item.facet === facet && item.direction === 1).length)).toEqual(positives)
  expect(pageCount).toBe(20)
  for (let offset = 0; offset < items.length; offset += pageSize) {
    expect(new Set(items.slice(offset, offset + pageSize).map(item => item.facet)).size).toBe(pageSize)
  }
})

test('quiz scores neutrals, keyed extremes, individual edits and incomplete answers', () => {
  const neutral = Object.fromEntries(items.map(item => [item.id, 3 as Answer]))
  const maximum = Object.fromEntries(items.map(item => [item.id, (item.direction === 1 ? 5 : 1) as Answer]))
  const minimum = Object.fromEntries(items.map(item => [item.id, (item.direction === 1 ? 1 : 5) as Answer]))
  expect(quizProfile(neutral)?.values).toEqual(defaults(facetModel))
  expect(Object.values(quizProfile(maximum)!.values)).toEqual(Array(24).fill(100))
  expect(Object.values(quizProfile(minimum)!.values)).toEqual(Array(24).fill(0))
  for (const direction of [1, -1]) {
    const item = items.find(candidate => candidate.direction === direction)!
    const changed = quizProfile({ ...neutral, [item.id]: 4 })!
    expect(changed.values).toEqual({ ...defaults(facetModel), [item.facet]: 50 + direction * 2.5 })
    const parent = domains.find(domain => (byDomain[domain] as readonly string[]).includes(item.facet))!
    expect(profileSummary(changed)).toEqual({ ...defaults(domainModel), [parent]: 50 + direction * .625 })
  }
  delete neutral[items[0].id]
  expect(quizProfile(neutral)).toBeUndefined()
})

test('short quiz covers all facets and averages by the actual number of keyed answers', () => {
  const short = quizItems.quiz60
  expect(short).toHaveLength(60)
  expect(new Set(short.map(item => item.id)).size).toBe(60)
  expect(short.every(item => items.includes(item))).toBe(true)
  for (const domain of domains) {
    const counts = byDomain[domain].map(facet => short.filter(item => item.facet === facet).length)
    expect(counts.sort()).toEqual([2, 2, 3, 3])
  }
  for (let offset = 0; offset < short.length; offset += pageSize) {
    expect(new Set(short.slice(offset, offset + pageSize).map(item => item.facet)).size).toBe(pageSize)
  }
  const all = (positive: Answer, reverse: Answer) =>
    Object.fromEntries(short.map(({ id, direction }) => [id, direction === 1 ? positive : reverse]))
  const neutral = all(3, 3)
  expect(quizProfile(neutral, 'quiz60')).toEqual({ source: 'quiz60', values: defaults(facetModel) })
  expect(quizProfile(all(5, 1), 'quiz60')?.values).toEqual(Object.fromEntries(facets.map(facet => [facet, 100])))
  expect(quizProfile(all(1, 5), 'quiz60')?.values).toEqual(Object.fromEntries(facets.map(facet => [facet, 0])))
  const adjusted = quizProfile({ ...neutral, 'diligence-07': 5, 'patience-03': 5 }, 'quiz60')!
  expect(adjusted.values.diligence).toBeCloseTo(100 / 3)
  expect(adjusted.values.patience).toBe(75)
  const link = profileShareLink(adjusted.values, 'https://example.test/app/')
  expect(readProfileLink(link, link)).toEqual(adjusted.values)
  expect(quizProfile(neutral)).toBeUndefined()
  delete neutral[short[0].id]
  expect(quizProfile(neutral, 'quiz60')).toBeUndefined()
})

test('personal comparison uses absolute facet gaps and is symmetric across profiles', () => {
  const middle = defaults(facetModel)
  const mixed = { ...middle, sincerity: 80, anxiety: 20 }
  const low = Object.fromEntries(facets.map(facet => [facet, 0]))
  const high = Object.fromEntries(facets.map(facet => [facet, 100]))
  expect(compareProfiles(middle, middle)).toEqual({ averageGap: 0, similarity: 100 })
  expect(compareProfiles(middle, mixed)).toEqual({ averageGap: 2.5, similarity: 97.5 })
  expect(compareProfiles(mixed, middle)).toEqual(compareProfiles(middle, mixed))
  expect(compareProfiles(low, high)).toEqual({ averageGap: 100, similarity: 0 })
})

test('the bundled collections have clear names and rank independently', () => {
  expect([...bundledMappings.values()].map(mapping => [mapping.id, mapping.name.en, mapping.archetypes.length]))
    .toEqual([
      ['dungeons-and-dragons-5e', 'Dungeons and Dragons 5e', 118],
      ['dungeons-and-dragons-35e', 'Dungeons and Dragons 3.5e', 80],
      ['world-of-warcraft', 'World of Warcraft: Wrath of the Lich King', 30],
      ['lineage2-kamael-classes', 'Lineage 2: The Kamael', 35],
      ['final-fantasy-14-jobs', 'Final Fantasy XIV Jobs', 23],
      ['final-fantasy-characters', 'Final Fantasy Characters', 42],
      ['league-of-legends', 'League of Legends', 173],
      ['naruto', 'Naruto: Shippuden', 64],
      ['iconic-anime-characters', 'Anime', 178],
      ['world-religions-mythology', 'World Religions & Mythology', 130],
      ['scp-foundation-universe-v2', 'SCP Foundation Universe', 206],
      ['harry-potter-wizarding-world', 'Harry Potter & Fantastic Beasts', 123],
      ['middle-earth-tolkien', 'Middle-earth & Legendarium', 148],
      ['firearms-stereotypes', 'Iconic Firearms Archetypes', 146],
      ['ukrainian-culture-characters-v2', 'Ukrainian Culture Characters', 294],
      ['military-hardware', 'Military Hardware & Combat Vehicles', 322],
      ['all-pokemon-national-dex', 'Pokémon National Pokédex', 1025],
      ['dere-archetypes', 'Anime Dere Archetypes', 60],
      ['myers-briggs-types', '16Personalities A/T Variants', 32],
      ['valve-universe-archetypes', 'Valve Universe Archetypes', 64],
      ['guilty-gear', 'Guilty Gear', 52],
      ['apex-legends', 'Apex Legends', 28],
      ['signalis-replikas', 'SIGNALIS Replikas', 9],
      ['eve-online-ships', 'EVE Online Ships', 48],
    ])
  expect(bundledMappings.has(defaultMappingId)).toBe(true)
  for (const mapping of bundledMappings.values()) {
    expect(validated(mapping, true)).toBe(mapping)
    expect(rank(summary, mapping)).toHaveLength(mapping.archetypes.length)
  }
})

test('legacy profiles and custom imports survive the new built-in IDs', () => {
  const custom = { ...validated(lineage), name: { en: 'Custom Lineage II' } }
  const other = { ...validated(riverward), id: `${lineage.id}-imported` }
  const saved = {
    ...fresh(), profile: detailed, answers: { [items[0].id]: 4 },
    imports: [validated(wow), custom, other], selected: [wow.id, custom.id, other.id],
  }
  vi.stubGlobal('localStorage', { getItem: (key: string) => key === dataKey ? JSON.stringify(saved) : null })
  try {
    expect(start()).toEqual({
      saving: true,
      data: {
        ...fresh(),
        answers: saved.answers,
        imports: [{ ...custom, id: `${lineage.id}-imported-2` }, other],
        scores: { manual24: detailed.values },
      },
    })
  } finally {
    vi.unstubAllGlobals()
  }
})


test('startup defaults to Ukrainian and RPGUI and restores saved preferences', () => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null })
  try {
    expect(startLanguage()).toBe('uk')
    expect(startTheme()).toBe('rpgui')
    storage.set(languageKey, 'en')
    expect(startLanguage()).toBe('en')
    for (const theme of ['dark', 'light', 'xp', 'rpgui']) {
      storage.set(themeKey, theme)
      expect(startTheme()).toBe(theme)
    }
    vi.stubGlobal('document', { cookie: `${cookieNames.language}=uk; ${cookieNames.theme}=light` })
    expect(startLanguage()).toBe('uk')
    expect(startTheme()).toBe('light')
    vi.stubGlobal('document', { cookie: '' })
    storage.set(languageKey, 'fr')
    storage.set(themeKey, '__proto__')
    expect(startLanguage()).toBe('uk')
    expect(startTheme()).toBe('rpgui')
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage denied') } })
    expect(startLanguage()).toBe('uk')
    expect(startTheme()).toBe('rpgui')
  } finally {
    vi.unstubAllGlobals()
  }
})


test('score strings preserve 24 values and reject invalid formats, lengths and ranges', () => {
  const values = { ...detailed.values, sincerity: 62.512345678901234, fairness: 0, modesty: 100 }
  const encoded = formatScoreString(values)
  expect(encoded).toMatch(/^ipip-hexaco-24-v2:[A-Za-z0-9_-]+$/)
  expect(parseScoreString(`  ${encoded}\n`)).toEqual(values)
  const prefix = 'ipip-hexaco-24-v1:'
  const numbers = Object.values(values)
  expect(parseScoreString(prefix + JSON.stringify(numbers))).toEqual(values)
  for (const invalid of [
    encoded.replace('v2:', 'v3:'),
    encoded + '=', encoded + '!', encoded.slice(0, -1), scoreStringPrefix,
    scoreStringPrefix + btoa('[]'), scoreStringPrefix + btoa('{}'),
    scoreStringPrefix + btoa(JSON.stringify([101, ...numbers.slice(1)])).replace(/=+$/, ''),
    prefix + JSON.stringify(numbers.slice(1)),
    prefix + JSON.stringify([101, ...numbers.slice(1)]),
    prefix + JSON.stringify([-1, ...numbers.slice(1)]),
    prefix + JSON.stringify(['62', ...numbers.slice(1)]),
    prefix + JSON.stringify([null, ...numbers.slice(1)]),
    prefix + '[1e999,' + numbers.slice(1).join(',') + ']',
    prefix + '{}',
  ]) expect(parseScoreString(invalid)).toBeUndefined()
  for (let index = 0; index < 30; index++) {
    const random = Object.fromEntries(facets.map((facet, offset) => [facet, 100 * ((Math.sin(index * 24 + offset) + 1) / 2)]))
    expect(parseScoreString(formatScoreString(random))).toEqual(random)
  }
})

test('archetype share links are short, retain exact scores, and omit viewer settings', () => {
  const href = 'https://example.test/app/?old=query#/matches/old-id?maps=private-category'
  const quizScores = Object.fromEntries(facets.map((facet, index) => [facet, 25 * ((index + 11) / 10 - 1)]))
  const manualScores = { ...detailed.values, sincerity: 62.5, fairness: 0, modesty: 100 }
  const preciseScores = { ...detailed.values, sincerity: 62.512345678901234 }
  for (const scores of [quizScores, manualScores, preciseScores]) {
    const link = profileShareLink(scores, href)
    const url = new URL(link)
    expect(url.origin + url.pathname).toBe('https://example.test/app/')
    expect(url.search).toBe('')
    expect(url.hash).toMatch(/^#\/matches\?p=[ab][A-Za-z0-9_-]+$/)
    const query = url.hash.split('?')[1]
    expect(readSharedProfile(query)).toEqual({ scores })
    expect(readProfileLink(`  ${link}\n`, href)).toEqual(scores)
    expect(readProfileLink(url.hash, href)).toEqual(scores)
    expect(readProfileLink(link.replace('#/matches', '#/quiz'), href)).toBeUndefined()
    expect(profileShareLink(scores, link)).toBe(link)
    expect(readSharedProfile(query.slice(0, -1))?.scores).toBeUndefined()
    expect(link.length).toBeLessThan(scores === preciseScores ? 310 : 110)
  }
  const old = new URLSearchParams({ profile: formatScoreString(preciseScores), maps: 'private-category' })
  expect(readSharedProfile(old.toString())).toEqual({ scores: preciseScores })
  old.set('profile', 'ipip-hexaco-24-v1:' + JSON.stringify(Object.values(preciseScores)))
  expect(readSharedProfile(old.toString())).toEqual({ scores: preciseScores })
  expect(readSharedProfile('')).toBeUndefined()
  expect(readSharedProfile('p=broken')?.scores).toBeUndefined()
})

test('score indicators use unrounded cutoffs and qualify both directions by quality', () => {
  expect(qualityLevel(39.99)).toBe('low')
  expect(qualityLevel(40)).toBeUndefined()
  expect(qualityLevel(69.99)).toBeUndefined()
  expect(qualityLevel(70)).toBe('high')
  expect(affinityLevel(lowAffinityThreshold - 0.001)).toBe('low')
  expect(affinityLevel(lowAffinityThreshold)).toBeUndefined()
  expect(affinityLevel(highAffinityThreshold - 0.001)).toBeUndefined()
  expect(affinityLevel(highAffinityThreshold)).toBe('high')
  expect(matchStatus(100, 39, 'closest')).toBe('lowQuality')
  expect(matchStatus(100, 69, 'closest')).toBeUndefined()
  expect(matchStatus(95, 70, 'closest')).toBe('strongMatch')
  expect(matchStatus(50, 72, 'closest')).toBe('weakFit')
  expect(matchStatus(5, 70, 'least')).toBe('strongMismatch')
  expect(matchStatus(5, 39, 'least')).toBe('lowQuality')
  expect(matchStatus(90, 72, 'least')).toBe('weakMismatch')
})

test('archetype quality averages inverse tolerances on the native mapping axes', () => {
  const uniform = (dimensions: readonly string[], tolerance: number) => ({
    ...horizon,
    traits: Object.fromEntries(dimensions.map(axis => [axis, [50, tolerance] as [number, number]])),
  })
  expect(archetypeQuality(uniform(facets, 0), facetModel)).toBe(100)
  expect(archetypeQuality(uniform(domains, 100), domainModel)).toBe(0)
  const mixed = uniform(facets, 20)
  for (const key of facets.slice(12)) mixed.traits[key] = [85, 100]
  expect(archetypeQuality(mixed, facetModel)).toBe(40)
  expect(archetypeQuality(uniform(domains, 25), domainModel)).toBe(75)
  expect(mappingQuality({ ...catalogue, archetypes: [mixed, uniform(facets, 100)] })).toBe(20)
})

test('summary extremes discount affinity and mismatch by quality before picking one per map', () => {
  const neutral: Profile = { source: 'manual24', values: defaults(facetModel) }
  const archetype = (id: string, centre: number, tolerance: number) => ({
    ...horizon, id,
    traits: Object.fromEntries(facets.map(facet => [facet, [centre, tolerance] as [number, number]])),
  })
  const unknown = archetype('unknown', 50, 100)
  const broad = archetype('broad-match', 50, 90)
  const close = archetype('close', 60, 20)
  const broadMismatch = archetype('broad-mismatch', 0, 90)
  broadMismatch.traits[facets[0]] = [0, 1]
  const distant = archetype('distant', 0, 20)
  const mixed = { ...catalogue, id: 'mixed', archetypes: [broad, close, broadMismatch, distant] }
  const omitted = { ...catalogue, id: 'omitted', archetypes: [unknown] }
  const ranked = rank(neutral, mixed)
  expect(match(neutral, facetModel, broad).affinity).toBe(100)
  expect(ranked[0].archetype.id).toBe('close')
  expect(ranked[0].totalScore).toBeCloseTo(100 * Math.exp(-0.125) * 0.8)
  expect(shareResults(neutral, [mixed])[0].matches[0]).toEqual(ranked[0])
  expect(ranked.at(-1)?.archetype.id).toBe('broad-mismatch')
  const highlights = summaryMatches(neutral, [omitted, mixed])
  expect(highlights.closest.map(entry => entry.archetype.id)).toEqual(['close'])
  expect(highlights.closest[0].score).toBe(ranked[0].totalScore)
  expect(highlights.closest[0].score).toBeCloseTo(match(neutral, facetModel, close).affinity * 0.8)
  expect(highlights.least.map(entry => entry.archetype.id)).toEqual(['distant'])
  expect(highlights.least[0].score).toBeCloseTo((100 - match(neutral, facetModel, distant).affinity) * 0.8)
  expect(summaryMatches(neutral, [omitted])).toEqual({ closest: [], least: [] })
  const zeroQuality = { ...omitted, archetypes: [unknown, archetype('another', 0, 100)] }
  const unrated = rank(neutral, zeroQuality)
  expect(unrated[0].affinity).toBeLessThan(unrated[1].affinity)
  expect(unrated.every(entry => entry.totalScore === 0 && entry.joint && entry.rank === 1)).toBe(true)
  const tied = { ...mixed, id: 'a', archetypes: [close, { ...close, id: 'a' }] }
  expect(summaryMatches(neutral, [mixed, tied]).closest.map(entry => [entry.mapping.id, entry.archetype.id]))
    .toEqual([['a', 'a'], ['mixed', 'close']])
  expect(summaryMatches(detailed, [])).toEqual({ closest: [], least: [] })
  const all = summaryMatches(detailed, [...bundledMappings.values()])
  const three = summaryMatches(detailed, [...bundledMappings.values()], 3)
  const seven = summaryMatches(detailed, [...bundledMappings.values()], 7)
  for (const kind of ['closest', 'least'] as const) {
    expect(three[kind]).toEqual(all[kind].slice(0, 3))
    expect(seven[kind]).toHaveLength(7)
    expect(seven[kind].slice(0, 5)).toEqual(all[kind])
  }
  for (const entries of [all.closest, all.least]) {
    expect(entries).toHaveLength(5)
    expect(new Set(entries.map(entry => entry.mapping.id)).size).toBe(5)
    expect(entries.map(entry => entry.score)).toEqual(entries.map(entry => entry.score).sort((a, b) => b - a))
  }
})

test('the copyable AI prompt includes a valid mapping for each language', () => {
  for (const language of ['en', 'uk'] as const) {
    const prompt = mappingPrompt(translator(language))
    const json = prompt.match(/^\{[\s\S]*?^\}/m)
    expect(json).not.toBeNull()
    const example = validated(JSON.parse(json![0]), true)
    expect(example.model).toBe(facetModel)
    expect(example.archetypes).toHaveLength(1)
    for (const facet of facets) expect(prompt).toContain(`- ${facet} — `)
  }
})

test('browser storage preserves independent score sources and mapping tabs and migrates legacy saves', () => {
  const jar = new Map<string, string>()
  vi.stubGlobal('document', {
    get cookie() { return Array.from(jar, ([name, value]) => `${name}=${value}`).join('; ') },
    set cookie(cookie: string) {
      const [pair, ...options] = cookie.split(';')
      const [name, value] = pair.split('=')
      expect(options).toContain(' Path=/app/')
      expect(options).toContain(' SameSite=Strict')
      expect(options).toContain(' Secure')
      if (options.includes(' Max-Age=0')) jar.delete(name)
      else {
        expect(pair.length).toBeLessThan(4096)
        jar.set(name, value)
      }
    },
  })
  vi.stubGlobal('location', new URL('https://example.test/app/#/quiz'))
  const local = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => local.get(key) ?? null,
    setItem: (key: string, value: string) => local.set(key, value),
    removeItem: (key: string) => local.delete(key),
  })
  try {
    const data = fresh()
    data.answers = Object.fromEntries(items.map((item, index) => [item.id, index % 2 ? 1 : 5]))
    data.quizPage = 19
    data.scores.quiz = quizProfile(data.answers)!.values
    data.shortAnswers = Object.fromEntries(quizItems.quiz60.map(item => [item.id, 3]))
    data.shortQuizPage = 4
    data.scores.quiz60 = quizProfile(data.shortAnswers, 'quiz60')!.values
    data.manualDraft.sincerity = 62.512345678901234
    data.scores.manual24 = detailed.values
    data.scores.import = { ...detailed.values, sincerity: 0, fairness: 100 }
    data.source = 'import'
    data.hiddenMappings = [wow.id]
    expect(saveProgress(data)).toBe(true)
    expect(start()).toEqual({ data, saving: false })
    data.source = 'quiz60'
    expect(saveProgress(data)).toBe(true)
    expect(start().data).toEqual(data)
    expect([...jar.keys()]).toEqual([])
    expect(local.has(progressKey)).toBe(true)
    expect(saveProgress(fresh())).toBe(true)
    expect(local.has(progressKey)).toBe(false)
    expect(start().data).toEqual(fresh())

    local.set(progressKey, JSON.stringify({
      scores: ['manual6', [40, 50, 60, 70, 80, 90], Array(24).fill(50),
        'manual6', [20, 30, 40, 50, 60, 70], Array(24).fill(50)],
      hiddenMappings: ['wow-wotlk', 'lineage-2-c6-unbalanced'],
    }))
    const migrated = start().data
    expect(migrated.source).toBe('manual24')
    expect(migrated.scores.manual24).toMatchObject({ sincerity: 20, modesty: 20, creativity: 70 })
    expect(Object.keys(migrated.scores.manual24!)).toHaveLength(24)
    expect(migrated.manualDraft).toMatchObject({ sincerity: 40, modesty: 40, creativity: 90 })
    expect(migrated.scores.quiz).toEqual(defaults(facetModel))
    expect(migrated.shortAnswers).toEqual({})
    expect(migrated.scores.quiz60).toBeUndefined()
    expect(migrated.hiddenMappings).toEqual([lineage.id])
    expect(saveProgress(migrated)).toBe(true)
    expect(start().data).toEqual(migrated)

    local.set(progressKey, JSON.stringify({ hiddenMappings: ['lineage-2-interlude'] }))
    expect(start().data.hiddenMappings).toEqual([lineage.id])

    const imported = validated(riverward)
    const custom = { ...fresh(), imports: [imported], hiddenMappings: [imported.id] }
    expect(saveProgress(custom)).toBe(true)
    expect(local.has(progressKey)).toBe(false)
    local.set(dataKey, JSON.stringify({ imports: [imported] }))
    expect(saveProgress(custom, true)).toBe(true)
    expect(start()).toEqual({ data: custom, saving: true })
  } finally {
    vi.unstubAllGlobals()
  }
})
