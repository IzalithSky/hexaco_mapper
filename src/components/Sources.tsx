import type { I18n, Message } from '../i18n'

const projectDocs = 'https://github.com/IzalithSky/hexaco_mapper/blob/main/docs/'
const sections: { heading: Message; body: Message; links: [Message, string][] }[] = [
  {
    heading: 'questionnaireMethod',
    body: 'questionnaireMethodText',
    links: [
      ['sourceKey', 'https://ipip.ori.org/newHEXACO_PI_key.htm'],
      ['ipipPublication', 'https://doi.org/10.1016/j.paid.2006.10.027'],
      ['sourceTable', 'https://ipip.ori.org/newHEXACO_PI_table.htm'],
      ['wordingReview', projectDocs + 'quiz-wording-review.md'],
    ],
  },
  {
    heading: 'scoreMethod',
    body: 'scoreMethodText',
    links: [
      ['ipipScoring', 'https://ipip.ori.org/newScoringInstructions.htm'],
      ['hexacoScaleDescriptions', 'https://hexaco.org/scaledescriptions'],
      ['hexacoInventory', 'https://www.hexaco.org/hexaco-inventory'],
    ],
  },
  {
    heading: 'matchingMethod',
    body: 'matchingMethodText',
    links: [
      ['matchingSpec', projectDocs + 'HEXACO-Archetypes-Spec.md#5-affinity-and-explanation'],
      ['catalogueNotes', projectDocs + 'supplied-mappings.md'],
    ],
  },
  {
    heading: 'personalComparison',
    body: 'personalComparisonMethod',
    links: [
      ['profileDistanceResearch', 'https://doi.org/10.3389/fpsyg.2018.01009'],
    ],
  },
  {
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
    {sections.map(({ heading, body, links }) => <section key={heading} aria-labelledby={heading}>
      <h2 id={heading}>{i.t(heading)}</h2>
      <p>{i.t(body)}</p>
      <ul>{links.map(([label, url]) => <li key={label}><a href={url}>{i.t(label)}</a></li>)}</ul>
    </section>)}
  </article>
}
