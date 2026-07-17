// Generic runner: match one team's real roster onto its NCAA-game roster entry.
// Usage: node run_match.mjs <gameJson> <schoolKeyInGameJson> <realRosterJson>
import fs from 'fs';
import { matchTeam } from './match.mjs';

const [, , gameJsonPath, schoolKey, realRosterPath] = process.argv;

const game = JSON.parse(fs.readFileSync(gameJsonPath, 'utf8'));
const candidates = game.filter(t => t.school === schoolKey);
if (candidates.length === 0) {
  console.error(`No team found for school key "${schoolKey}" in ${gameJsonPath}`);
  process.exit(1);
}
// first occurrence = current roster; later duplicates are historic/legends teams appended at the end of the disc's school list
const team = candidates[0];

const real = JSON.parse(fs.readFileSync(realRosterPath, 'utf8'));
const { matched, unmatchedGame, unmatchedReal } = matchTeam(team.players, real.players);

const highConf = matched.filter(m => m.matchConfidence === 'high').length;
const ambiguous = matched.filter(m => m.matchConfidence === 'ambiguous').length;

console.log(`${schoolKey}: ${matched.length}/${team.players.length} matched (high=${highConf}, ambiguous=${ambiguous}), ${unmatchedGame.length} unmatched game players, ${unmatchedReal.length} unused real players (walk-ons/off scholarship players not modeled by the game)`);

const outDir = 'C:/Users/Jerry/Desktop/NCAA Rosters/_naming_pipeline/matched';
fs.mkdirSync(outDir, { recursive: true });
const gameSeason = real.gameSeason ?? real.season;
const outPath = `${outDir}/${schoolKey.replace(/[^A-Z0-9]+/gi, '_')}_${gameSeason}.json`;
fs.writeFileSync(outPath, JSON.stringify({ school: schoolKey, season: gameSeason, sourceSeason: real.season, source: real.source, matched, unmatchedGame, unmatchedRealCount: unmatchedReal.length }, null, 2));
console.log('wrote', outPath);
