import { useId, useRef, useState } from 'react'
import { formatScoreString, parseScoreString } from '../core/score-string'
import type { Scores } from '../core/traits'
import type { I18n, Message } from '../i18n'

export function ScoreString({ i, scores, onPaste, panel = false }: {
  i: I18n; scores?: Scores; onPaste?: (scores: Scores) => void; panel?: boolean
}) {
  const id = useId()
  const output = useRef<HTMLTextAreaElement>(null)
  const [input, setInput] = useState('')
  const [error, setError] = useState(false)
  const [status, setStatus] = useState<Message>()
  const text = scores && formatScoreString(scores)

  async function copy() {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setStatus('scoreStringCopied')
    } catch {
      output.current?.focus()
      output.current?.select()
      setStatus('scoreStringCopyFallback')
    }
  }
  function paste() {
    const values = parseScoreString(input)
    if (!values) {
      setError(true)
      setStatus(undefined)
      return
    }
    onPaste?.(values)
    setInput('')
    setError(false)
    setStatus('scoreStringLoaded')
  }

  return <details className={panel ? 'panel score-sharing' : 'score-sharing'}>
    <summary>{i.t('shareScores')}</summary>
    {text && <div className="score-string">
      <label htmlFor={`${id}-output`}>{i.t('scoreStringOutput')}</label>
      <textarea id={`${id}-output`} ref={output} rows={2} readOnly value={text} />
      <button type="button" onClick={copy}>{i.t('copyScoreString')}</button>
    </div>}
    {onPaste && <div className="score-string">
      <label htmlFor={`${id}-input`}>{i.t('pasteScoreString')}</label>
      <textarea id={`${id}-input`} rows={2} value={input}
        aria-invalid={error || undefined} aria-describedby={error ? `${id}-error` : undefined}
        onChange={event => { setInput(event.target.value); setError(false); setStatus(undefined) }} />
      {error && <p className="error" id={`${id}-error`} role="alert">{i.t('invalidScoreString')}</p>}
      <button type="button" onClick={paste} disabled={!input.trim()}>{i.t('loadScoreString')}</button>
    </div>}
    <p role="status">{status && i.t(status)}</p>
  </details>
}
