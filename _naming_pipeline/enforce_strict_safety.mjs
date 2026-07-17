import fs from 'node:fs';
import { family } from './match.mjs';

const [, , namedPath, gameLabel] = process.argv;
const named = JSON.parse(fs.readFileSync(namedPath, 'utf8'));
let removed = 0;
const output = named.map(team => ({ ...team, players: (team.players || []).map(player => {
  if (!player.realName) return player;
  const safe = player.matchConfidence === 'high' && family(player.position) && family(player.position) === family(player.realPos);
  if (safe) return player;
  removed += 1;
  const { realName, realPos, realClass, matchConfidence, ...unnamed } = player;
  return unnamed;
}) }));
fs.writeFileSync(namedPath, JSON.stringify(output, null, 1));
console.log(`${gameLabel}: removed ${removed} names that failed the strict jersey-plus-position safety gate`);
