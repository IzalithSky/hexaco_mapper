import type { I18n, Message } from '../i18n'

export const projectRepository = 'https://github.com/IzalithSky/hexaco_mapper'
const projectDocs = `${projectRepository}/blob/main/docs/`
const sections: { id: string; heading: Message; body: Message; links: [Message, string][] }[] = [
  {
    id: 'questionnaire',
    heading: 'questionnaireMethod',
    body: 'questionnaireMethodText',
    links: [
      ['sourceKey', 'https://ipip.ori.org/newHEXACO_PI_key.htm'],
      ['ipipPublication', 'https://doi.org/10.1016/j.paid.2006.10.027'],
      ['hexaco60Paper', 'https://doi.org/10.1080/00223890902935878'],
      ['sourceTable', 'https://ipip.ori.org/newHEXACO_PI_table.htm'],
      ['wordingReview', projectDocs + 'quiz-wording-review.md'],
    ],
  },
  {
    id: 'scores',
    heading: 'scoreMethod',
    body: 'scoreMethodText',
    links: [
      ['ipipScoring', 'https://ipip.ori.org/newScoringInstructions.htm'],
      ['hexacoScaleDescriptions', 'https://hexaco.org/scaledescriptions'],
      ['hexacoInventory', 'https://www.hexaco.org/hexaco-inventory'],
    ],
  },
  {
    id: 'archetypes',
    heading: 'matchingMethod',
    body: 'matchingMethodText',
    links: [
      ['matchingSpec', projectDocs + 'HEXACO-Archetypes-Spec.md#5-affinity-and-explanation'],
      ['prototypeMatchingResearch', 'https://doi.org/10.1371/journal.pone.0244849'],
      ['hexacoProfileResearch', 'https://doi.org/10.1038/s41562-020-0853-6'],
      ['compositeIndicators', 'https://doi.org/10.1787/9789264043466-en'],
      ['evidenceDiscounting', 'https://doi.org/10.1007/s10115-016-0978-0'],
      ['catalogueNotes', projectDocs + 'supplied-mappings.md'],
    ],
  },
  {
    id: 'personal',
    heading: 'personalComparison',
    body: 'personalComparisonMethod',
    links: [
      ['profileDistanceResearch', 'https://doi.org/10.3389/fpsyg.2018.01009'],
    ],
  },
  {
    id: 'personality-types',
    heading: 'personalityTypesMethod',
    body: 'personalityTypesMethodText',
    links: [
      ['myersBriggsOverview', 'https://www.myersbriggs.org/my-mbti-personality-type/myers-briggs-overview/'],
      ['variantFramework', 'https://www.16personalities.com/articles/our-theory'],
    ],
  },
]

export function Sources({ i }: { i: I18n }) {
  return <article className="panel sources">
    <h1>{i.t('sources')}</h1>
    {sections.map(({ id, heading, body, links }) => <section key={id} aria-labelledby={`source-${id}`}>
      <h2 id={`source-${id}`} tabIndex={-1}>{i.t(heading)}</h2>
      <p>{i.t(body)}</p>
      {id === 'questionnaire' && <p>{i.t('shortQuizMethod')}</p>}
      {id === 'archetypes' && <>
        <p>{i.t('qualityMethodText')}</p>
        <p>{i.t('scoreIndicatorMethod')}</p>
      </>}
      <ul>{links.map(([label, url]) => <li key={label}><a href={url}>{i.t(label)}</a></li>)}</ul>
    </section>)}
  </article>
}
