// Refresh just the draft board in a saved playoff week: node scripts/max-pf.mjs 15
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ELIGIBLE } from "../lib/deep-notes.ts";
import { feeds } from "../lib/sleeper.ts";
import regular from "../lib/weeks/14.json" with { type: "json" };

// One bit per starting slot. Descending masks keep a player from being used twice, even
// with dual eligibility. Only a completely filled lineup can win. All math is in hundredths.
export function bestLineup(side, slots, players) {
  if (!side?.players?.length || !side.players_points || !slots.length || slots.length > 11 || slots.some(s => !ELIGIBLE[s])) {
    throw new Error("Incomplete matchup or unsupported starting slots");
  }
  const full = (1 << slots.length) - 1;
  const best = Array(full + 1).fill(-Infinity);
  const lineups = Array(full + 1);
  best[0] = 0;
  lineups[0] = [];
  // The historical player list includes bench and taxi. Sleeper has already applied TE premium.
  // Lower scores first so that, for interchangeable slots, the higher scorer gets the narrower slot.
  const pool = [...new Set(side.players)].sort((a, b) => side.players_points[a] - side.players_points[b]);
  for (const id of pool) {
    const points = side.players_points[id], positions = players[id]?.fantasy_positions;
    if (!Number.isFinite(points) || !positions?.length) throw new Error(`Missing points or position for player ${id}`);
    const cents = Math.round(points * 100);
    const eligible = slots.flatMap((slot, i) => positions.some(pos => ELIGIBLE[slot].includes(pos)) ? [i] : []);
    for (let mask = full - 1; mask >= 0; mask--) {
      if (best[mask] === -Infinity) continue;
      for (const i of eligible) {
        const next = mask | (1 << i);
        if (next === mask || best[mask] + cents <= best[next]) continue;
        best[next] = best[mask] + cents;
        // Copy the assignment now. This mask can later be improved by a different player.
        lineups[next] = lineups[mask].slice();
        lineups[next][i] = id;
      }
    }
  }
  if (!Number.isFinite(best[full])) throw new Error(`No complete lineup for roster ${side.roster_id}`);
  return { cents: best[full], ids: lineups[full] };
}

export function draftOrder({ standings, league, through, matchups, players, traded }) {
  const { playoff_week_start: start, playoff_teams: cutoff, last_scored_leg: scored } = league.settings;
  const slots = league.roster_positions.filter(s => s !== "BN");
  const teams = standings.slice(cutoff);
  if (start !== 15 || !Number.isInteger(through) || through < start || through > 17 || !Number.isInteger(scored) || through > scored
      || teams.length !== 4 || slots.length !== 11) throw new Error("Check playoff weeks, teams and scoring status");
  const firsts = traded.filter(p => p.season === String(Number(league.season) + 1) && p.round === 1);
  const rows = teams.map(({ rosterId, wins, ties }) => {
    const weekly = [];
    let total = 0;
    // A missing opponent (including after the consolation bracket ends) does not exempt a roster.
    for (let w = start; w <= through; w++) {
      const side = matchups[w]?.find(m => m.roster_id === rosterId);
      const { cents, ids } = bestLineup(side, slots, players);
      if (!Object.values(side.players_points).some(n => n !== 0)) throw new Error(`Unscored roster ${rosterId} in Week ${w}`);
      const lineup = slots.map((slot, i) => {
        const id = ids[i], player = players[id];
        const name = player.full_name || [player.first_name, player.last_name].filter(Boolean).join(" ");
        if (!name) throw new Error(`Missing player name for ${id}`);
        const position = player.fantasy_positions.find(p => ELIGIBLE[slot].includes(p));
        return { slot, id, name, position, points: side.players_points[id], started: side.starters.includes(id) };
      });
      total += cents;
      weekly.push({ week: w, points: cents / 100, actual: side.points, lineup });
    }
    const ownerId = firsts.find(p => p.roster_id === rosterId)?.owner_id ?? rosterId;
    return { rosterId, ownerId, weekly, total, record: 2 * wins + ties };
  });
  const compare = (a, b) => a.total - b.total || a.record - b.record;
  rows.sort(compare);
  return rows.map((r, i) => ({
    rosterId: r.rosterId, ownerId: r.ownerId, weekly: r.weekly, total: r.total / 100,
    // The commissioner draws when both Max PF and record tie. Never invent a winner.
    pick: rows.some(other => other !== r && compare(r, other) === 0) ? null : i + 1,
  }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const through = Number(process.argv[2]);
  if (![15, 16, 17].includes(through)) throw new Error("Expected a week from 15 to 17");
  const file = new URL(`../lib/weeks/${through}.json`, import.meta.url);
  const snapshot = JSON.parse(readFileSync(file, "utf8"));
  const weeks = [15, 16, 17].filter(w => w <= through);
  const [league, players, traded, sides] = await Promise.all([
    feeds.league(), feeds.nflPlayers(), feeds.tradedPicks(), Promise.all(weeks.map(feeds.matchups)),
  ]);
  if (snapshot.week !== through || league.season !== regular.season || league.season !== snapshot.season) throw new Error("Wrong Sleeper week or season");
  const matchups = Object.fromEntries(weeks.map((w, i) => [w, sides[i]]));
  snapshot.draftOrder = draftOrder({ standings: regular.standings, league, through, matchups, players, traded });
  writeFileSync(file, JSON.stringify(snapshot, null, 2) + "\n");
  console.log(`Saved playoff Max PF through Week ${through} for four non-playoff rosters.`);
}
