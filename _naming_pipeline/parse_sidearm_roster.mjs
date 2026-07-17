// Parses the common Sidearm/WMT athletics-site roster export format:
//   line 1: jersey number (or '-')
//   line 2: player name
//   line 3: "\tPOSITION\tHEIGHT\tWEIGHT\tCLASS\tHOMETOWN\t[HIGH SCHOOL]"
// Usage: node parse_sidearm_roster.mjs raw/<school>_<year>.txt <SCHOOL NAME> <season> <sourceUrl> > real_rosters/<school>_<year>.json
import fs from 'fs';

const [, , inputPath, schoolName, season, sourceUrl] = process.argv;
const lines = fs.readFileSync(inputPath, 'utf8').split(/\r?\n/).filter(l => l.length > 0 || l === '');

const players = [];
for (let i = 0; i < lines.length; i++) {
  const jerseyLine = lines[i];
  if (!/^\d+$|^-$/.test(jerseyLine.trim())) continue;
  const name = (lines[i + 1] || '').trim();
  const detail = lines[i + 2] || '';
  if (!detail.startsWith('\t') && !detail.startsWith(' ')) continue;
  const parts = detail.split('\t').map(s => s.trim()).filter((s, idx) => !(idx === 0 && s === ''));
  const [pos, , , classYear] = parts; // height/weight skipped, not needed for matching
  const jersey = jerseyLine.trim();
  if (jersey === '-' || !name) { i += 2; continue; }
  players.push({ jersey: parseInt(jersey, 10), name, pos: pos || null, classYear: classYear || null });
  i += 2;
}

console.log(JSON.stringify({ school: schoolName, season: parseInt(season, 10), source: sourceUrl, players }, null, 2));
