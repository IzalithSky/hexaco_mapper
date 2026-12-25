# HEXACO Archetypes

A client-side English and Ukrainian application for browsing archetypes or comparing them with a personality profile. It includes mappings for Dungeons and Dragons 5e, World of Warcraft: Wrath of the Lich King, Lineage 2: The Kamael, Final Fantasy XIV Jobs, Final Fantasy Characters, League of Legends, Naruto: Shippuden, Anime, World Religions & Mythology, SCP Foundation Universe, Harry Potter and Fantastic Beasts, Middle-earth, Iconic Firearms, Ukrainian Culture Characters, and Military Hardware & Combat Vehicles. Take the 240-item IPIP–HEXACO questionnaire, set 24 facet scores with sliders, or import a match link. See the [supplied catalogue notes](docs/supplied-mappings.md) for counts and how missing facets were completed.

## Run locally

Use Node.js 20.19+ or 22.12+ with npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production build goes in `dist/`. Serve that directory with any static HTTP server. The hash routes work without server-side route rewrites. For example, Horizon Walker opens at `#/matches/dungeons-and-dragons-5e/ranger-horizon-walker`.

The home page and top bar offer **Quiz**, **Enter score**, **My scores**, and **Archetypes** in that order. **Archetypes** shows enabled mappings under **Choose a map**. Expand it to see the grid. Use **Available mappings** to choose which ones appear, or use **Select all** and **Deselect all**. Selecting a mapping ranks its archetypes by total score (affinity × archetype quality / 100) and opens the top match by default. Select a row to see affinity and quality, read the description and compare all 24 facets on the same XY graph used in **My scores**. Use **Search Google** to look up the selected archetype in English. The graph connects the scores along the 0–100 horizontal scale and shades the archetype’s tolerance range. When no results are available, each user marker starts at 50. Older six-domain mappings still rank by domain, with each target and tolerance shown across the four corresponding facets. The [implementation spec](docs/HEXACO-Archetypes-Spec.md) describes the affinity formula.

**Quiz** and **Enter score** each open directly and send completed scores to **My scores**. Switch between quiz, manual and imported scores there. Select **Imported scores** to paste a match link and choose **Load scores**. **Copy match link** shares the active profile in the same format as **Archetypes**. Older score strings can still be pasted into the import field. Browser storage and preference cookies retain their existing formats and keys.

Under **Quiz**, choose the full 240-item quiz or the 60-item short quiz. Both use the same IPIP scoring key and 24 facets. The short quiz uses ten items per domain and two or three per facet. It provides rough facet estimates and is an app-selected subset inspired by the design of the published HEXACO-60. It keeps a separate draft and saved result.

The scale at the top of each quiz page explains the ratings from **-2** to **+2**. Open **Manage profiles** in either quiz to name situations such as Work, Friends and Alone. Existing answers apply to all profiles. Use **+** beside a question's ratings to answer separately for each profile. The first profile keeps any rating already given for that question. Adding a profile only adds ratings to questions answered by profile. **Review unanswered items** lists missing ratings by profile. Use **−** to return to one shared answer, choosing which rating to keep if they differ.

Finish once to score every profile independently. **My scores** lets you select a result and use **Copy match link** for it. Editing keeps your last completed scores until you finish again. Deleting a profile also removes its individual ratings and saved result. Previously copied links still open the scores they originally shared.

On **My scores**, enable **Compare quiz and manual scores** to overlay the selected quiz result and the manual result on the same graph. Hover over a facet's row to see both values and the manual-minus-quiz difference.

On **Personal comparison**, completed quiz profiles, submitted manual scores, the loaded imported result and saved people are available automatically. Choose any entry as the baseline, then select another to plot both profiles. The page ranks them by similarity, calculated as 100 minus the average absolute gap across the 24 facets. Add people by name and match link to keep independent snapshots in the existing comparison cookie.

On **Archetypes**, use **Profile for archetype matches** to switch between your available profiles and saved people while keeping the current mapping and filters. A shared link starts with its own scores, and you can switch to a local result from the dropdown. The page shows the closest and least similar matches across the viewer's enabled categories. **Results per list** adjusts both lists and defaults to five. Each category contributes its closest archetype to the first ranking and its least similar archetype to the second. Each row links to its archetype. **Copy match link** creates an Archetypes link with only the 24 facet scores in its URL fragment. The compact encoding covers quiz and slider scores and preserves exact precision for imported scores. Viewers use their local category selections, and opening a link leaves their saved scores and answers intact. Older summary links open the same Archetypes view using the viewer's selections.

