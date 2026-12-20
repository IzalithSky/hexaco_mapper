import { mappingPrompt } from '../core/mapping-prompt'
import type { I18n } from '../i18n'
import { CopyableText } from './CopyableText'

export function MappingPrompt({ i }: { i: I18n }) {
  return <details>
    <summary>{i.t('createMappingWithAI')}</summary>
    <p>{i.t('mappingPromptHelp')}</p>
    <CopyableText key={i.language} i={i} label="mappingPrompt" action="copyMappingPrompt" text={mappingPrompt(i)} rows={9} />
  </details>
}
