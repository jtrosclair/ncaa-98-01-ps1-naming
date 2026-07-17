# Contributing roster evidence

Please work from `_naming_pipeline/community/unnamed_rosters.csv`. It is the authoritative queue of unresolved game-player slots and includes the real season, team occurrence, jersey number, and game position.

## Required evidence

An applied source row must contain all three fields in the same source record:

1. Full player name
2. Exact jersey number
3. Position

The jersey must equal the game jersey, and both positions must resolve to the same broad family. Class year, a unique number, a bio, or a plausible jersey-number change cannot break a tie. Do not merge a number from one page with a position from another. Ambiguous same-number/same-family records must remain unresolved.

Prefer official athletics sites, university archives, official media guides and game books, then reputable contemporary publications. Do not use StatMuse or Wikipedia as applied evidence.

## Contribution licensing

By contributing original mappings, source metadata, research notes, or documentation, you make that original contribution available under [CC BY 4.0](LICENSE-DATA.md). Do not submit copied source-page content, scans, game assets, or other material you do not have the right to license.

## Add a source record

Create a JSON file under `_naming_pipeline/real_rosters/` using the real football season:

```json
{
  "school": "EXAMPLE UNIVERSITY",
  "season": 2000,
  "gameSeason": 2001,
  "applyMode": "supplemental-exact",
  "source": "https://official.example.edu/2000-football-roster",
  "sourceType": "Example University Athletics official 2000 football roster",
  "players": [
    { "jersey": 12, "name": "Full Player Name", "pos": "Quarterback" }
  ]
}
```

Include only rows you can apply directly under the evidence rule. Then run:

```powershell
npm run build
```

Do not hand-edit `*_named.json` files or `_naming_pipeline/community/`; the build regenerates them. Record a source that was checked but could not safely apply in `_naming_pipeline/research_backlog/source_outcomes.csv` so contributors do not repeat dead ends.
