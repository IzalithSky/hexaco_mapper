import { expect, test, vi } from 'vitest'
import dnd from '../src/data/dnd-5e-2014-hexaco.json'
import instrument from '../src/data/ipip-hexaco.json'
import riverward from '../public/mappings/riverward-hexaco.json'
import schema from '../public/mappings/mapping.schema.json'
import wow from '../src/data/wow-wotlk-hexaco.json'
import lineage from '../src/data/lineage-2-c6-hexaco.json'
import { localized, validateMapping, type Mapping } from '../src/core/mapping'
import { items, pageCount, pageSize, quizProfile, type Answer } from '../src/core/quiz'
import { match, rank } from '../src/core/scoring'
import { byDomain, defaults, domainModel, domains, facetModel, facets, parseScore, profileSummary, traitSummary, type Profile } from '../src/core/traits'
import { bundledMappings, defaultMappingId } from '../src/data/bundled'
import { dataKey, fresh, progressKey, saveProgress, start } from '../src/state'
import { cookieNames } from '../src/cookies'
import { formatScoreString, parseScoreString } from '../src/core/score-string'
import { startTheme, themeKey } from '../src/theme'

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

test('localized number entry preserves fractional scores and rejects invalid input', () => {
  expect(parseScore('62,5', 'uk')).toBe(62.5)
  expect(parseScore('62.5', 'en')).toBe(62.5)
  expect(parseScore('62,5', 'en')).toBeUndefined()
  for (const raw of ['', '-1', '101', 'Infinity', '1e1', '0x50']) expect(parseScore(raw, 'en')).toBeUndefined()
  expect(parseScore('0', 'uk')).toBe(0)
  expect(parseScore('100', 'en')).toBe(100)
})


test('all game collections are bundled and rank independently', () => {
  expect([...bundledMappings.values()].map(mapping => [mapping.id, mapping.archetypes.length]))
    .toEqual([
      ['dnd-5e-2014', 118], ['wow-wotlk', 30], ['lineage-2-c6', 31],
      ['dnd-5e-2014-unbalanced', 118], ['wow-wotlk-unbalanced', 30], ['lineage-2-c6-unbalanced', 31],
    ])
  expect(fresh()).toMatchObject({ imports: [], selected: [defaultMappingId] })
  for (const mapping of bundledMappings.values()) {
    expect(validated(mapping, true)).toBe(mapping)
    expect(rank(summary, mapping)).toHaveLength(mapping.archetypes.length)
  }
})

test('saved selections and custom imports survive the new built-in IDs', () => {
  const custom = { ...validated(lineage), name: { en: 'Custom Lineage II' } }
  const other = { ...validated(riverward), id: 'lineage-2-c6-imported' }
  const saved = {
    ...fresh(), profile: detailed, answers: { [items[0].id]: 4 },
    imports: [validated(wow), custom, other], selected: [wow.id, custom.id, other.id],
  }
  vi.stubGlobal('localStorage', { getItem: (key: string) => key === dataKey ? JSON.stringify(saved) : null })
  try {
    expect(start()).toEqual({
      saving: true,
      data: {
        ...saved,
        imports: [{ ...custom, id: 'lineage-2-c6-imported-2' }, other],
        selected: [wow.id, 'lineage-2-c6-imported-2', other.id],
      },
    })
  } finally {
    vi.unstubAllGlobals()
  }
})


test('theme startup restores a valid preference and defaults to dark otherwise', () => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => storage.get(key) ?? null })
  try {
    expect(startTheme()).toBe('dark')
    for (const theme of ['dark', 'light', 'xp', 'rpgui']) {
      storage.set(themeKey, theme)
      expect(startTheme()).toBe(theme)
    }
    storage.set(themeKey, '__proto__')
    expect(startTheme()).toBe('dark')
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('Storage denied') } })
    expect(startTheme()).toBe('dark')
  } finally {
    vi.unstubAllGlobals()
  }
})


test('score strings preserve 24 values and reject invalid formats, lengths and ranges', () => {
  const values = { ...detailed.values, sincerity: 62.512345678901234, fairness: 0, modesty: 100 }
  const encoded = formatScoreString(values)
  expect(parseScoreString(`  ${encoded}\n`)).toEqual(values)
  const prefix = 'ipip-hexaco-24-v1:'
  const numbers = Object.values(values)
  for (const invalid of [
    encoded.replace('v1:', 'v2:'),
    prefix + JSON.stringify(numbers.slice(1)),
    prefix + JSON.stringify([101, ...numbers.slice(1)]),
    prefix + JSON.stringify([-1, ...numbers.slice(1)]),
    prefix + JSON.stringify(['62', ...numbers.slice(1)]),
    prefix + JSON.stringify([null, ...numbers.slice(1)]),
    prefix + '[1e999,' + numbers.slice(1).join(',') + ']',
    prefix + '{}',
  ]) expect(parseScoreString(invalid)).toBeUndefined()
})

test('browser storage preserves answers and scores while cookies carry only collection choices', () => {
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
    expect(data.mode).toBe('manual24')
    data.selected = [lineage.id, wow.id]
    data.answers = Object.fromEntries(items.map((item, index) => [item.id, index % 2 ? 1 : 5]))
    data.quizPage = 19
    data.quiz = quizProfile(data.answers)
    data.drafts.manual24 = { ...data.drafts.manual24, sincerity: 62.512345678901234 }
    data.profile = { source: 'manual24', values: detailed.values }
    expect(saveProgress(data)).toBe(true)
    expect(start()).toEqual({ data, saving: false })
    expect([...jar.keys()]).toEqual([cookieNames.collections])
    expect(local.has(progressKey)).toBe(true)
    expect(saveProgress(fresh())).toBe(true)
    expect(local.has(progressKey)).toBe(false)
    expect(start().data).toEqual(fresh())
  } finally {
    vi.unstubAllGlobals()
  }
})
