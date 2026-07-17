import fs from 'fs';
import { matchTeam } from 'file:///C:/Users/Jerry/Desktop/NCAA%20Rosters/_naming_pipeline/match.mjs';

const [, , gamePath, namedPath, rosterDir, gameLabel] = process.argv;
const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));
const named = JSON.parse(fs.readFileSync(namedPath, 'utf8'));

function canonicalSchool(s) {
  const label = String(s || '').replace(/^'?\d+\s+/, '').toUpperCase().trim();
  const aliases = {
    'FLA. ST.': 'FLORIDA ST.',
    'FLORIDA STATE': 'FLORIDA ST.',
    'OHIO ST.': 'OHIO STATE',
    'OHIO STATE': 'OHIO STATE',
    'BOSTON COLL.': 'BOSTON COLLEGE',
    'BOSTON COLLEGE': 'BOSTON COLLEGE',
    'WASH. ST.': 'WASHINGTON ST.',
    'WASHINGTON STATE': 'WASHINGTON ST.',
    'MICH STATE': 'MICH. STATE',
    'MICH. STATE': 'MICH. STATE',
  };
  return aliases[label] || label;
}

const sourceFiles = fs.readdirSync(rosterDir).filter(f => f.endsWith('.json'));
const sources = sourceFiles.map(f => {
  try {
    const doc = JSON.parse(fs.readFileSync(`${rosterDir}/${f}`, 'utf8'));
    // Rejected source files are audit artifacts, not eligible roster evidence.
    if (doc.eligibility === 'rejected' || String(doc.applyMode || '').startsWith('rejected')) return null;
    if (!/^'?\d+\s+/.test(doc.school || '') || !Array.isArray(doc.players) || !doc.players.length) return null;
    return { file: f, ...doc, canonical: canonicalSchool(doc.school) };
  } catch { return null; }
}).filter(Boolean);

const assignments = [];
for (const [school, group] of Map.groupBy(game, t => t.school)) {
  if (group.length < 2) continue;
  const candidates = sources.filter(s => s.canonical === canonicalSchool(school));
  const unusedSources = new Set(candidates.map((_, i) => i));
  const occurrences = group.map((team, occurrence) => ({ team, occurrence })).slice(1);
  const unusedOccurrences = new Set(occurrences.map((_, i) => i));

  // Greedy maximum-weight assignment works well here because historical jersey
  // sets are distinctive; the one-to-one constraint prevents reusing a season.
  while (unusedOccurrences.size && unusedSources.size) {
    let best = null;
    for (const oi of unusedOccurrences) {
      for (const si of unusedSources) {
        const occ = occurrences[oi];
        const src = candidates[si];
        const result = matchTeam(occ.team.players, src.players);
        const high = result.matched.filter(x => x.matchConfidence === 'high').length;
        const score = result.matched.length * 100 + high * 2;
        if (!best || score > best.score) best = { oi, si, result, score };
      }
    }
    if (!best || best.result.matched.length < 5) break;
    const occ = occurrences[best.oi];
    const src = candidates[best.si];
    assignments.push({ school, occurrence: occ.occurrence, source: src.school, sourceSeason: src.season, matched: best.result.matched });
    unusedOccurrences.delete(best.oi);
    unusedSources.delete(best.si);
  }
}

const byOccurrence = new Map(assignments.map(a => [`${a.school}::${a.occurrence}`, a]));
const seen = new Map();
let namedCount = 0;
const out = named.map(team => {
  const occurrence = seen.get(team.school) || 0;
  seen.set(team.school, occurrence + 1);
  const assignment = byOccurrence.get(`${team.school}::${occurrence}`);
  if (!assignment) return team;
  const hits = new Map(assignment.matched.map(p => [p.playerId ?? `idx:${p.gameIndex ?? team.players.indexOf(p)}`, p]));
  const players = team.players.map((p, i) => {
    const hit = hits.get(p.playerId ?? `idx:${i}`);
    if (!hit) return p;
    namedCount++;
    return { ...p, realName: hit.realName, realPos: hit.realPos, realClass: hit.realClass, matchConfidence: hit.matchConfidence };
  });
  return { ...team, players };
});

fs.writeFileSync(namedPath, JSON.stringify(out, null, 1));
console.log(`${gameLabel}: applied ${assignments.length} historical duplicate assignments, ${namedCount} additional player names`);
for (const a of assignments) console.log(`${a.school} occurrence ${a.occurrence} <- ${a.source} (${a.sourceSeason}), ${a.matched.length} matched`);
