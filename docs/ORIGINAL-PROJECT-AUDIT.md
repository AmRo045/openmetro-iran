# December 2022 audit

The supplied ZIP identifies commit 27aee4b91f6e56974bc94a397a443079de5dd1b9, dated 16 December 2022. Its README is the general Create React App guide. There is no project-level data license or coordinate provenance. The two unchanged JSON files are in the delivery's separate reference directory.

React 18, react-scripts 5, Tailwind, DaisyUI and svg-pan-zoom render one SVG. App applies dark on each effect. The switch changes the theme but the root effect can override it. The header has a Persian title and an unconnected search input. The guide and line colors offer useful orientation. Variable fonts were referenced by name. No local font binary, journey graph, schema or bilingual controller was present.

| Line | Rows | Old order | Audit |
|---|---:|---|---|
| 1 | 29 | Kahrizak → Tajrish | Missing the airport branch. Ali Abad is displaced by about 2.2 km. |
| 2 | 22 | Farhangsara → Sadeghiyeh | Shadman is spelled differently on Line 4. |
| 3 | 25 | Azadegan → Ghaem | Mirza-ye Shirazi was labeled میدان شیرازی. |
| 4 | 19 | Kolahdooz → Eram | Jafari and the Mehrabad branch are absent. |
| 5 | 11 | Golshahr → Sadeghiyeh | Hashtgerd corridor absent. Garmdarreh needs review. |
| 6 | 15 | Dowlat Abad → Sattari | Missing intermediate and western stops. The list alone did not establish the date through service began. |
| 7 | 18 | Basij → Sanat | Misses 17 Shahrivar between Doulab and Ghiyam, both northern additions and Takhti. |

All 139 source rows say open. Seventeen repeated Persian names reduce to 122 complexes after alignment with station order. Manually applied intersection flags choose a drawing variant, without modeling permitted transfers. The two Shademan points differ by roughly 30 m. No surviving adjacent pair was found in the wrong relative order after accounting for reversed directions and insertions. Reversal alone is harmless for bidirectional service.

The old longitude and latitude denominators independently filled 4096 pixels. Bounds span about 64.2 km east to west and 46.9 km north to south. A square squeezes the horizontal direction to about 73% of its proper scale relative to the vertical. Latitude keys were reversed to put north at the top. The distance function returned a string in km, although a caller named it distanceInMeter. Hard-coded nameTransform values scaled with the drawing. The new implementation keeps real locations, north-up navigation, terminal colors, the legend concept and both themes, while deriving label positions at each view.
