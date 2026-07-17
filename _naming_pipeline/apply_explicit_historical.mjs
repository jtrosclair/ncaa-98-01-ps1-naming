import fs from 'node:fs';
import { matchTeam } from './match.mjs';

const [, , gamePath, namedPath, rosterDir, gameLabel] = process.argv;
const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));
const named = JSON.parse(fs.readFileSync(namedPath, 'utf8'));

function parsedLabel(value) {
  const match = String(value || '').trim().match(/^'?([0-9]+)\s+(.+)$/);
  return match ? { year: match[1], school: match[2].toUpperCase().trim() } : null;
}
function canonicalSchool(value) {
  const label = String(value || '').replace(/^'?\d+\s+/, '').toUpperCase().trim();
  const aliases = {
    'FLA. ST.': 'FLORIDA ST.', 'FLORIDA STATE': 'FLORIDA ST.',
    'OHIO ST.': 'OHIO STATE', 'BOSTON COLL.': 'BOSTON COLLEGE',
    'WASH. ST.': 'WASHINGTON ST.', 'WASH ST.': 'WASHINGTON ST.', 'WASHINGTON STATE': 'WASHINGTON ST.',
    'MICH STATE': 'MICH. STATE', 'MICH. STATE': 'MICH. STATE', 'MSU': 'MICH. STATE', UNC: 'NORTH CAROLINA',
  };
  return aliases[label] || label;
}

const sources = fs.readdirSync(rosterDir).filter(file => file.endsWith('.json')).flatMap(file => {
  try {
    const doc = JSON.parse(fs.readFileSync(`${rosterDir}/${file}`, 'utf8'));
    // Keep rejected research artifacts available for audit, but never let them
    // compete for a historical-team assignment.
    if (doc.eligibility === 'rejected' || String(doc.applyMode || '').startsWith('rejected')) return [];
    const parsed = parsedLabel(doc.school);
    return parsed && Array.isArray(doc.players) && doc.players.length ? [{ file, ...doc, parsed, canonical: canonicalSchool(doc.school) }] : [];
  } catch { return []; }
});

const used = new Set();
const assignments = [];
for (let teamIndex = 0; teamIndex < game.length; teamIndex += 1) {
  const team = game[teamIndex];
  const target = parsedLabel(team.school);
  if (!target) continue;
  let best = null;
  for (const source of sources.filter(item => item.parsed.year === target.year && item.canonical === canonicalSchool(team.school) && !used.has(item.file))) {
    const result = matchTeam(team.players, source.players);
    const minimum = source.evidenceRule ? 1 : 5;
    if (result.matched.length < minimum) continue;
    const score = result.matched.length * 100 + result.matched.filter(hit => hit.matchConfidence === 'high').length * 2;
    if (!best || score > best.score || (score === best.score && Boolean(source.evidenceRule) > Boolean(best.source.evidenceRule))) best = { source, result, score };
  }
  if (best) { used.add(best.source.file); assignments.push({ teamIndex, team, ...best }); }
}

const byTeam = new Map(assignments.map(item => [item.teamIndex, item]));
let applied = 0;
const output = named.map((team, teamIndex) => {
  const assignment = byTeam.get(teamIndex);
  if (!assignment) return team;
  const hits = new Map(assignment.result.matched.map(hit => [hit.playerId ?? `idx:${hit.gameIndex ?? assignment.team.players.indexOf(hit)}`, hit]));
  return { ...team, players: team.players.map((player, index) => {
    const hit = hits.get(player.playerId ?? `idx:${index}`);
    if (!hit) return player;
    applied += 1;
    return { ...player, realName: hit.realName, realPos: hit.realPos, realClass: hit.realClass, matchConfidence: hit.matchConfidence };
  }) };
});
fs.writeFileSync(namedPath, JSON.stringify(output, null, 1));
console.log(`${gameLabel}: applied ${assignments.length} explicit historical assignments, ${applied} names`);
