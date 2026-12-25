/// <reference types="vite/client" />
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Catalogue, MappingLabel, matchesHref, selectedCandidate } from './components/Catalogue'
import { Manual, Quiz } from './components/Personality'
import { MappingPrompt } from './components/MappingPrompt'
import { MatchHighlights } from './components/MatchHighlights'
import { PersonalComparison } from './components/PersonalComparison'
import { ProfilePicker } from './components/ProfilePicker'
import { ScoreSummary } from './components/ScoreSummary'
import { ShareMatches } from './components/ShareMatches'
import { Sources, projectRepository } from './components/Sources'
import { localized } from './core/mapping'
import { defaultHighlightLimit, mappingQuality, rank } from './core/scoring'
import { profileQuery, readSharedProfile, type SharedProfile } from './core/share-link'
import type { Profile, ScoreSource, Scores } from './core/traits'
import type { scoreQuizDraft } from './core/situational-quiz'
import { availableProfiles, currentProfile } from './available-profiles'
import { cookieNames, readCookie, saveCookie, savePreference } from './cookies'
import { readComparisons, saveComparisons, type ComparisonEntry } from './comparisons'
import { translator } from './i18n'
import { bundledCatalogues, bundledMappingAliases, bundledMappings, defaultMappingId } from './data/bundled'
import { dataKey, fresh, languageKey, neutralScores, quizDraftKeys, readMapping, saveProgress, start, startLanguage, type ImportResult, type PersonalData } from './state'
import { parseTheme, startTheme, themeKey, themeLabels } from './theme'
import './styles.css'
import './themes.css'

const base = import.meta.env.BASE_URL
const navigation = [
  ['quiz', 'quizNav'], ['manual', 'manualNav'], ['scores', 'scoreSummary'], ['matches', 'archetypes'],
  ['comparison', 'personalComparison'],
] as const
type Store = { data: PersonalData; notices: ImportResult[] }

