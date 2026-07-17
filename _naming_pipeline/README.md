# NCAA 98-01 roster naming pipeline

Run one command from the repository root to rebuild all named exports and all community data:

```powershell
node _naming_pipeline/compile_all_rosters.mjs
```

The game-to-season map is fixed: NCAA 98 = 1997, NCAA 99 = 1998, NCAA 2000 = 1999, and NCAA 2001 = 2000.

## Community contribution data

The compiler regenerates `_naming_pipeline/community/` on every run:

- `sources/<season>/`: accepted source records grouped by real football season, including historical teams.
- `source_manifest.csv`: one auditable source record per row, with URL, type, and source filename.
- `unnamed_rosters.csv`: the complete contribution queue, one still-unnamed game player per row.

Never edit `community/` or a named roster export by hand. Add or improve a source JSON under `_naming_pipeline/real_rosters/`, then run the single compiler command.

## Non-negotiable evidence rule

Every applied source row must contain a full player name, the exact jersey number, and a position. The source position and the game position must resolve to the same normalized family. A unique jersey number, a class year, or a likely jersey-number change is not enough. Ambiguous or unmatched rows remain in the CSV intentionally.

Use official athletics sites, official media guides, university archives, or reputable contemporary publications. Record unsuccessful or non-qualifying research in `_naming_pipeline/research_backlog/source_outcomes.csv` so it is not repeatedly retried.

## Source-record shape

```json
{
  "school": "EXAMPLE UNIVERSITY",
  "season": 2000,
  "gameSeason": 2001,
  "applyMode": "supplemental-exact",
  "source": "https://official.example.edu/2000-roster",
  "sourceType": "Example University Athletics official 2000 football roster",
  "players": [
    { "jersey": 12, "name": "Full Player Name", "pos": "Quarterback" }
  ]
}
```

Use the real football season in `season`, not the game title's release year. Include only source rows that can be read directly from the cited source; the compiler applies them only when the jersey-plus-position rule passes.