On **Archetypes**, **Create share image** previews one PNG with the top five matches from each enabled category, including imported mappings. The image follows your current language and theme, and updates when you change either, your active scores or the enabled categories. Use **Download PNG**, or **Share image** on browsers that support file sharing. Images are generated in your browser. Categories with fewer than five archetypes include every entry.

The app opens in Ukrainian with the RPGUI theme on the first visit. It saves language, theme and the last open mapping in cookies. Quiz profiles, progress and results, manual drafts and submitted scores are saved in local storage. Enable **Keep imported mappings on this device** under **Local data** to retain the imported JSON files. **Clear local data** clears scores, quiz profiles and answers, imports and saved people while keeping your language and theme.

The XP theme uses a custom blue-and-cream palette with beveled controls. The RPGUI theme uses unchanged frame, background and button sprites from [RPGUI](https://github.com/RonenNess/RPGUI/tree/048859e6e1a73bd8f5615555609db098beba4e9c). The upstream project credits Michele Bucelli for the public-domain graphics. Its [license notice](src/assets/rpgui/LICENSE.txt) is included.

## GitHub Pages

Select **GitHub Actions** as the publishing source under **Settings → Pages**. The **Deploy to GitHub Pages** workflow runs the tests and publishes the built site on pushes to `main`. You can also run it manually from the repository’s **Actions** tab.

## Add a mapping

To generate a mapping with AI, open **Create a mapping with AI** on **Archetypes** and copy the prompt. Fill in the request at the end, save the generated JSON as a file and import it.

To edit a mapping by hand

1. Download a built-in catalogue or the [six-domain example](public/mappings/riverward-hexaco.json) from the app.
2. Give the copy a new mapping ID using lowercase ASCII letters, digits and single hyphens between segments. Give every archetype an ID unique within the file. The example intentionally shares an archetype ID with D&D to exercise independent ranking.
3. Edit the locale dictionaries and trait pairs. Use `hexaco-6-v1` for the six domain keys or `ipip-hexaco-24-v1` for all 24 facet keys. Retain JSON number syntax and check the file against the [JSON Schema](public/mappings/mapping.schema.json). The runtime additionally checks mapping and archetype ID uniqueness.
4. Open **Manage mappings** on **Archetypes**. Click **Import mapping** and choose your JSON file. You can import several files together. Imported content can use a single language or additional locale keys.

The built-in mappings use the trait values from the supplied unbalanced editions. Links using the former mapping IDs also open the corresponding mapping.

## Add a language

Extend the language type and detection in `src/core/mapping.ts` and `src/state.ts`. Add the locale, translated UI strings, trait names and trait definitions in `src/i18n.ts`, and add the language option in `src/main.tsx`. Add translated statements under their existing IDs in `src/data/ipip-hexaco.json` and translated names and descriptions in each bundled mapping. Update bundled completeness validation and tests, and verify localized score formatting for the new locale. Keep scoring metadata independent of language.

## Questionnaire provenance

The app’s **Sources & method** page covers the questionnaire, score calculation, archetype affinity and the 16Personalities A/T map.

The source is the public-domain [preliminary IPIP scales for HEXACO-PI](https://ipip.ori.org/newHEXACO_PI_key.htm), corresponding to Ashton, Lee and Goldberg (2007). The [local instrument data](src/data/ipip-hexaco.json) records the version, source, retrieval date and per-item directions. The original 240 English texts and directions were checked against the published key, including items sharing the preceding scoring heading. The [wording review](docs/quiz-wording-review.md) clarifies selected English and Ukrainian statements while retaining previous wording in `originalText` and preserving item IDs and scoring. Ukrainian statements and anchors are project translations. See the [IPIP scoring instructions](https://ipip.ori.org/newScoringInstructions.htm) and [published scale comparison](https://ipip.ori.org/newHEXACO_PI_table.htm).

## Original catalogue audit

These figures describe the original Dungeons and Dragons mapping. Across all 6,903 D&D archetype pairs, there were no identical profiles and no pairs within 5 points root mean square for both centres and spreads. The nearest pair by centres was Knowledge Domain and Order of Scribes, with 8.16 points root mean square between centres and 2.83 between spreads.

The facet-resolution audit used 1,200 synthetic profiles with a Python random seed of 73. It sampled 400 uniform facet profiles, 400 independent Gaussian facet profiles centred at 50 with a standard deviation of 15, and 400 profiles with six uniform domain baselines between 10 and 90 and Gaussian facet noise with a standard deviation of 12. Gaussian values were clipped to 0–100. The test produced 116 distinct winners of 118 candidates. Thief won most often, at 33 of 1,200 profiles. No tuning was applied during implementation. These synthetic checks describe the supplied catalogue and do not establish empirical calibration.
