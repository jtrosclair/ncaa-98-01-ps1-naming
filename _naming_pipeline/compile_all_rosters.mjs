import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { family } from './match.mjs';

const pipeline = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] || path.join(pipeline, '..'));
const rosterDir = path.join(pipeline, 'real_rosters');
const jobs = [
  ['NCAA 98', 'NCAA 98/ncaa98_rosters.json', 'NCAA 98/ncaa98_rosters_named.json'],
  ['NCAA 99', 'NCAA 99/ncaa99_rosters.json', 'NCAA 99/ncaa99_rosters_named.json'],
  ['NCAA 2000', 'NCAA 2000/ncaa2000_rosters_complete.json', 'NCAA 2000/ncaa2000_rosters_named.json'],
  ['NCAA 2001', 'NCAA 2001/ncaa2001_rosters.json', 'NCAA 2001/ncaa2001_rosters_named.json'],
];
function run(script, args) {
  const result = spawnSync(process.execPath, [path.join(pipeline, script), ...args], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${script} failed with status ${result.status}`);
}
for (const [label, rawRelative, namedRelative] of jobs) {
  const raw = path.join(root, rawRelative); const named = path.join(root, namedRelative);
  run('aggregate.mjs', [raw, label, named]);
  run('apply_historical_duplicates.mjs', [raw, named, rosterDir, label]);
  run('apply_explicit_historical.mjs', [raw, named, rosterDir, label]);
  run('apply_supplemental_exact_current.mjs', [raw, named, rosterDir, label]);
  run('enforce_strict_safety.mjs', [named, label]);
}
let named = 0; let badPositionFamily = 0; let nonHighConfidence = 0;
for (const [, , namedRelative] of jobs) {
  for (const team of JSON.parse(fs.readFileSync(path.join(root, namedRelative), 'utf8'))) for (const player of team.players || []) {
    if (!player.realName) continue;
    named += 1;
    if (family(player.position) !== family(player.realPos)) badPositionFamily += 1;
    if (player.matchConfidence !== 'high') nonHighConfidence += 1;
  }
}
run('generate_community_layout.mjs', [root]);
console.log(JSON.stringify({ named, badPositionFamily, nonHighConfidence }));
if (badPositionFamily || nonHighConfidence) process.exitCode = 1;
