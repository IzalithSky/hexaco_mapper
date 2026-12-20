import type { I18n } from '../i18n'
import type { Mapping } from './mapping'
import { byDomain, domains, facetModel } from './traits'

const example: Mapping = {
  schemaVersion: 1,
  id: 'example-fantasy-guild',
  name: { en: 'Fantasy Guild', uk: 'Фентезійна гільдія' },
  model: facetModel,
  archetypes: [{
    id: 'archivist',
    name: { en: 'Archivist', uk: 'Архіваріус' },
    description: {
      en: 'Organises records, checks conflicting accounts and follows clues through forgotten collections.',
      uk: 'Упорядковує записи, звіряє суперечливі свідчення й шукає зачіпки в забутих колекціях.',
    },
    traits: {
      sincerity: [55, 25], fairness: [60, 25], greedAvoidance: [55, 30], modesty: [60, 25],
      fearfulness: [50, 30], anxiety: [45, 30], dependence: [40, 25], sentimentality: [55, 30],
      expressiveness: [40, 25], socialBoldness: [40, 25], sociability: [45, 30], liveliness: [45, 30],
      forgiveness: [55, 30], gentleness: [60, 25], flexibility: [55, 25], patience: [75, 20],
      organisation: [85, 15], diligence: [75, 20], perfectionism: [75, 20], prudence: [80, 20],
      aestheticAppreciation: [65, 25], inquisitiveness: [85, 15], creativity: [60, 25], unconventionality: [55, 25],
    },
  }],
}

export function mappingPrompt(i: I18n) {
  const facetGuide = domains.map(domain => [
    i.trait(domain),
    ...byDomain[domain].map(facet => `- ${facet} — ${i.definition(facet)}`),
  ].join('\n')).join('\n\n')
  const json = JSON.stringify(example, null, 2)

  return i.language === 'uk' ? `Створи файл набору архетипів для застосунку HEXACO Archetypes за моїм завданням нижче. Поверни лише один коректний JSON-об’єкт без Markdown, коментарів або пояснень.

Використай schemaVersion зі значенням 1, model зі значенням "${facetModel}", власний id, name і непорожній масив archetypes. Кожен архетип повинен мати id, name, description і traits. Усі ID мають складатися з малих латинських літер, цифр і одиночних дефісів між групами. Дай набору новий ID, а кожному архетипу — унікальний ID у межах файлу. Для name і description використовуй об’єкти перекладів із непорожніми рядками, як у прикладі з ключами en і uk.

У traits кожного архетипу вкажи всі 24 ключі нижче без додаткових ключів. Значення кожної грані — два числа [центр, допуск]. Центр має бути від 0 до 100 включно, а допуск — більше 0 і не більше 100. Наприклад, [80, 15] задає ціль 80 і діапазон 65–95. Більший допуск охоплює ширший діапазон. Спирайся на описану поведінку й використовуй 50 та ширший допуск, якщо даних бракує. Значення мають передавати інтерпретацію архетипу.

Не підлаштовуй центри чи допуски заради рівномірного статистичного розподілу збігів між архетипами. Немає правила, що кожному архетипу має відповідати однакова кількість людей або що кожним класом у грі має грати однакова кількість гравців. Деякі архетипи можуть відповідати більшій кількості профілів, інші — меншій. Спирайся на характерні риси й поведінку, а не на однакову частоту збігів, симетрію чи штучне покриття простору рис.

Ключі граней та їхні значення

${facetGuide}

Повний приклад файлу з одним архетипом

${json}

Приклади завдань
- Зістав розвідника, архіваріуса й перемовника з фентезійної гільдії.
- Зістав винахідника, інспектора якості й керівника зміни з команди майстерні.

Моє завдання
[Вкажіть тему та перелік персонажів, ролей або архетипів. За потреби додайте описи.]` : `Create a mapping file for the HEXACO Archetypes app from my request below. Return exactly one valid JSON object without Markdown, comments or extra prose.

Use schemaVersion 1, model "${facetModel}", a new id, a name object and a nonempty archetypes array. Each archetype needs id, name, description and traits. IDs use lowercase ASCII letters and digits with single hyphens between groups. Use a new mapping ID and a unique archetype ID for each entry in the file. Use locale dictionaries with nonempty strings for names and descriptions, as shown with en and uk below.

For every archetype, include exactly the 24 facet keys listed below. Each value is a numeric pair [centre, tolerance]. Centre ranges from 0 to 100 inclusive. Tolerance is greater than 0 and at most 100. For example, [80, 15] gives a target of 80 and a tolerance band from 65 to 95. A larger tolerance accepts a wider range. Ground the values in the described behaviour. Use 50 and a wider tolerance when there is little evidence about a facet. Treat the values as interpretations of the archetypes.

Do not adjust centres or tolerances to force an equal statistical distribution of matches across archetypes. There is no rule that equal numbers of people belong to each archetype or that equal numbers of players play each class in a game. Some archetypes may match more profiles and others fewer. Base the mapping on characteristic traits and behaviour, rather than equal match frequencies, symmetry or artificial coverage of the trait space.

Facet keys and meanings

${facetGuide}

Complete JSON example with one archetype

${json}

Example requests
- Map the scout, archivist and negotiator roles of a fantasy guild.
- Map the inventor, quality inspector and shift lead roles of a workshop team.

My request
[Specify the topic and the characters, roles or archetypes to map. Add descriptions if useful.]`
}
