import fs from 'fs';
import { matchTeam } from './match.mjs';

const game = JSON.parse(fs.readFileSync('C:/Users/Jerry/Desktop/NCAA Rosters/NCAA 98/ncaa98_rosters.json', 'utf8'));
const team = game.filter(t => t.school === 'MICHIGAN')[0]; // first occurrence = current roster (verified vs historic dupe)
const real = JSON.parse(fs.readFileSync('C:/Users/Jerry/Desktop/NCAA Rosters/_naming_pipeline/real_rosters/michigan_1997.json', 'utf8'));

const { matched, unmatchedGame, unmatchedReal } = matchTeam(team.players, real.players);
console.log('MATCHED:', matched.length, '/ GAME TOTAL:', team.players.length);
matched.sort((a, b) => a.jersey - b.jersey).forEach(p =>
  console.log(p.jersey, p.position, p.year, '->', p.realName, `(${p.matchConfidence})`)
);
console.log('--- unmatched game players (no real jersey match) ---');
unmatchedGame.forEach(p => console.log(p.jersey, p.position, p.year));
