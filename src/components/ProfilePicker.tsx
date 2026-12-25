import { profileLabel, profileSources, sourceLabels, type AvailableProfile } from '../available-profiles'
import type { I18n, Message } from '../i18n'

export function ProfilePicker({ i, label, entries, value, select, linked = false }: {
  i: I18n; label: Message; entries: AvailableProfile[]; value: string
  select: (id: string) => void; linked?: boolean
}) {
  return <label className="profile-picker">
    <span>{i.t(label)}</span>
    <select value={value} onChange={event => select(event.target.value)}>
      {linked && <option value="linked">{i.t('linkedSource')}</option>}
      {profileSources.map(source => {
        const group = entries.filter(entry => entry.source === source)
        return group.length > 0 && <optgroup key={source} label={i.t(sourceLabels[source])}>
          {group.map(entry => <option value={entry.id} key={entry.id}>{profileLabel(i, entry, true)}</option>)}
        </optgroup>
      })}
    </select>
  </label>
}
