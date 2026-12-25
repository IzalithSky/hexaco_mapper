# HEXACO Archetypes — implementation specification

**Version 1.5**

The [README](../README.md) describes the current interface. The user journeys and chart requirements below document the earlier design.

The app bundles [Dungeons and Dragons 5e](../src/data/dungeons-and-dragons-5e-hexaco.json) and [World of Warcraft](../src/data/world-of-warcraft-hexaco.json) using the trait values of the former unbalanced variants. Dungeons and Dragons 5e is the default catalogue. The [Lineage 2: The Kamael map](../src/data/lineage2-kamael-classes-hexaco.json) includes 35 classes and uses `[50, 100]` for the ten unspecified facets per class.

Build a bilingual application that lets someone explore fantasy archetypes on their own or discover which archetypes resemble their everyday personality. A single profile can produce a different result in every selected setting. Someone should be able to add a new setting by importing a file without changing the application.

## 1. Product decisions

| Area | Decision |
| --- | --- |
| Platform | Responsive, client-side web app. Follow the existing project stack. For an empty repository, use TypeScript, React and Vite. |
| Languages | English (`en`) and Ukrainian (`uk`) throughout, including the questionnaire and bundled content. |
| Personality input | Full public-domain IPIP–HEXACO questionnaire, six domain sliders or 24 facet sliders. |
| Mapping format | Versioned UTF-8 JSON. One file represents one independently ranked collection of archetypes, called a **mapping**. |
| Built-in content | 118 D&D 5e (2014) subclasses in 13 base classes, including **Ranger → Horizon Walker**. Also include 30 World of Warcraft talent trees and 31 Lineage II professions. Bundle original and Unbalanced variants for all three settings. Support arbitrary imported collections. |
| Main visual | A JRPG-style radar chart with 24 facet spokes or six domain spokes, a centre polygon, and a shaded tolerance band. |
| Interpretation | A creative similarity measure. An affinity of 80/100 is neither a probability nor a clinical assessment. |

The personality questionnaire measures traits. The archetypes are authored interpretations of those traits. Do not claim the software predicts what someone will choose to play.

## 2. User journeys

### A. Explore archetypes without a profile

1. Offer **Browse archetypes** on the first screen alongside **Take the quiz** and **Enter scores**. No account, quiz, sliders or profile required.
2. Let the visitor choose a built-in or imported mapping, search names in either language, and select an archetype. Show its name, setting, short description, radar chart and numeric ranges immediately.
3. Keep this view independent even if a profile already exists. The default chart contains only the archetype. Omit the player polygon, match score, ranking, personalised wording and player legend. Never create a neutral profile to make this screen work.
4. Let visitors move between archetypes without losing search position. Give each one a stable route such as `#/browse/dnd-5e-2014/ranger-horizon-walker`. If an imported mapping is missing on opening a link, offer to load it by ID.
5. Offer **Compare with me** as an explicit action. Reuse the existing profile or ask for an input method, then return to the selected archetype even if it ranks last. Comparison stays on while switching archetypes or collections. **View archetype alone** turns it off without deleting the profile.

### B. Find matches

1. From **Take the quiz** or **Enter scores**, ask **Which archetype collections should we use?** Allow multi-selection, including local imports. Preselect the bundled D&D mapping. Require at least one selection to rank.
2. Collect the profile once. Preserve answers, slider values and selected mappings when navigating back or changing language.
3. Show a clearly labelled result for **every selected mapping** on the same results screen. Each section shows the best match, affinity, scoring resolution and a short reason. Expand it to see all candidates and compare any one with the profile.
4. Let users change mappings without redoing the quiz. Never pool classes across settings into a single ranking. Identical names or IDs in different mappings may coexist.
5. Keep **Browse archetypes** available throughout. Browsing must not change the active result, input method or unfinished quiz.

### C. Enter or adjust traits

