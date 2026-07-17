// Parses the "card view" athletics-site roster export format:
//   Jersey Number \n {num} \n {name} \n Position \n {pos} \n Academic Year \n {class}
// Usage: node parse_card_roster.mjs raw/<school>_<year>.txt <SCHOOL NAME> <season> <sourceUrl> > real_rosters/<school>_<year>.json
import fs from 'fs';

const [, , inputPath, schoolName, season, sourceUrl] = process.argv;
const lines = fs.readFileSync(inputPath, 'utf8').split(/\r?\n/);

const players = [];
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() !== 'Jersey Number') continue;
  const jersey = parseInt(lines[i + 1].trim(), 10);
  const name = lines[i + 2].trim();
  const pos = lines[i + 4].trim(); // lines[i+3] === 'Position'
  const classYear = lines[i + 6].trim(); // lines[i+5] === 'Academic Year'
  players.push({ jersey, name, pos, classYear });
  i += 6;
}

console.log(JSON.stringify({ school: schoolName, season: parseInt(season, 10), source: sourceUrl, players }, null, 2));
