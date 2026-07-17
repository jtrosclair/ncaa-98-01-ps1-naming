# NCAA Football 98-2001 Roster Names

Community-maintained, evidence-backed player-name mappings for the NCAA Football 98, 99, 2000, and 2001 game rosters.

The game editions map to real football seasons as follows:

| Game | Real season |
| --- | ---: |
| NCAA 98 | 1997 |
| NCAA 99 | 1998 |
| NCAA 2000 | 1999 |
| NCAA 2001 | 2000 |

## Build

Requires Node.js 20 or newer. Rebuild every named roster and all community exports with one command:

```powershell
npm run build
```

The build is deterministic. It starts from the unnamed game data, applies eligible historical and current source records, checks every applied name against the strict jersey-plus-position rule, and regenerates `_naming_pipeline/community/`.

## Where to find data

- `_naming_pipeline/community/rosters/<season>/named_rosters.json` - complete named export grouped by real season.
- `_naming_pipeline/community/rosters/<season>/raw_rosters.json` - original game roster for that season.
- `_naming_pipeline/community/unnamed_rosters.csv` - all still-unresolved player slots, ready for contribution work.
- `_naming_pipeline/community/sources/<season>/` - accepted, auditable source records.
- `_naming_pipeline/community/source_manifest.csv` - one row per accepted source record and URL.

## Evidence rule

Every name must come from one source row that itself contains the full player name, exact jersey number, and a position. The source and game positions must resolve to the same broad position family. Do not infer from a jersey number, class year, or likely number change. Leave uncertain entries blank.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution format and source standard.

## License

The pipeline code is [MIT licensed](LICENSE). Original roster-name mappings, source metadata, generated exports, and documentation are [CC BY 4.0 licensed](LICENSE-DATA.md), to the extent contributors own the relevant rights. Third-party game material, team marks, and source content are excluded.
