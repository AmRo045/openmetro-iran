# Rebuilding the baseline

The read-only source snapshot and row-level crosswalk are outside the publication folder under reference. Stable slugs were assigned by station identity. The importer associates each old row with its reviewed position in the corresponding service, accounting for opposite directions and additions. It uses old coordinates only for differences. Aliases, station records and geometry are regenerated from separate OSM extracts and editorial decisions.

| Line | Added to the file, including older omissions |
|---|---|
| 1 | Shahr-e Aftab, Imam Khomeini Airport, Shahr-e Parand |
| 4 | Allameh Jafari, Mehrabad Terminals 1 & 2, Mehrabad Terminals 4 & 6 |
| 5 | Shahid Fakhrizadeh, Shahid Qasem Soleimani (Hashtgerd) |
| 6 | Kouhsar, Shohada-ye Kan, Shahran, Shahr-e Ziba, Kashani, Kargar, Laleh, Maryam-e Moghaddas, Bahar Shiraz, Sarbaz-e Vatan, Khorasan |
| 7 | Meydan-e Ketab, Dadman, 17 Shahrivar, Takhti Stadium |

The original 122 identities all survive. There are 23 additions. Nineteen old rows have changed Persian display strings, including typography. Nineteen row comparisons across 16 complexes differ by over 100 m. Offsets compare a legacy point with the primary stop reference, which may be on another platform. The crosswalk uses a local planar approximation rounded to meters. Do not equate every difference with an error.

## Replay

From the repository in a fresh extracted delivery run

~~~sh
python -X utf8 scripts/migrate.py
~~~

Python 3.10+ standard library only. Keep the adjacent reference directory intact. The script refuses to reuse an existing sibling replay directory. It writes replay/tehran and replay/crosswalk.csv, leaving reviewed project files untouched. Replay was compared byte for byte with the R01 data and crosswalk on Linux. Newline conventions may differ on Windows. The standard application build needs neither Python nor the reference directory.

The source extracts preserve relation membership, IDs, required tags and way coordinates, excluding user metadata. For each adjacent pair a shortest connected path is found on the chosen direction's rail ways. This avoids treating an off-sequence platform polygon as through track. The resulting 155 shapes contain 2,154 positions counting repeated endpoints. Rendering uses these samples for both directions. The original positional mapping is frozen to this release. For new evidence, edit the reviewed JSON or audit a fresh alignment before importing.
