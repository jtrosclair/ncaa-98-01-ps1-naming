import fs from 'node:fs';
import { matchTeam } from './match.mjs';

const [, , gamePath, namedPath, rosterDir, gameLabel] = process.argv;
const game = JSON.parse(fs.readFileSync(gamePath, 'utf8'));
const named = JSON.parse(fs.readFileSync(namedPath, 'utf8'));
const gameYear = Number(String(gameLabel).match(/\d+/)?.[0]);
const GAME_LABEL_FOR_REAL_SEASON = { 1997: 98, 1998: 99, 1999: 2000, 2000: 2001 };

// These records predate the `applyMode` metadata. Each was audited as an
// exact-season, non-StatMuse official/reputable source; it has strict matches
// that fill only currently blank game rows and conflicts with no existing name.
// Keep this list explicit: new contributors must use applyMode instead.
const LEGACY_VETTED_SOURCE_FILES = new Set([
  'army_conference_usa_2000.json',
  'army_official_1999.json',
  'arkansas_state_1997.json',
  'arkansas_state_1999.json',
  'arkansas_state_2000.json',
  'auburn_1997.json',
  'arizona_official_2000.json',
  'cincinnati_conference_usa_2000.json',
  'cincinnati_official_1999.json',
  'east_carolina_conference_usa_2000.json',
  'east_carolina_official_1999.json',
  'florida_st_1998.json',
  'florida_st_1999.json',
  'florida_st_2000.json',
  'illinois_ncaa2000.json',
  'illinois_ncaa99.json',
  'lsu_1997.json',
  'lsu_1998.json',
  'lsu_1999.json',
  'lsu_2000.json',
  'louisville_official_1999.json',
  'michigan_1999.json',
  'michigan_2000.json',
  'missouri_1998.json',
  'missouri_1999.json',
  'navy_1997.json',
  'navy_1999_notre_dame_archives_roster.json',
  'north_carolina_1998.json',
  'official_fsu_2000_nolefan_media_guide.json',
  'official_reparsed_auburn_1997.json',
  'official_reparsed_air_force_1997.json',
  'official_reparsed_air_force_1998.json',
  'official_reparsed_air_force_1999.json',
  'official_reparsed_boise_state_1998.json',
  'official_reparsed_colorado_1997.json',
  'official_reparsed_colorado_2000.json',
  'official_reparsed_colorado_state_2000.json',
  'official_reparsed_dartmouth_1999.json',
  'official_reparsed_duke_1997.json',
  'official_reparsed_florida_1998.json',
  'official_reparsed_harvard_1999.json',
  'official_reparsed_iowa_state_1997.json',
  'official_reparsed_michigan_2000.json',
  'official_reparsed_minnesota_2000.json',
  'official_reparsed_tcu_2000.json',
  'official_reparsed_tcu_1998.json',
  'official_reparsed_tcu_1999.json',
  'official_reparsed_tennessee_1997.json',
  'official_reparsed_texas_am_1999.json',
  'official_reparsed_texas_am_2000.json',
  'oklahoma_1999.json',
  'rice_ncaa99.json',
  'rice_official_2000.json',
  'tulane_conference_usa_2000.json',
  'tulsa_official_2000.json',
  'uab_conference_usa_2000.json',
  'uab_official_1999.json',
  'west_michigan_1997.json',
]);

// The game uses abbreviated school labels for these otherwise exact-season
// university/archive sources. Do not add heuristic aliasing: every exception
// is individually reviewed and spelled out here.
const LEGACY_SOURCE_GAME_SCHOOLS = {
  'arkansas_state_1999.json': 'ARKANSAS ST.',
  'east_carolina_official_1999.json': 'E. CAROLINA',
  'florida_st_1998.json': 'FLORIDA STATE',
  'florida_st_1999.json': 'FLORIDA STATE',
  'florida_st_2000.json': 'FLORIDA STATE',
  'north_carolina_1998.json': 'N. CAROLINA',
};
const sources = fs.readdirSync(rosterDir).filter(file => file.endsWith('.json')).flatMap(file => {
  try { return [{ file, ...JSON.parse(fs.readFileSync(`${rosterDir}/${file}`, 'utf8')) }]; } catch { return []; }
}).filter(source => {
  const explicitlyApproved = source.applyMode === 'supplemental-exact';
  const legacyApproved = LEGACY_VETTED_SOURCE_FILES.has(source.file);
  const sourceGameLabel = source.gameSeason ?? GAME_LABEL_FOR_REAL_SEASON[source.season];
  return (explicitlyApproved || legacyApproved) && Number(sourceGameLabel) === gameYear && Array.isArray(source.players);
});

const hitsByTeam = new Map();
for (const source of sources) {
  const targetSchool = LEGACY_SOURCE_GAME_SCHOOLS[source.file] ?? source.school;
  const teamIndex = game.findIndex(team => team.school === targetSchool);
  if (teamIndex < 0) continue;
  for (const hit of matchTeam(game[teamIndex].players, source.players).matched) {
    if (hit.matchConfidence !== 'high') continue;
    // Existing names are intentionally immutable in this additive stage. A
    // conflicting legacy source cannot overwrite them, and cannot prevent a
    // separate, exact match for a still-blank game player from being used.
    if (named[teamIndex]?.players?.[hit.gameIndex]?.realName) continue;
    const key = hit.playerId ?? `idx:${hit.gameIndex}`;
    const hits = hitsByTeam.get(teamIndex) ?? new Map();
    const prior = hits.get(key);
    if (prior && (prior.realName !== hit.realName || prior.realPos !== hit.realPos)) throw new Error(`Conflicting supplemental evidence for ${game[teamIndex].school} ${key}`);
    hits.set(key, hit); hitsByTeam.set(teamIndex, hits);
  }
}
let applied = 0;
const output = named.map((team, teamIndex) => {
  const hits = hitsByTeam.get(teamIndex);
  if (!hits) return team;
  return { ...team, players: team.players.map((player, index) => {
    const hit = hits.get(player.playerId ?? `idx:${index}`);
    if (!hit || player.realName) return player;
    applied += 1;
    return { ...player, realName: hit.realName, realPos: hit.realPos, realClass: hit.realClass, matchConfidence: hit.matchConfidence };
  }) };
});
fs.writeFileSync(namedPath, JSON.stringify(output, null, 1));
console.log(`${gameLabel}: applied ${applied} supplemental exact current names`);
