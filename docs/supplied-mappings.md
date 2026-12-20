# Supplied catalogue updates

The Anime catalogue now uses `iconic-anime-characters-hexaco-v2.json` (178 entries), retaining the existing `iconic-anime-characters` mapping ID. The supplied file is copied unchanged.

Added catalogues:

| Mapping | Entries | Supplied facets per entry |
| --- | ---: | ---: |
| Scientists, Philosophers & Inventors | 300 | 14 |
| Historical Political Figures | 501 | 14 |
| World Religions & Mythology | 130 | 24 |

The first two files identify themselves as `ipip-hexaco-24-v1` but omit ten facets per entry. To meet the existing 24-facet schema, missing facets use `[50, 40]`: a neutral centre and broad tolerance, matching the supplied catalogues' convention for unspecified traits. Every supplied centre, tolerance, ID, name and description is preserved. The downloadable built-in files include the completed 24 facets so they can be imported again.

Missing facets in Scientists, Philosophers & Inventors: fairness, greedAvoidance, modesty, anxiety, expressiveness, socialBoldness, liveliness, patience, organisation, perfectionism.

Missing facets in Historical Political Figures: anxiety, dependence, sentimentality, forgiveness, gentleness, flexibility, diligence, perfectionism, prudence, aestheticAppreciation.

These additions use the same affinity formula and selected-category controls as existing catalogues. No frequency balancing was applied.