function route(): { page: string; id?: string; archetype?: string; shared?: SharedProfile; sourceSection?: string } {
  const [pathname, query = ''] = location.hash.replace(/^#\/?/, '').split('?')
  const [path, id, archetype] = pathname.split('/').map(part => {
    try { return decodeURIComponent(part) } catch { return part }
  })
  if (!path) return { page: 'home' }
  if (path === 'sources') return { page: 'sources', sourceSection: id }
  if (path === 'comparison') return { page: 'comparison' }
  if (path === 'quiz') return { page: 'quiz', id }
  // Existing catalogue and collection links still open the corresponding page.
  if (path === 'browse' || path === 'results' || path === 'matches') {
    return { page: 'matches', id, archetype, shared: readSharedProfile(query) }
  }
  const input = path === 'collections' ? id : path
  if (input === 'scores') {
    const shared = readSharedProfile(query)
    if (shared) return { page: 'matches', shared }
  }
  const page = input === 'quiz' || input === 'manual' || input === 'scores' ? input : 'matches'
  return { page }
}

function App() {
  const [initial] = useState(start)
  const [{ data, notices }, setStore] = useState<Store>({ data: initial.data, notices: [] })
  const update = (change: (previous: PersonalData) => PersonalData) =>
    setStore(previous => ({ ...previous, data: change(previous.data) }))
  const [language, setLanguage] = useState(startLanguage)
  const [theme, setTheme] = useState(startTheme)
  const [saving, setSaving] = useState(initial.saving)
  const [storageError, setStorageError] = useState(false)
  const [preferenceError, setPreferenceError] = useState(false)
  const [comparisons, setComparisons] = useState(readComparisons)
  const [comparisonClearError, setComparisonClearError] = useState(false)
  const [resetCount, setResetCount] = useState(0)
  const [cleared, setCleared] = useState(false)
  const [{ page, id, archetype, shared, sourceSection }, setRoute] = useState(route)
  const [archetypeProfileId, setArchetypeProfileId] = useState<string>()
  const [lastMappingId, setLastMappingId] = useState(() => readCookie(cookieNames.browse) ?? defaultMappingId)
  const [highlightLimit, setHighlightLimit] = useState(defaultHighlightLimit)
  const importGeneration = useRef(0)
  const i = translator(language)
  const quizSource = page === 'quiz' && id === 'short' ? 'quiz60' : 'quiz'
  const quizDraft = quizDraftKeys[quizSource]
  const mappings = useMemo(() => [...bundledMappings.values(), ...data.imports], [data.imports])
  const mappingOptions = useMemo(() => mappings
    .map(mapping => ({ mapping, quality: mappingQuality(mapping) }))
    .sort((a, b) => b.quality - a.quality), [mappings])
  const visibleMappings = useMemo(() => mappings.filter(mapping => !data.hiddenMappings.includes(mapping.id)), [mappings, data.hiddenMappings])
  function findMapping(key?: string) {
    if (!key) return
    const replacement = bundledMappingAliases.get(key)
    return mappings.find(mapping => mapping.id === key) ?? (replacement ? bundledMappings.get(replacement) : undefined)
  }
  const requested = findMapping(id)
  const previousMapping = findMapping(lastMappingId)
  const mapping = visibleMappings.find(mapping => mapping === requested) ??
    visibleMappings.find(mapping => mapping === previousMapping) ?? visibleMappings[0]
  const missingMapping = id && !requested ? id : undefined
  const hiddenMapping = requested && !visibleMappings.includes(requested) ? requested : undefined
  const entries = useMemo(() => availableProfiles(data, comparisons), [data, comparisons])
  const current = currentProfile(entries, data.source, data.selectedProfileId)
  const archetypeProfile = entries.find(entry => entry.id === archetypeProfileId) ?? current ?? entries[0]
  const savedScores = shared?.scores ?? archetypeProfile?.scores
  const values = savedScores ?? neutralScores
  const source = archetypeProfile?.source
  const activeSource = shared?.scores || source === 'saved' ? 'import' : source ?? data.source
  const profile = useMemo<Profile>(() => ({ source: activeSource, values }), [activeSource, values])
  const sharedQuery = shared?.scores ? `?${profileQuery(shared.scores)}` : ''
  const browseHref = (mappingId?: string, archetypeId?: string) => matchesHref(mappingId, archetypeId) + sharedQuery
  const title = page === 'sources' ? 'sources' : navigation.find(([path]) => path === page)?.[1]

  useEffect(() => {
    const listener = () => {
      const next = route()
      if (next.page !== 'matches' || next.shared) setArchetypeProfileId(undefined)
      setRoute(next)
    }
    window.addEventListener('hashchange', listener)
    return () => window.removeEventListener('hashchange', listener)
  }, [])
  useEffect(() => {
    if (page === 'matches' && mapping && !shared) setLastMappingId(mapping.id)
  }, [page, mapping, shared])
  useEffect(() => {
    const heading = sourceSection && document.getElementById(`source-${sourceSection}`)
    if (heading) {
      heading.focus({ preventScroll: true })
      heading.scrollIntoView()
      return
    }
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [page, sourceSection, quizSource])
  useEffect(() => {
    document.documentElement.lang = language
    document.title = title ? `${i.t(title)} · ${i.t('title')}` : i.t('title')
  }, [language, title])
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    const background = getComputedStyle(root).getPropertyValue('--bg').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background)
  }, [theme])
  useEffect(() => {
    const saved = [
      savePreference(cookieNames.language, language, languageKey),
      savePreference(cookieNames.theme, theme, themeKey),
      saveCookie(cookieNames.browse, lastMappingId),
    ]
    setPreferenceError(saved.some(value => !value))
  }, [language, theme, lastMappingId])
  useEffect(() => {
    const progressSaved = saveProgress(data, saving)
    try {
      // Keep older saves available if writing the new score data failed.
      if (saving && progressSaved) localStorage.setItem(dataKey, JSON.stringify({ imports: data.imports }))
      else if (!saving) localStorage.removeItem(dataKey)
      setStorageError(!progressSaved)
    } catch { setStorageError(true) }
  }, [data, saving])

  function saveScores(source: ScoreSource, scores: Scores) {
    update(previous => ({ ...previous, source, selectedProfileId: undefined, scores: { ...previous.scores, [source]: scores } }))
    if (source !== 'import') location.hash = '#/scores'
  }

  function finishQuiz(result: NonNullable<ReturnType<typeof scoreQuizDraft>>) {
    update(previous => {
      const scores = { ...previous.scores }
      if (result.ordinary) scores[quizSource] = result.ordinary
      else delete scores[quizSource]
      return {
        ...previous,
        source: quizSource,
        selectedProfileId: result.profiles[0] && `${quizSource}:${result.profiles[0].id}`,
        scores,
        situations: {
          ...previous.situations, [quizSource]: { ...previous.situations[quizSource], profiles: result.profiles },
        },
      }
    })
    location.hash = '#/scores'
  }

  function selectArchetypeProfile(profileId: string) {
    setArchetypeProfileId(profileId)
    const selected = mapping && selectedCandidate(rank(profile, mapping), mapping.id,
      mapping === requested ? archetype : undefined)
    history.replaceState(history.state, '', matchesHref(mapping?.id ?? id, selected?.archetype.id))
    setRoute(route())
  }

  async function importFiles(files: File[]) {
    const generation = importGeneration.current
    const results = await Promise.all(files.map(readMapping))
    if (generation !== importGeneration.current) return
    setCleared(false)
    setStore(previous => {
      const imports = [...previous.data.imports]
      const next: ImportResult[] = []
      for (const result of results) {
        if (!('mapping' in result)) {
          next.push(result)
          continue
        }
        const { file, mapping } = result
        if (bundledMappings.has(mapping.id)) next.push({ file, kind: 'protected', id: mapping.id })
        else if (imports.some(entry => entry.id === mapping.id)) {
          next.push({ file, kind: 'duplicate', id: mapping.id, candidate: mapping })
        } else {
          imports.push(mapping)
          next.push({ file, kind: 'imported', id: mapping.id })
        }
      }
      return { data: { ...previous.data, imports }, notices: next }
    })
  }
  function replace(notice: Extract<ImportResult, { kind: 'duplicate' }>, index: number) {
    setStore(previous => ({
      data: { ...previous.data, imports: previous.data.imports.map(mapping => mapping.id === notice.id ? notice.candidate : mapping) },
      notices: previous.notices.map((entry, position) => position === index ? { file: notice.file, kind: 'imported', id: notice.id } : entry),
    }))
  }

  function clear() {
    importGeneration.current++
    setSaving(false)
    setStore({ data: fresh(), notices: [] })
    setLastMappingId(defaultMappingId)
    setArchetypeProfileId(undefined)
    const issue = updateComparisons([])
    setComparisonClearError(Boolean(issue))
    if (shared) location.hash = '#/scores'
    else if (page === 'matches') location.hash = matchesHref(defaultMappingId)
    setResetCount(count => count + 1)
    setCleared(!issue)
  }

  function updateComparisons(entries: ComparisonEntry[]) {
    const issue = saveComparisons(entries)
    if (!issue) {
      setComparisons(entries)
      setComparisonClearError(false)
      setCleared(false)
    }
    return issue
  }

  function remove(id: string) {
    if (mapping?.id === id || requested?.id === id) location.hash = browseHref()
    setStore(previous => ({
      data: {
        ...previous.data,
        imports: previous.data.imports.filter(mapping => mapping.id !== id),
        hiddenMappings: previous.data.hiddenMappings.filter(hidden => hidden !== id),
      },
      notices: previous.notices.filter(notice => !('id' in notice) || notice.id !== id),
    }))
  }

  function showMappings(mappingIds: string[], visible: boolean) {
    const selectedIds = new Set(mappingIds)
    update(previous => ({
      ...previous,
      hiddenMappings: visible ? previous.hiddenMappings.filter(id => !selectedIds.has(id)) :
        [...new Set([...previous.hiddenMappings, ...mappingIds])],
    }))
    if (!visible && requested && selectedIds.has(requested.id)) location.hash = browseHref()
  }

  return <>
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#/" aria-current={page === 'home' ? 'page' : undefined}>
          <span className="seal" aria-hidden="true">H</span>
          <span>{i.t('title')}</span>
        </a>
        <nav aria-label={i.t('nav')}>
          {navigation.map(([path, label]) => <a key={path} href={`#/${path}`} aria-current={page === path ? 'page' : undefined}>
            {i.t(label)}
          </a>)}
        </nav>
        <div className="preferences">
          <div className="language-buttons" role="group" aria-label={i.t('language')}>
            <button type="button" lang="uk" aria-label="Українська" title="Українська"
              aria-pressed={language === 'uk'} onClick={() => setLanguage('uk')}>
              <span className="flag flag-ua" aria-hidden="true" />
            </button>
            <button type="button" lang="en" aria-label="English" title="English"
              aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
              <span className="flag flag-gb" aria-hidden="true" />
            </button>
          </div>
          <select aria-label={i.t('theme')} value={theme} onChange={event => setTheme(parseTheme(event.target.value))}>
            {Object.entries(themeLabels).map(([value, label]) => <option key={value} value={value}>{i.t(label)}</option>)}
          </select>
        </div>
      </div>
    </header>
    <main className="container" tabIndex={-1}>
      {shared && !shared.scores ? <section className="panel">
        <h1>{i.t('matches')}</h1>
        <p role="alert" className="error">{i.t('invalidMatchLink')}</p>
        <a href="#/scores">{i.t('backToMyScores')}</a>
      </section> : page === 'home' ? <div className="home">
        <p className="home-description">{i.t('homeDescription')}</p>
        <div className="home-actions">
          {navigation.map(([path, label]) => <a key={path} className="button" href={`#/${path}`}>{i.t(label)}</a>)}
        </div>
      </div> :
      page === 'quiz' ? <Quiz key={`${resetCount}-${quizSource}`} i={i} source={quizSource}
        draft={{ ...data.situations[quizSource], answers: data[quizDraft.answers] }} page={data[quizDraft.page]}
        setPage={quizPage => update(previous => ({ ...previous, [quizDraft.page]: quizPage }))}
        change={edit => update(previous => {
          const { answers, ...situations } = edit({
            ...previous.situations[quizSource], answers: previous[quizDraft.answers],
          })
          return {
            ...previous, [quizDraft.answers]: answers,
            situations: { ...previous.situations, [quizSource]: situations },
          }
        })}
        finish={finishQuiz} /> :
      page === 'manual' ? <Manual key={resetCount} i={i} scores={data.manualDraft}
        update={(axis, value) => update(previous => ({ ...previous, manualDraft: { ...previous.manualDraft, [axis]: value } }))}
        finish={scores => saveScores('manual24', scores)} /> :
      page === 'scores' ? <ScoreSummary key={resetCount} i={i} source={data.source} entries={entries} selected={current}
        select={(source, selectedProfileId) => update(previous => ({ ...previous, source, selectedProfileId }))}
        load={scores => saveScores('import', scores)} /> :
      page === 'sources' ? <Sources i={i} /> :
      page === 'comparison' ? <PersonalComparison key={resetCount} i={i} entries={comparisons}
        available={entries} current={current} save={updateComparisons} /> :
      <>
        <h1>{i.t('matches')}</h1>
        {(shared?.scores || archetypeProfile) && <ProfilePicker i={i} label="archetypeProfile"
          entries={entries} value={shared?.scores ? 'linked' : archetypeProfile!.id}
          select={selectArchetypeProfile} linked={Boolean(shared?.scores)} />}
        <p><a href="#/sources/archetypes">{i.t('archetypeMethodLink')}</a></p>
        {shared && <p className="muted">{i.t('sharedProfileInfo')} <a href="#/scores">{i.t('backToMyScores')}</a></p>}
        <details className="panel match-filters">
          <summary>{i.t('availableMappings')} ({visibleMappings.length}/{mappings.length})</summary>
          <div className="actions">
            <button type="button" disabled={visibleMappings.length === mappings.length}
              onClick={() => showMappings(mappings.map(option => option.id), true)}>{i.t('selectAllMappings')}</button>
            <button type="button" disabled={visibleMappings.length === 0}
              onClick={() => showMappings(mappings.map(option => option.id), false)}>{i.t('deselectAllMappings')}</button>
          </div>
          <fieldset className="mapping-selector" aria-label={i.t('availableMappings')}>
            {mappingOptions.map(({ mapping: option, quality }) => <label key={option.id}>
              <input type="checkbox" checked={visibleMappings.includes(option)}
                onChange={event => showMappings([option.id], event.target.checked)} />
              <MappingLabel i={i} mapping={option} quality={quality} />
            </label>)}
          </fieldset>
        </details>
        {savedScores && visibleMappings.length > 0 &&
          <MatchHighlights i={i} profile={profile} mappings={visibleMappings} limit={highlightLimit}
            setLimit={setHighlightLimit} browseHref={browseHref} />}
        <ShareMatches i={i} mappings={visibleMappings} profile={profile} neutral={!savedScores} theme={theme} />
        {missingMapping && <p className="muted" role="status">{i.t('missingMapping', { id: missingMapping })}</p>}
        {hiddenMapping && <p className="muted" role="status">
          {i.t('hiddenMapping', { name: localized(hiddenMapping.name, language).value })}
        </p>}
        {mapping ? <Catalogue i={i} options={mappingOptions.filter(option => visibleMappings.includes(option.mapping))} mapping={mapping}
          browseHref={browseHref}
          archetypeId={mapping === requested ? archetype : undefined} profile={profile} neutral={!savedScores} /> :
          <p className="muted" role="status">{i.t('noVisibleMappings')}</p>}
        <section className="workspace panel">
          <MappingPrompt i={i} />
          <details open={missingMapping ? true : undefined}>
            <summary>{i.t('manageMappings')}</summary>
            <label className="file-label" htmlFor="mapping-import">{i.t('import')}</label>
            <input id="mapping-import" type="file" accept=".json,application/json" multiple
              onChange={event => { void importFiles(Array.from(event.target.files ?? [])); event.currentTarget.value = '' }} />
            <div aria-live="polite">{notices.map((notice, index) => {
              const content = notice.kind === 'validation' ?
                [notice.issue.archetype, notice.issue.path, i.issue(notice.issue.code)].filter(Boolean).join(' · ') :
                notice.kind === 'json' ? i.t('json') : i.t(notice.kind, { id: notice.id })
              return <p key={index} className={notice.kind === 'imported' ? 'success' : 'error'}>
                <strong>{notice.file}</strong> · {content}
                {notice.kind === 'duplicate' && <button onClick={() => replace(notice, index)}>{i.t('replace')}</button>}
              </p>
            })}</div>
            {!!data.imports.length && <ul className="imports">{data.imports.map(mapping =>
              <li key={mapping.id}><button onClick={() => remove(mapping.id)}>{i.t('remove', { name: mapping.id })}</button></li>)}</ul>}
            <div className="actions downloads">
              {bundledCatalogues.map(({ mapping, download }) =>
                <a key={mapping.id} href={download} download={`${mapping.id}-hexaco.json`}>
                  {i.t('export', { name: mapping.name[i.language] })}
                </a>)}
              <a href={`${base}mappings/riverward-hexaco.json`} download>{i.t('example')}</a>
              <a href={`${base}mappings/mapping.schema.json`} download>{i.t('schema')}</a>
            </div>
          </details>
        </section>
      </>}
      <footer className="privacy">
        <div className="footer-links">
          {page !== 'sources' && <a href="#/sources">{i.t('sources')}</a>}
          <a href={projectRepository}>{i.t('githubRepository')}</a>
        </div>
        {page !== 'home' && <details>
          <summary>{i.t('privacy')}</summary>
          <label><input type="checkbox" checked={saving} onChange={event => { setSaving(event.target.checked); setCleared(false) }} /> {i.t('save')}</label>
          <p className="muted">{i.t('saveInfo')}</p>
          <button onClick={clear}>{i.t('clear')}</button>
        </details>}
        {cleared && <p role="status">{i.t('cleared')}</p>}
        {(storageError || preferenceError || comparisonClearError) && <p role="status" className="error">{i.t('saveError')}</p>}
      </footer>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