- Default to detailed entry with four facets under each domain. Offer six-domain entry. Both modes use labelled sliders with adjacent editable numeric fields. Accept 0–100 inclusive, including decimals. Show 50 as the editable starting point and require an explicit action to use the values.
- Six-domain entry creates a six-value profile. Never invent 24 measured values from six scores. When opening detailed entry for the first time, label its 50s as editable defaults. Keep separate drafts for the two modes.
- Detailed entry and completed quizzes produce 24 scores and a read-only six-domain summary. Allow copying a summary to a separate six-slider draft and copying quiz scores to a detailed draft. Do not overwrite original answers.
- Use the same match link on My scores and Archetypes. Load scores from pasted links and accept versioned score strings for compatibility.
- The comparison preview responds immediately to slider or number changes. The result page must identify the active profile source. Switching the visual between summary and details does not change the scoring method.

## 3. Measurement contract

### Trait identifiers and order

Use these exact, language-independent keys. Clockwise from the top, the chart follows **H E X A C O** domain order. Within each domain, the facet order is fixed.

| Key | English | Українська | Facet keys in order |
| --- | --- | --- | --- |
| H | Honesty–Humility | Чесність і скромність | `sincerity`, `fairness`, `greedAvoidance`, `modesty` |
| E | Emotionality | Емоційність | `fearfulness`, `anxiety`, `dependence`, `sentimentality` |
| X | Extraversion | Екстраверсія | `expressiveness`, `socialBoldness`, `sociability`, `liveliness` |
| A | Agreeableness | Доброзичливість | `forgiveness`, `gentleness`, `flexibility`, `patience` |
| C | Conscientiousness | Сумлінність | `organisation`, `diligence`, `perfectionism`, `prudence` |
| O | Openness to Experience | Відкритість до досвіду | `aestheticAppreciation`, `inquisitiveness`, `creativity`, `unconventionality` |

Use **Expressiveness** for this IPIP instrument. The revised official HEXACO-PI-R uses a different facet, Social Self-Esteem. Do not silently substitute one for the other. Scores here are linear scale values, not population percentiles.

### Questionnaire

