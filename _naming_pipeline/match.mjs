// Reusable jersey-number matcher: game roster (no names) <-> real archived roster (jersey+name+pos+class).
// Usage: import { matchTeam } from './match.mjs'

const FAMILY = {
  // game engine position codes -> broad family
  QB: 'QB', HB: 'RB', 'H-B': 'RB', FB: 'FB', RB: 'RB', TB: 'RB', WR: 'WR', TE: 'TE', SE: 'WR', FL: 'WR', FLK: 'WR',
  LT: 'OL', LG: 'OL', C: 'OL', RG: 'OL', RT: 'OL', OL: 'OL', G: 'OL', T: 'OL', OG: 'OL', OT: 'OL',
  LE: 'DL', RE: 'DL', LDE: 'DL', RDE: 'DL', DT: 'DL', LDT: 'DL', RDT: 'DL', DL: 'DL', DE: 'DL', NT: 'DL', NG: 'DL', MG: 'DL',
  LOLB: 'LB', LILB: 'LB', RILB: 'LB', ROLB: 'LB', RLB: 'LB', LB: 'LB', OLB: 'LB', ILB: 'LB', MLB: 'LB', WLB: 'LB',
  LCB: 'DB', RCB: 'DB', FS: 'DB', SS: 'DB', CB: 'DB', DB: 'DB', S: 'DB',
  K: 'K', PK: 'K', P: 'P', PNT: 'P', LS: 'OL',
};
// keyword fallback for spelled-out position titles used by school media-guide rosters
// (e.g. "Weakside Linebacker", "Split End", "I Back", "Rover")
const KEYWORD_FAMILY = [
  [/quarterback/, 'QB'],
  [/fullback/, 'FB'],
  [/(i.?back|tailback|halfback|running.?back)/, 'RB'],
  [/(wingback|slot.?back)/, 'WR'],
  [/tight.?end/, 'TE'],
  [/(split.?end|flanker|wide.?receiver|wr\b)/, 'WR'],
  [/(rush.?end|defensive.?end)/, 'DL'],
  [/(defensive.?tackle|defensive.?guard)/, 'DL'],
  [/nose.?(guard|tackle)/, 'DL'],
  [/(offensive.?tackle|offensive.?guard|^center$|guard|^tackle$)/, 'OL'],
  [/linebacker/, 'LB'],
  [/(cornerback|centerback|safety|defensive.?back|rover)/, 'DB'],
  [/kicker/, 'K'],
  [/punter/, 'P'],
  [/long.?snap/, 'OL'],
];
export function family(pos) {
  if (!pos) return null;
  const p = pos.toUpperCase().trim();
  if (FAMILY[p]) return FAMILY[p];
  const lower = pos.toLowerCase();
  for (const [re, fam] of KEYWORD_FAMILY) if (re.test(lower)) return fam;
  return null;
}

const SIDE = { QB: 'OFF', RB: 'OFF', FB: 'OFF', WR: 'OFF', TE: 'OFF', OL: 'OFF', DL: 'DEF', LB: 'DEF', DB: 'DEF', K: 'ST', P: 'ST' };
export function side(pos) {
  const f = family(pos);
  return f ? SIDE[f] : null;
}

// Normalize real-roster class strings like "R-Jr.", "So.", "Sr." -> FR/SO/JR/SR
export function normClass(c) {
  if (!c) return null;
  const s = c.toUpperCase();
  if (s.startsWith('FR')) return 'FR';
  if (s.startsWith('SO')) return 'SO';
  if (s.startsWith('JR') || s.startsWith('JUN')) return 'JR';
  if (s.startsWith('SR') || s.startsWith('SEN')) return 'SR';
  return null;
}

/**
 * gamePlayers: [{jersey, position, year, playerId, ...}]
 * realRoster:  [{jersey, name, pos, classYear}]
 * returns: { matched: [...gamePlayers with realName/matchConfidence], unmatchedGame: [...], unmatchedReal: [...] }
 */
export function matchTeam(gamePlayers, realRoster) {
  const byJersey = new Map();
  for (const r of realRoster) {
    if (!byJersey.has(r.jersey)) byJersey.set(r.jersey, []);
    byJersey.get(r.jersey).push(r);
  }
  const usedReal = new Set();
  const matched = [];
  const unmatchedGame = [];

  for (let gameIndex = 0; gameIndex < gamePlayers.length; gameIndex += 1) {
    const gp = gamePlayers[gameIndex];
    const jerseyCandidates = (byJersey.get(gp.jersey) || []).filter(r => !usedReal.has(r));
    const gFam = family(gp.position);
    // A jersey number is necessary but never sufficient.  Do not name a player
    // unless the game and source positions resolve to the same broad family.
    // Unknown source/game position labels therefore remain unmatched.
    const candidates = jerseyCandidates.filter(r => gFam && family(r.pos) === gFam);
    if (candidates.length === 0) {
      unmatchedGame.push(gp);
      continue;
    }
    let pick, confidence;
    if (candidates.length === 1) {
      // Exact jersey plus normalized position-family agreement.
      pick = candidates[0];
      confidence = 'high';
    } else {
      const gClass = normClass(gp.year);
      const classMatches = candidates.filter(r => normClass(r.classYear) === gClass);
      if (classMatches.length === 1) {
        pick = classMatches[0]; confidence = 'high';
      } else {
        // Two source players share both jersey and position family and cannot
        // be safely resolved by the available game data.
        unmatchedGame.push(gp);
        continue;
      }
    }
    usedReal.add(pick);
    matched.push({ ...gp, gameIndex, realName: pick.name, realPos: pick.pos, realClass: pick.classYear, matchConfidence: confidence });
  }
  const unmatchedReal = realRoster.filter(r => !usedReal.has(r));
  return { matched, unmatchedGame, unmatchedReal };
}
