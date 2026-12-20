# HEXACO Archetypes

A client-side English and Ukrainian application for browsing fantasy archetypes or comparing them with a personality profile. It includes 118 D&D 5e (2014) subclasses, 30 World of Warcraft: Wrath of the Lich King talent trees, and 31 Lineage II: Interlude professions. Enter scores at six-domain or 24-facet resolution, or take the 240-item IPIP–HEXACO questionnaire.

## Run locally

Use Node.js 20.19+ or 22.12+ with npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production build goes in `dist/`. Serve that directory with any static HTTP server. The hash routes work without server-side route rewrites. For example, Horizon Walker opens at `#/browse/dnd-5e-2014/ranger-horizon-walker`.

The six built-in collections are available in **Browse archetypes** and the collection picker. Each game has its original collection and a separate **Unbalanced** variant. D&D is preselected for new profiles. Each selected collection gets its own ranking. Radar charts show the 24 facets where available, with a six-domain view for comparisons that mix the two resolutions. **Compare with me** stays on as you browse other archetypes and collections until you choose **View archetype alone**. The affinity formula and interpretation are described in the [implementation spec](docs/HEXACO-Archetypes-Spec.md).

The app saves language, theme and collection choices in cookies. Quiz answers, progress and scores are saved in browser storage on the same device. Enable **Keep imported mappings on this device** to retain the imported JSON files in browser storage. **Clear local data** clears scores, answers, imports and collection choices while keeping your language and theme.

Manual entry opens with **24 facets** for new users. Open **Share 24 scores** in manual entry or on 24-facet results to copy a score string. On another device, open the same section in manual entry, paste the string, and choose **Load scores**. Review the draft and choose **Use these scores** to calculate matches. The string contains only the 24 facet values in HEXACO order, with the `ipip-hexaco-24-v1:` prefix and a JSON array.

The XP theme uses a custom blue-and-cream palette with beveled controls. The RPGUI theme uses unchanged frame, background and button sprites from [RPGUI](https://github.com/RonenNess/RPGUI/tree/048859e6e1a73bd8f5615555609db098beba4e9c). The upstream project credits Michele Bucelli for the public-domain graphics. Its [license notice](src/assets/rpgui/LICENSE.txt) is included.

## Add a mapping

1. Download a built-in catalogue or the [six-domain example](public/mappings/riverward-hexaco.json) from the app.
2. Give the copy a new mapping ID using lowercase ASCII letters, digits and single hyphens between segments. Give every archetype an ID unique within the file. The example intentionally shares an archetype ID with D&D to exercise independent ranking.
3. Edit the locale dictionaries and trait pairs. Use `hexaco-6-v1` for the six domain keys or `ipip-hexaco-24-v1` for all 24 facet keys. Retain JSON number syntax and check the file against the [JSON Schema](public/mappings/mapping.schema.json). The runtime additionally checks mapping and archetype ID uniqueness.
4. Click **Import mapping** and choose your JSON file. You can import several files together. Imported content can use a single language or additional locale keys.

Saved imports of the original [Lineage II](src/data/lineage-2-c6-hexaco.json) and [World of Warcraft](src/data/wow-wotlk-hexaco.json) files now use the built-in versions. Saved custom variants with either ID are kept under a distinct ID, with their selection carried over.

## Add a language

Extend the language type and detection in `src/core/mapping.ts` and `src/state.ts`. Add the locale, translated UI strings, trait names and trait definitions in `src/i18n.ts`, and add the language option in `src/main.tsx`. Add translated statements under their existing IDs in `src/data/ipip-hexaco.json` and translated names and descriptions in each bundled mapping. Update bundled completeness validation and tests, and verify number formatting and decimal input for the new locale. Keep scoring metadata independent of language.

## Questionnaire provenance

The source is the public-domain [preliminary IPIP scales for HEXACO-PI](https://ipip.ori.org/newHEXACO_PI_key.htm), corresponding to Ashton, Lee and Goldberg (2007). The [local instrument data](src/data/ipip-hexaco.json) records the version, source, retrieval date and per-item directions. All 240 English texts and directions were checked against the published key, including items sharing the preceding scoring heading. Ukrainian statements and anchors are project translations. See the [IPIP scoring instructions](https://ipip.ori.org/newScoringInstructions.htm) and [published scale comparison](https://ipip.ori.org/newHEXACO_PI_table.htm).

## Catalogue audit

The supplied trait values were retained. Across all 6,903 D&D archetype pairs, there were no identical profiles and no pairs within 5 points root mean square for both centres and spreads. The nearest pair by centres was Knowledge Domain and Order of Scribes, with 8.16 points root mean square between centres and 2.83 between spreads.

The facet-resolution audit used 1,200 synthetic profiles with a Python random seed of 73. It sampled 400 uniform facet profiles, 400 independent Gaussian facet profiles centred at 50 with a standard deviation of 15, and 400 profiles with six uniform domain baselines between 10 and 90 and Gaussian facet noise with a standard deviation of 12. Gaussian values were clipped to 0–100. The test produced 116 distinct winners of 118 candidates. Thief won most often, at 33 of 1,200 profiles. No tuning was applied during implementation. These synthetic checks describe the supplied catalogue and do not establish empirical calibration.
