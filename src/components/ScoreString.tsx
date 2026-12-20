import { useId, useState, type FormEvent } from 'react'
import { formatScoreString, parseScoreString } from '../core/score-string'
import type { Scores } from '../core/traits'
import type { I18n } from '../i18n'
import { CopyableText } from './CopyableText'

export function ScoreExport({ i, scores }: { i: I18n; scores: Scores }) {
  return <CopyableText i={i} label="scoreStringOutput" action="copyScoreString" text={formatScoreString(scores)} />
}

export function ScoreImport({ i, load }: { i: I18n; load: (scores: Scores) => void }) {
  const id = useId()
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    const values = parseScoreString(input)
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
    <label htmlFor={id}>{i.t('pasteScoreString')}</label>
    <textarea id={id} rows={2} value={input}
      aria-invalid={error || undefined} aria-describedby={error ? `${id}-error` : undefined}
      onChange={event => { setInput(event.target.value); setError(false); setLoaded(false) }} />
    {error && <span className="error" id={`${id}-error`} role="alert">{i.t('invalidScoreString')}</span>}
    <button type="submit" disabled={!input.trim()}>{i.t('loadScoreString')}</button>
    <span role="status">{loaded && i.t('scoreStringLoaded')}</span>
  </form>
}
