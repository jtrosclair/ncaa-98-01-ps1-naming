// Merges every completed team match (from matched/*.json) into a full game roster export,
// overlaying realName/realPos/realClass/matchConfidence onto matched players and leaving
// everything else untouched. Also writes a coverage summary so progress is resumable.
// Usage: node aggregate.mjs <gameJson> <gameLabel> <outputJson>
import fs from 'fs';

const [, , gameJsonPath, gameLabel, outPath] = process.argv;
const game = JSON.parse(fs.readFileSync(gameJsonPath, 'utf8'));

// playerId values restart for each extracted game, so never merge match files
// from another season into this export.
const GAME_SEASON = {
  'NCAA 98': 1997,
  'NCAA 99': 1998,
  'NCAA 2000': 1999,
  'NCAA 2001': 2000,
};
const targetSeason = GAME_SEASON[gameLabel];

const matchedDir = 'C:/Users/Jerry/Desktop/NCAA Rosters/_naming_pipeline/matched';
const matchFiles = fs.readdirSync(matchedDir).filter(f => f.endsWith('.json'));

// Index by school plus playerId when present. NCAA 2000's exporter leaves
// playerId blank, so those matches fall back to the player's roster index.
const byPlayerId = new Map();
const teamsDone = [];
for (const f of matchFiles) {
  const m = JSON.parse(fs.readFileSync(`${matchedDir}/${f}`, 'utf8'));
  // Retain rejected research artifacts for audit, but never export names from
  // sources that fail the single-source name-plus-jersey-plus-position rule.
  if (m.evidenceEligibility === 'rejected') continue;
  if (targetSeason !== undefined && m.season !== targetSeason) continue;
  teamsDone.push({ school: m.school, season: m.season, matched: m.matched.length, source: m.source });
  for (let i = 0; i < m.matched.length; i++) {
    const p = m.matched[i];
    const idPart = p.playerId !== undefined && p.playerId !== null && p.playerId !== ''
      ? `id:${p.playerId}` : `idx:${p.gameIndex ?? i}`;
    byPlayerId.set(`${m.school}::${idPart}`, { realName: p.realName, realPos: p.realPos, realClass: p.realClass, matchConfidence: p.matchConfidence });
  }
}

let namedCount = 0, totalCount = 0;
const currentSchoolSeen = new Set();
const out = game.map(team => {
  const isCurrentOccurrence = !currentSchoolSeen.has(team.school);
  currentSchoolSeen.add(team.school);
  return {
    ...team,
    players: team.players.map((p, i) => {
    totalCount++;
    const idPart = p.playerId !== undefined && p.playerId !== null && p.playerId !== ''
      ? `id:${p.playerId}` : `idx:${i}`;
    const hit = isCurrentOccurrence ? byPlayerId.get(`${team.school}::${idPart}`) : undefined;
    if (hit) { namedCount++; return { ...p, ...hit }; }
    return p;
    }),
  };
});

fs.writeFileSync(outPath, JSON.stringify(out, null, 1));
console.log(`${gameLabel}: ${namedCount}/${totalCount} players named across ${teamsDone.length} completed teams`);
console.log('Teams done:', teamsDone.map(t => `${t.school} (${t.season}, ${t.matched} players)`).join(', '));
