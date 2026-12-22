import { useId, useState, type FormEvent } from 'react'
import { parseScoreString } from '../core/score-string'
import { readProfileLink } from '../core/share-link'
import type { Scores } from '../core/traits'
import type { I18n } from '../i18n'

export function ScoreImport({ i, load }: { i: I18n; load: (scores: Scores) => void }) {
  const id = useId()
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    const values = readProfileLink(input, location.href) ?? parseScoreString(input)
    if (!values) {
      setError(true)
      return
    }
    load(values)
    setInput('')
    setError(false)
    setLoaded(true)
  }

  return <form className="score-string" onSubmit={submit}>
    <label htmlFor={id}>{i.t('pasteMatchLink')}</label>
    <textarea id={id} rows={2} value={input}
      aria-invalid={error || undefined} aria-describedby={error ? `${id}-error` : undefined}
      onChange={event => { setInput(event.target.value); setError(false); setLoaded(false) }} />
    {error && <span className="error" id={`${id}-error`} role="alert">{i.t('invalidMatchLink')}</span>}
    <button type="submit" disabled={!input.trim()}>{i.t('loadScoreString')}</button>
    <span role="status">{loaded && i.t('scoreStringLoaded')}</span>
  </form>
}
