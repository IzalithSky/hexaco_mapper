/// <reference types="vite/client" />
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Browse, Name, Results, browseHref, type BrowseDraft } from './components/Catalogue'
import { Manual, Quiz } from './components/Personality'
import { profileSummary, type Profile } from './core/traits'
import { cookieNames, readCookie, saveCookie, savePreference } from './cookies'
import { translator, type Message } from './i18n'
import { bundledCatalogues, bundledMappings, defaultMappingId } from './data/bundled'
import { dataKey, fresh, languageKey, readMapping, saveProgress, start, startLanguage, type ImportResult, type PersonalData } from './state'
import { parseTheme, startTheme, themeKey, themeLabels } from './theme'
import './styles.css'
import './themes.css'

const base = import.meta.env.BASE_URL
const homeBrowse = browseHref(defaultMappingId)
type Method = 'quiz' | 'manual'
type Target = { mapping: string; archetype: string }
type Store = { data: PersonalData; notices: ImportResult[] }

function route() {
  return location.hash.replace(/^#\/?/, '').split('/').map(part => {
    try { return decodeURIComponent(part) } catch { return part }
  })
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
  const [resetCount, setResetCount] = useState(0)
  const [cleared, setCleared] = useState(false)
  const [[page, id, archetype], setRoute] = useState(route)
  const [browseDrafts, setBrowseDrafts] = useState<Record<string, BrowseDraft>>({})
  const [lastBrowse, setLastBrowse] = useState(() => {
    const saved = readCookie(cookieNames.browse)
    return saved && (bundledMappings.has(saved) || initial.data.imports.some(mapping => mapping.id === saved))
      ? browseHref(saved) : homeBrowse
  })
  const [lastInput, setLastInput] = useState<Method>()
  const [overlay, setOverlay] = useState<Target>()
  const [pending, setPending] = useState<Target>()
  const fileInput = useRef<HTMLInputElement>(null)
  const importGeneration = useRef(0)
  const i = translator(language)
  const mappings = [...bundledMappings.values(), ...data.imports]
  const selected = mappings.filter(mapping => data.selected.includes(mapping.id))
  const browseId = id || lastBrowse.split('/')[2]
  const hasBrowseMapping = mappings.some(mapping => mapping.id === browseId)
  const onBrowse = page === 'browse'
  const collectionMethod = id === 'quiz' ? 'quiz' : id === 'manual' ? 'manual' : 'results'
  const titleKey: Message = onBrowse ? 'catalogue' : page === 'quiz' ? 'quiz' : page === 'manual' ? 'enter' :
    page === 'results' ? 'matches' : page === 'collections' ? 'choose' : 'title'
  useEffect(() => {
    const listener = () => setRoute(route())
    window.addEventListener('hashchange', listener)
    return () => window.removeEventListener('hashchange', listener)
  }, [])
  useEffect(() => {
    if (onBrowse && hasBrowseMapping) setLastBrowse(browseHref(browseId, archetype))
  }, [onBrowse, hasBrowseMapping, browseId, archetype])
  useEffect(() => {
    if (page === 'quiz' || page === 'manual') setLastInput(page)
    window.scrollTo(0, 0)
    document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
  }, [page])
  useEffect(() => {
    document.documentElement.lang = language
    document.title = titleKey === 'title' ? i.t('title') : `${i.t(titleKey)} · ${i.t('title')}`
  }, [language, titleKey])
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
      saveCookie(cookieNames.browse, decodeURIComponent(lastBrowse.split('/')[2])),
    ]
    setPreferenceError(saved.some(value => !value))
  }, [language, theme, lastBrowse])
  useEffect(() => {
    const progressSaved = saveProgress(data)
    try {
      // Leave older saves available if the cookie migration was blocked.
      if (saving && progressSaved) localStorage.setItem(dataKey, JSON.stringify({ imports: data.imports }))
      else if (!saving) localStorage.removeItem(dataKey)
      setStorageError(!progressSaved)
    } catch { setStorageError(true) }
  }, [data, saving])

  function begin(method: Method, target?: Target) {
    setPending(target)
    location.hash = `#/collections/${method}`
  }
  function compare(mapping: string, archetype: string) {
    setOverlay({ mapping, archetype })
    location.hash = browseHref(mapping, archetype)
  }
  function finish(profile: Profile) {
    update(previous => ({ ...previous, profile, quiz: profile.source === 'quiz' ? profile : previous.quiz }))
    if (pending) {
      compare(pending.mapping, pending.archetype)
      setPending(undefined)
    } else location.hash = '#/results'
  }
  function copyProfile(profile: Profile, mode: 'manual6' | 'manual24', navigate: boolean) {
    const values = mode === 'manual6' ? profileSummary(profile) : profile.values
    update(previous => ({ ...previous, mode, drafts: { ...previous.drafts, [mode]: { ...values } } }))
    if (navigate) {
      setPending(undefined)
      location.hash = '#/manual'
    }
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
    setPending(undefined)
    setOverlay(undefined)
    setBrowseDrafts({})
    setLastBrowse(homeBrowse)
    if (onBrowse) location.hash = homeBrowse
    setLastInput(undefined)
    setResetCount(count => count + 1)
    setCleared(true)
  }
  function remove(id: string) {
    if (lastBrowse.split('/')[2] === id) setLastBrowse(homeBrowse)
    setStore(previous => ({
      data: { ...previous.data, imports: previous.data.imports.filter(mapping => mapping.id !== id),
        selected: previous.data.selected.filter(selectedId => selectedId !== id) },
      notices: previous.notices.filter(notice => !('id' in notice) || notice.id !== id),
    }))
  }

  const openImport = () => fileInput.current?.click()
  const targetMapping = mappings.find(mapping => mapping.id === pending?.mapping)
  const targetEntry = targetMapping?.archetypes.find(entry => entry.id === pending?.archetype)
  const resume = lastInput ?? (Object.keys(data.answers).length ? 'quiz' : undefined)

  return <>
    <header className="topbar">
      <div className="topbar-inner">
        <a className="brand" href="#/">
          <span className="seal" aria-hidden="true">H</span>
          <span>{i.t('title')}<small>{i.t('subtitle')}</small></span>
        </a>
        <nav aria-label={i.t('nav')}>
          <a href={lastBrowse} aria-current={onBrowse ? 'page' : undefined} onClick={() => setOverlay(undefined)}>{i.t('browse')}</a>
          {resume && <a href={`#/${resume}`} aria-current={page === resume ? 'page' : undefined}>
            {i.t(resume === 'quiz' ? 'quiz' : 'enter')}
          </a>}
          {data.profile && <a href="#/results" aria-current={page === 'results' ? 'page' : undefined}>{i.t('matches')}</a>}
        </nav>
        <div className="preferences">
          <select aria-label={i.t('language')} value={language} onChange={event => setLanguage(event.target.value === 'uk' ? 'uk' : 'en')}>
            <option value="en" lang="en">English</option><option value="uk" lang="uk">Українська</option>
          </select>
          <select aria-label={i.t('theme')} value={theme} onChange={event => setTheme(parseTheme(event.target.value))}>
            {Object.entries(themeLabels).map(([value, label]) => <option key={value} value={value}>{i.t(label)}</option>)}
          </select>
        </div>
      </div>
    </header>
    <main className="container" tabIndex={-1}>
      {onBrowse ? <Browse i={i} mappings={mappings} mappingId={browseId} archetypeId={archetype}
        draft={browseDrafts[browseId]} update={draft => setBrowseDrafts(previous => ({ ...previous, [browseId]: draft }))}
        profile={data.profile} comparing={overlay?.mapping === browseId && overlay.archetype === archetype}
        compare={compare} alone={() => setOverlay(undefined)} request={method => begin(method, overlay)} importButton={openImport} /> :
      page === 'collections' ? <section className="panel picker">
        <h1>{i.t('choose')}</h1>
        <div className="collections">{mappings.map(mapping => <label key={mapping.id}>
          <input type="checkbox" checked={data.selected.includes(mapping.id)} onChange={event => {
            const checked = event.target.checked
            update(previous => ({ ...previous, selected: checked ? [...previous.selected, mapping.id] : previous.selected.filter(value => value !== mapping.id) }))
          }} />
          <span><Name i={i} text={mapping.name} /><small>{i.count(mapping.archetypes.length)}</small></span>
        </label>)}</div>
        {!selected.length && <p role="status">{i.t('selectOne')}</p>}
        <div className="actions"><a className="button" href={collectionMethod === 'results' ? '#/results' : pending ? browseHref(pending.mapping, pending.archetype) : '#/'}>{i.t('back')}</a>
          <button onClick={openImport}>{i.t('import')}</button>
          <button className="primary" disabled={!selected.length} onClick={() => { location.hash = `#/${collectionMethod}` }}>{i.t('continue')}</button></div>
      </section> :
      page === 'quiz' ? <Quiz key={resetCount} i={i} answers={data.answers} page={data.quizPage} setPage={quizPage => update(previous => ({ ...previous, quizPage }))}
        setAnswer={(item, value) => update(previous => ({ ...previous, answers: { ...previous.answers, [item]: value } }))}
        finish={finish} back={() => { location.hash = '#/collections/quiz' }} /> :
      page === 'manual' ? <Manual key={resetCount} i={i} mode={data.mode} scores={data.drafts[data.mode]} quiz={data.quiz}
        setMode={mode => update(previous => ({ ...previous, mode }))}
        update={(axis, value) => update(previous => ({ ...previous, drafts: { ...previous.drafts,
          [previous.mode]: { ...previous.drafts[previous.mode], [axis]: value } } }))}
        finish={finish} back={() => { location.hash = '#/collections/manual' }}
        loadScores={values => copyProfile({ source: 'manual24', values }, 'manual24', false)}
        copy={() => data.quiz && copyProfile(data.quiz, 'manual24', false)}
        copySummary={() => copyProfile({ source: data.mode, values: data.drafts[data.mode] }, 'manual6', false)}
        target={targetMapping && targetEntry ? { model: targetMapping.model, traits: targetEntry.traits } : undefined} /> :
      page === 'results' ? <Results i={i} profile={data.profile} mappings={selected} compare={compare}
        copySummary={() => data.profile && copyProfile(data.profile, 'manual6', true)}
        copyQuiz={data.quiz ? () => copyProfile(data.quiz!, 'manual24', true) : undefined} /> :
      <section className="landing">
        <div className="hero">
          <p className="eyebrow">{i.t('subtitle')}</p>
          <h1>{i.t('title')}</h1><p>{i.t('intro')}</p>
          <a className="button primary" href={lastBrowse} onClick={() => setOverlay(undefined)}>{i.t('browse')}</a>
        </div>
        <div className="start-grid">
          <article className="panel"><h2>{i.t('quiz')}</h2><p>{i.t('quizIntro')}</p><button onClick={() => begin('quiz')}>{i.t('quiz')}</button></article>
          <article className="panel"><h2>{i.t('enter')}</h2><p>{i.t('manualIntro')}</p><button onClick={() => begin('manual')}>{i.t('enter')}</button></article>
        </div>
      </section>}
      <aside className="workspace panel">
        <div className="section-header">
          <h2>{i.t('collection')}</h2>
          <button onClick={openImport}>{i.t('import')}</button>
          <input hidden type="file" accept=".json,application/json" multiple ref={fileInput} aria-label={i.t('import')}
            onChange={event => { void importFiles(Array.from(event.target.files ?? [])); event.currentTarget.value = '' }} />
        </div>
        <p className="muted">{i.t('importHelp')}</p>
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
      </aside>
      <footer className="privacy">
        <label><input type="checkbox" checked={saving} onChange={event => { setSaving(event.target.checked); setCleared(false) }} /> {i.t('save')}</label>
        <p className="muted">{i.t('saveInfo')}</p>
        <button onClick={clear}>{i.t('clear')}</button>
        {cleared && <p role="status">{i.t('cleared')}</p>}
        {(storageError || preferenceError) && <p role="status" className="error">{i.t('saveError')}</p>}
      </footer>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
