import { useRef, useState, type FormEvent } from 'react'
import { profileNameIssue, removeQuizProfile, type QuizDraft, type QuizProfile } from '../core/situational-quiz'
import type { I18n } from '../i18n'

export function QuizProfiles({ i, profiles, change }: {
  i: I18n; profiles: QuizProfile[]; change: (edit: (draft: QuizDraft) => QuizDraft) => void
}) {
  const [editing, setEditing] = useState<string>()
  const [name, setName] = useState('')
  const [error, setError] = useState<ReturnType<typeof profileNameIssue>>()
  const input = useRef<HTMLInputElement>(null)

  function reset(profileId?: string) {
    setEditing(undefined)
    setName('')
    setError(undefined)
    if (profileId) document.getElementById(`rename-${profileId}`)?.focus()
    else input.current?.focus()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    const issue = profileNameIssue(profiles, name, editing)
    if (issue) {
      setError(issue)
      input.current?.focus()
      return
    }
    const label = name.trim()
    const id = editing ?? crypto.getRandomValues(new Uint32Array(4)).join('-')
    change(draft => ({
      ...draft,
      profiles: editing ? draft.profiles.map(profile => profile.id === editing ? { ...profile, name: label } : profile)
        : [...draft.profiles, { id, name: label }],
    }))
    reset(editing)
  }

  return <details className="quiz-profiles">
    <summary>{i.t('manageProfiles')}</summary>
    <p className="muted">{i.t('profileHelp')}</p>
    {!!profiles.length && <ul className="quiz-profile-list">
      {profiles.map(profile => <li key={profile.id}>
        <span>{profile.name}</span>
        <button type="button" id={`rename-${profile.id}`} aria-label={i.t('renameNamedProfile', { name: profile.name })}
          onClick={() => {
            setEditing(profile.id)
            setName(profile.name)
            setError(undefined)
            input.current?.focus()
          }}>{i.t('renameProfile')}</button>
        <button type="button" onClick={() => {
          if (!window.confirm(i.t('deleteProfileConfirm', { name: profile.name }))) return
          change(draft => removeQuizProfile(draft, profile.id))
          reset()
        }}>{i.t('remove', { name: profile.name })}</button>
      </li>)}
    </ul>}
    <form className="quiz-profile-form" onSubmit={submit}>
      <label htmlFor="quiz-profile-name">{i.t('quizProfileName')}</label>
      <input ref={input} id="quiz-profile-name" type="text" value={name} aria-invalid={Boolean(error)}
        aria-describedby={error ? 'quiz-profile-error' : undefined}
        onChange={event => { setName(event.target.value); setError(undefined) }} />
      <button type="submit">{i.t(editing ? 'comparisonSave' : 'addProfile')}</button>
      {editing && <button type="button" onClick={() => reset(editing)}>{i.t('comparisonCancel')}</button>}
      {error && <p id="quiz-profile-error" className="error" role="alert">{i.t(error)}</p>}
    </form>
  </details>
}
