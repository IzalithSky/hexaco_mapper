import { useId, useRef, useState } from 'react'
import type { I18n, Message } from '../i18n'

export function CopyableText({ i, label, action, text, rows = 2 }: {
  i: I18n; label: Message; action: Message; text: string; rows?: number
}) {
  const id = useId()
  const output = useRef<HTMLTextAreaElement>(null)
  const [status, setStatus] = useState<Message>()

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('textCopied')
    } catch {
      output.current?.focus()
      output.current?.select()
      setStatus('textCopyFallback')
    }
  }

  return <div className="copyable-text">
    <div className="section-header">
      <label htmlFor={id}>{i.t(label)}</label>
      <button type="button" onClick={copy}>{i.t(action)}</button>
    </div>
    <textarea id={id} ref={output} rows={rows} readOnly value={text} />
    <span role="status">{status && i.t(status)}</span>
  </div>
}