- Bundle the [IPIP–HEXACO items and scoring key](https://ipip.ori.org/newHEXACO_PI_key.htm) locally. Use the original 240 English statements, ten per facet. Record source, retrieval date and instrument version. The [IPIP terms](https://ipip.ori.org/) allow reuse and translation. Avoid copying the separately licensed [HEXACO-PI-R](https://hexaco.org/hexaco-inventory).
- Store stable item IDs, facet key, scoring direction and both texts. Keep scoring metadata independent of language and display order. Verify the direction for every row against the published key, including rows that inherit a preceding heading.
- Use a fixed, interleaved sequence. Show progress, 12 items per page, previous/next navigation and a review of unanswered items. No preselected answers. Permit backtracking. Finish only after all 240 answers are present.
- Use the [five-point IPIP response scale](https://ipip.ori.org/newScoringInstructions.htm) from very inaccurate (1) to very accurate (5). Always offer all five labelled options. Score a positive item as `response`, a negative item as `6 - response`.
- Compute `facet = 25 × (mean of its 10 keyed responses − 1)`. Compute each domain as the arithmetic mean of its four facets. Retain full precision for matching.
- Provide source attribution and link to the [published scale comparison](https://ipip.ori.org/newHEXACO_PI_table.htm). Describe the Ukrainian translation as a project translation unless independently validated. Review negation, idioms and response anchors in both languages. Do not replace the quiz with invented fantasy questions.

## 4. Mapping files

Use JSON so a mapping can carry translations, metadata and all trait parameters together. Ship a downloadable example and a JSON Schema. Apply the same validation and scoring code to bundled and imported mappings. The following extract is a valid one-entry test fixture with the same mapping ID as the bundled catalogue. Test it in isolation. Do not import the fixture alongside the full catalogue under that ID.

```json
{
  "schemaVersion": 1,
  "id": "dnd-5e-2014",
  "name": {
    "en": "D&D 5e (2014) · Classes and subclasses",
    "uk": "D&D 5e (2014) · Класи та підкласи"
  },
  "model": "ipip-hexaco-24-v1",
  "archetypes": [
    {
      "id": "ranger-horizon-walker",
      "name": {
        "en": "Ranger → Horizon Walker",
        "uk": "Слідопит → Мандрівник обріїв"
      },
      "description": {
        "en": "Tracks down unfamiliar crossings, learns the terrain beyond them and watches what comes back through.",
        "uk": "Відшукує невідомі переходи, вивчає місцевість по той бік і пильнує, що повертається крізь них."
      },
      "traits": {
        "sincerity": [60, 35],
        "fairness": [60, 35],
        "greedAvoidance": [65, 30],
        "modesty": [55, 35],
        "fearfulness": [20, 15],
        "anxiety": [35, 25],
        "dependence": [15, 15],
        "sentimentality": [55, 35],
        "expressiveness": [50, 30],
        "socialBoldness": [60, 30],
        "sociability": [45, 40],
        "liveliness": [70, 25],
        "forgiveness": [55, 35],
        "gentleness": [50, 35],
        "flexibility": [60, 30],
        "patience": [65, 25],
        "organisation": [55, 30],
        "diligence": [70, 25],
        "perfectionism": [50, 35],
        "prudence": [60, 30],
        "aestheticAppreciation": [80, 20],
        "inquisitiveness": [95, 10],
        "creativity": [70, 25],
        "unconventionality": [85, 15]
      }
    }
  ]
}
```

### Contract and error handling

- Each trait is a numeric pair `[centre, spread]`. The centre is the ideal score. The spread describes tolerance in score points. Narrower spreads make departures matter more. Require finite numbers, `0 ≤ centre ≤ 100` and `0 < spread ≤ 100`. Allow a band to extend past 0 or 100.
- A file uses one model. For `ipip-hexaco-24-v1`, require exactly the 24 facet keys above on every class. For `hexaco-6-v1`, require exactly `H,E,X,A,C,O`. The complete traits object for a six-domain example could be `{"H":[60,25],"E":[30,20],"X":[50,35],"A":[55,25],"C":[65,25],"O":[90,10]}`.
- Require a nonempty archetype array, integer schema version 1 and IDs matching `^[a-z0-9]+(-[a-z0-9]+)*$`. Mapping IDs are unique across loaded files. Class IDs are unique inside a file. Address a class by the pair of IDs.
- Names and descriptions are plain-text locale dictionaries with at least one nonempty entry. Require both languages for bundled content. Allow other locale keys for imports. Reject missing required fields, unrecognised model versions, unsupported trait keys and invalid pairs. Never silently fill missing traits.
- Allow selecting several local files at once. Validate each independently. A bad file must leave existing mappings, valid siblings and the current profile intact. Report the file, class, property path and corrective action in the selected language. Reject duplicate mapping IDs with an option to explicitly replace an imported mapping. Protect bundled mappings from replacement.
- Treat all imported strings as untrusted plain text. Never evaluate scripts, inject HTML or fetch resources identified by the file. Allow removing an imported mapping without clearing the profile.
- Export each bundled mapping as editable JSON. Document how to change IDs and edit a copy to create new settings. Imports require no build, server or code changes.

## 5. Affinity and explanation

An archetype is a soft region in trait space. Version 1 uses an independent spread per axis. Keep the scorer pure, deterministic and separate from rendering. Use all available dimensions at the highest resolution shared by the profile and mapping.

| Profile | Mapping | Match on |
| --- | --- | --- |
| Quiz or 24 sliders | 24 facets | All 24 facets |
| Quiz or 24 sliders | 6 domains | Six profile domain means against six class domains |
| 6 sliders | 24 facets | Six profile values against six summarised class domains |
| 6 sliders | 6 domains | The six supplied values on both sides |

For a 24-facet archetype, derive each domain centre as the mean of the four centres and its display tolerance as the mean of the four spreads. This is a design convention for displaying and matching coarse profiles. It is not an estimate of a population standard deviation. Use this same summary in every six-axis chart.

For the shared axes, calculate the following. Here `exp` is the natural exponential.

```text
deviation[i] = (profile[i] - centre[i]) / spread[i]
meanSquaredDeviation = mean(deviation[i]²)
affinity = 100 × exp(-0.5 × meanSquaredDeviation)
```

- Show affinity and quality in the selected archetype view. Display only the total score in ranked lists. Sort descending by unrounded total, display one decimal, and assign a joint rank to equal totals, using ascending archetype ID for stable ordering. Locale changes cannot break ties.
- The band has soft edges. Crossing it incurs no sudden penalty. An exact match to the centres has affinity 100. Being one spread away on every axis scores about 60.65. Never rescale results to force a winner to 100.
- Explain matches using the most distinctive aligned trait and largest absolute standardised difference. For the aligned trait, choose the smallest spread among axes within one spread, breaking ties by smallest absolute deviation and then canonical order. If none qualifies, report the closest trait. Suppress mismatch wording on a perfect match.
- Display the exact trait, player value and class centre ± spread behind each explanation. A 24-facet chart can distinguish profiles with identical domain averages. For comparisons across resolutions, offer a six-domain chart for both plotted layers and a facet chart for the layer with facet values.
- Broad spreads can favour generalists. Before release, inspect the bundled catalogue for near-duplicate profiles and classes that dominate a diverse test set. Document any tuning. Do not imply empirical calibration.

### Archetype quality and top-five highlights

Quality is the mean of `100 − tolerance` over the map's native axes. Each facet in a facet map or domain in a domain map contributes equally. The score uses fixed endpoints, so it depends only on the archetype. It is 0 when every tolerance is 100 and tends to 100 as tolerances approach zero. Version 1 accepts positive tolerances. Quality reflects the precision specified by the map author. It does not establish that the author's trait estimates are accurate.

A map's overall quality is the arithmetic mean of its archetypes' quality scores. Each archetype contributes equally, including those with zero quality.

The catalogue, shared results and closest highlights all use the same total score. The least-similar highlights use the mismatch score.

```text
total score = affinity × (quality / 100)
least-similar score = (100 − affinity) × (quality / 100)
```

The product scales both directions by the same quality factor. Each score is capped at the archetype's quality. Zero-quality archetypes have a catalogue total of zero and are omitted from the cross-map highlights. Each selected map contributes its highest scorer in each direction. The app shows up to the chosen number of maps per list, with five as the default. Sort descending on full precision, breaking ties by map ID and archetype ID.

Quality indicators flag scores below 40 or at least 70. For match indicators, an affinity below `100 × exp(−0.5)` marks a weak fit. Quality of at least 70 and affinity of at least `100 × exp(−0.125)` mark a strong match. Least-similar highlights use the same cutoffs on `100 − affinity`. These display rules use unrounded scores. They do not change ranking or imply statistical significance.

The quality calculation uses fixed-range linear normalization and equal weighting. The ranking calculation adapts the reliability-discounting principle to the app's affinity scale. [OECD/JRC composite indicators handbook](https://doi.org/10.1787/9789264043466-en) · [Reliability discounting](https://doi.org/10.1007/s10115-016-0978-0)

## 6. Visual design

Make the radar chart the focal point of a readable fantasy character sheet. Use restrained ornamentation, legible numbers and no game artwork dependency.

| Element | Behaviour |
| --- | --- |
| Axes | H or H1 at 12 o’clock, then the remaining domain or facet labels clockwise. Centre 0, outer edge 100. Use fixed rings at 20-point intervals. Never rescale for a class. |
| Archetype | Dashed gold centre polygon. Shade the area between `max(0, centre − spread)` and `min(100, centre + spread)` on each spoke. Keep unclipped parameters in the details. |
| Player | Solid teal polygon and circular markers, visible only in comparison mode. The legend reflects the visible layers. |
| Details | Provide an accessible numeric table and horizontal range bars grouped by the six domains. Show all 24 facets when the mapping provides them. Omit unavailable player facets. A six-domain mapping only has six rows. |
| Interaction | Hover, focus or tap an axis for its full translated label, centre, spread and available player score. Support manual editing through sliders and numeric fields. Dragging radar vertices is optional for six-domain entry only. |
| Small screens | Keep chart proportions fixed. Use short labels with an adjacent translated key when long labels would collide. Support keyboard and touch, visible focus, reduced motion and distinguishing marks beyond colour. |

For a quick test of the six-domain view, the example Horizon Walker has domain centres **60, 31.25, 56.25, 57.5, 58.75, 82.5** in HEXACO order. Standalone and comparison views must draw exactly the same gold shape.

## 7. Localisation and state

- Offer **English / Українська** on every screen. Pick the saved preference first, then a supported browser language, then English. Use `uk` for Ukrainian and `uk-UA` for regional number formatting. Update document language and translated page titles.
- Translate every bundled string, including prompts, all 240 statements, five response anchors, chart legends, trait definitions, accessibility labels, explanations, empty states, validation errors, class names and descriptions. Use message templates and plural rules. Preserve game names where appropriate.
- For imported content, fall back per field from the selected language to English, then the first supplied nonempty translation. Show which language is being used when falling back. Built-in content must pass translation completeness tests.
- Accept locale-appropriate decimal input such as `62,5` in Ukrainian. JSON always stores numbers in standard JSON syntax. Never key data by translated labels.
- Persist language, theme and collection choices in cookies. Persist quiz progress and scores automatically in browser storage. Keep imported JSON files in memory by default and offer optional local storage for them. Keep scoring in the browser. Explain what survives a reload and provide a clear local-data action. Never put answers or scores into URLs.

| English | Українська |
| --- | --- |
| Browse archetypes | Переглянути архетипи |
| Take the quiz | Пройти тест |
| Enter scores | Ввести бали |
| Import mapping | Імпортувати набір архетипів |
| Compare with me | Порівняти зі мною |
| View archetype alone | Показати лише архетип |
| Your matches | Ваші збіги |

## 8. Implementation sequence and content

1. Implement the trait registry, schema, validation, scoring and tests. Keep the scoring layer independent of any fantasy setting.
2. Build standalone browsing and the accessible chart using the complete Horizon Walker example. Include a second, small original six-domain file for import tests.
3. Add manual entry, independent multi-mapping results and the comparison overlay.
4. Integrate the complete questionnaire, progress handling and local-save controls. Develop all views in both languages from the start.
5. Load all 118 entries from `dungeons-and-dragons-5e-hexaco.json`. Display names verbatim as **Base class → Subclass** in the chosen locale. The base class groups results for browsing only. Never score it independently. Rank all subclasses directly, allowing multiple matches from one family. For this pack, split the localised name on the first literal ` → ` for the optional base class filter. The shared importer must also support arbitrary names without a separator.
6. Validate D&D 5e (2014) against the following roster totals. Load all three collections on first launch and rank each independently.

| Base class | Count | Base class | Count |
| --- | ---: | --- | ---: |
| Artificer | 4 | Barbarian | 9 |
| Bard | 8 | Cleric | 14 |
| Druid | 7 | Fighter | 10 |
| Monk | 10 | Paladin | 9 |
| Ranger | 8 | Rogue | 9 |
| Sorcerer | 8 | Warlock | 9 |
| Wizard | 13 | **Total** | **118** |

### Catalogue provenance

The roster follows the [2014-era sourcebook index](https://rpg.stackexchange.com/questions/125278/what-are-the-official-wotc-published-classes-and-subclasses-in-5e/125279) plus [Lunar Sorcery](https://marketplace.dndbeyond.com/settings/dragonlance-shadow-of-the-dragon-queen) and [Path of the Giant](https://www.dndbeyond.com/posts/1533-path-of-the-giant-barbarian-hurl-your-enemies-with). It includes the two Dungeon Master’s Guide options, Death Domain and Oathbreaker. Count reprints and alternate names once. Exclude playtest, third-party and 2024 revisions. See also [Horizon Walker in Xanathar’s Guide](https://www.dndbeyond.com/posts/70-new-horizon-walker-in-xanathars-guide-to).

The bilingual descriptions and Ukrainian names are project interpretations. The facet centres and spreads are authored for character matching. Their values do not come from player research. Tolerances were checked against synthetic profiles to reduce the tendency of generalists to win across the board. Keep the supplied values intact when loading the file. Horizon Walker retains the original test values.

## 9. Acceptance tests

| ID | Reproducible check | Expected result |
| --- | --- | --- |
| A1 | Open Horizon Walker from a fresh session. | 24 axes, class band and 24 facet rows appear. No player data, score or questionnaire prompt appears. |
| A2 | Create a profile, compare with a low-ranked class, switch archetypes and collections, then return to standalone. | Comparison stays on as you browse. Turning it off leaves the last class selected and removes the player overlay. No input is lost. |
| A3 | Select D&D and an imported six-domain mapping with overlapping class IDs. | One ranking per mapping from one profile. Removing a mapping leaves the other ranking unchanged. |
| A4 | Test the questionnaire key with all neutral responses, then with all keyed maxima and minima. | Every facet is 50, then 100, then 0. A single positive or reversed response changes only its own facet and parent domain. |
| A5 | Leave one item unanswered, change language, navigate back and finish. | The missing item is identified. Existing answers, order, progress and scoring direction survive. |
| A6 | Use the example centres as the detailed player profile. Move only inquisitiveness from 95 to 85. | Affinity moves from 100 to approximately 97.94. The detail view displays affinity 97.9. |
| A7 | Use the six example domain centres as a manual profile. | The example has affinity 100 at six-domain resolution. No player facet data appears. |
| A8 | Import invalid JSON, a duplicate ID, an unknown facet and a zero spread alongside a valid mapping. | Each invalid file gives a localised actionable error. The valid file loads. Existing mappings stay intact. |
| A9 | Switch between English and Ukrainian on each route. Test narrow mobile and desktop layouts, keyboard-only navigation and Ukrainian decimal entry. | All bundled content is translated. Labels remain legible, scores remain stable and every action is accessible. |
| A10 | Load an English-only imported class in Ukrainian, then a class with markup in its name. | Fallback language is identified and markup displays as inert text. |
| A11 | Test equal scores, a single-class mapping and a 120-class fixture. | Ties are stable, scores are absolute and every archetype is reachable. |
| A12 | Reload during quiz and score entry, toggle saving imported files, then clear data. | The browser restores quiz progress, scores and collection choices. Imported JSON files persist when their local-save option is enabled. Clearing removes progress and imports. |
| A13 | Give two detailed profiles identical domain means by swapping two different facet values in the same domain of the example. | Their facet polygons differ even though their domain averages are identical. Only the unchanged profile is a perfect 24-facet match. |
| A14 | Change the selected language while editing the manual profile. Select different mappings, then go back. | The active draft, mode and chosen mappings survive. New labels never change numeric values. |
| A15 | Load the bundled file and search for “Horizon Walker” and “Мандрівник обріїв”. | Both searches open the same Ranger subclass. Exactly 118 subclasses are available across 13 groups, with no standalone base-class matches. |

## 10. Definition of done

Deliver the runnable app, two complete locales, bundled class catalogue, quiz data and provenance, JSON Schema, downloadable example, second import fixture, automated tests and a README. Document setup, build, test commands and how to add a mapping or language. Run the production build and tests, exercise both locales at mobile and desktop widths, and report actual results and outstanding limitations. Do not silently substitute placeholder questions, random class scores or incomplete translations.
