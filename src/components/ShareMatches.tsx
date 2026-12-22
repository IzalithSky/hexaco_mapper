import { useEffect, useId, useMemo, useState } from 'react'
import { localized, type Mapping } from '../core/mapping'
import type { Profile } from '../core/traits'
import { profileShareLink } from '../core/share-link'
import type { I18n, Message } from '../i18n'
import { shareResults } from '../share/results'
import type { Theme } from '../theme'
import { CopyableText } from './CopyableText'

export function ShareMatches({ i, mappings, profile, neutral, theme }: {
  i: I18n; mappings: Mapping[]; profile: Profile; neutral: boolean; theme: Theme
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [retry, setRetry] = useState(0)
  const [image, setImage] = useState<{ url: string; file: File; version: object }>()
  const [error, setError] = useState(false)
  const [status, setStatus] = useState<Message>()
  const [sharing, setSharing] = useState(false)
  const results = useMemo(() => shareResults(profile, mappings), [profile, mappings])
  const available = !neutral && mappings.length > 0
  const link = neutral ? undefined : profileShareLink(profile.values, location.href)
  const version = useMemo(() => ({}), [results, theme, i.language, retry, open, available])
  const ready = image?.version === version ? image : undefined

  useEffect(() => {
    if (!open || !available) return
    let cancelled = false
    let url: string | undefined
    setError(false)
    setStatus(undefined)
    async function generate() {
      try {
        const { createShareImage } = await import('../share/image')
        const siteUrl = new URL(import.meta.env.BASE_URL, location.href).href
        const blob = await createShareImage(results, i, theme, siteUrl)
        if (cancelled) return
        url = URL.createObjectURL(blob)
        const file = new File([blob], `hexaco-top-5-${theme}-${i.language}.png`, { type: 'image/png' })
        setImage({ url, file, version })
      } catch {
        if (!cancelled) setError(true)
      }
    }
    void generate()
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [open, available, version])

  function download() {
    if (!ready) return
    const link = document.createElement('a')
    link.href = ready.url
    link.download = ready.file.name
    document.body.append(link)
    link.click()
    link.remove()
    setStatus('shareDownloaded')
  }

  async function share() {
    if (!ready) return
    setSharing(true)
    setStatus(undefined)
    try {
      await navigator.share({ files: [ready.file], title: i.t('shareCardTitle') })
      setStatus('shareComplete')
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError')) setStatus('shareFallback')
    } finally { setSharing(false) }
  }

  let canShare = false
  try { canShare = Boolean(ready && navigator.canShare?.({ files: [ready.file] }) && navigator.share) } catch { /* Download is always available. */ }

  return <section className="share-results panel" aria-labelledby={`${id}-heading`}>
    <div className="section-header">
      <div>
        <h2 id={`${id}-heading`}>{i.t('shareHeading')}</h2>
        <p className="muted">{i.t('shareIntro')}</p>
      </div>
      <button type="button" className="primary" aria-expanded={open && available} aria-controls={`${id}-preview`}
        disabled={!available} onClick={() => setOpen(!open)}>
        {i.t(open && available ? 'shareHide' : 'shareCreate')}
      </button>
    </div>
    {link ? <>
      <CopyableText key={link} i={i} label="matchLink" action="copyMatchLink" text={link} />
      <p className="muted">{i.t('matchLinkHelp')}</p>
    </> : <p className="muted">{i.t('shareNeedsScores')}</p>}
    <div id={`${id}-preview`} hidden={!open || !available} aria-busy={open && available && !ready && !error}>
      {error ? <div role="alert">
        <p className="error">{i.t('shareImageError')}</p>
        <button type="button" onClick={() => setRetry(value => value + 1)}>{i.t('shareRetry')}</button>
      </div> : ready ? <>
        <div className="actions share-actions">
          <button type="button" className="primary" onClick={download}>{i.t('shareDownload')}</button>
          {canShare && <button type="button" disabled={sharing} onClick={() => void share()}>{i.t('shareNative')}</button>}
          <span className="muted">PNG · {i.t('shareThemeNote')}</span>
        </div>
        <span role="status">{status && i.t(status)}</span>
        <figure className="share-preview">
          <img src={ready.url} alt={i.t('shareImageAlt')} />
          <figcaption className="share-transcript">
            {results.map(({ mapping, matches }) => <section key={mapping.id}>
              <h3>{localized(mapping.name, i.language).value}</h3>
              <ol>{matches.map(entry => <li key={entry.archetype.id} value={entry.rank}>
                {localized(entry.archetype.name, i.language).value} — {i.affinity(entry.totalScore)}
              </li>)}</ol>
            </section>)}
          </figcaption>
        </figure>
      </> : <p role="status">{i.t('shareGenerating')}</p>}
    </div>
  </section>
}
