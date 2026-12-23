// Freeze a finished week after Monday night: node scripts/snapshot.mjs 3
// Writes lib/weeks/<week>.json from Sleeper (+ FantasyCalc for the dynasty table), keeps any recap and league note already there,
// and registers a new week in lib/weeks/index.ts.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { feeds, teamName } from "../lib/sleeper.ts";
import { dynastyRankings } from "../lib/dynasty.ts";
import { regularSeasonTable, weekResults } from "../lib/finals.ts";
import { seasonNotes } from "./deep-notes.mjs";

const week = Number(process.argv[2]);
if (!week) throw new Error("Usage: node scripts/snapshot.mjs <week>");
const file = new URL(`../lib/weeks/${week}.json`, import.meta.url);

const [state, league, rosters, users] = await Promise.all([feeds.state(), feeds.league(), feeds.rosters(), feeds.users()]);
if (week > league.settings.last_scored_leg) throw new Error(`Week ${week} isn't final in Sleeper yet (last scored: ${league.settings.last_scored_leg}).`);
const weeks = await Promise.all(Array.from({ length: week }, (_, i) => feeds.matchups(i + 1)));

// The regular-season table, rebuilt from every result so far. It stops moving once the playoffs start.
const playoffStart = league.settings.playoff_week_start;
const standings = regularSeasonTable(weeks, rosters.map(r => r.roster_id), playoffStart);

// Real games only. Teams without an opponent are on a bye, in seed order; after the first playoff round they're just done.
const { finals, byes: idle } = weekResults(weeks[week - 1]);
const seed = id => standings.findIndex(s => s.rosterId === id);
const byes = week <= playoffStart ? idle.sort((a, b) => seed(a.rosterId) - seed(b.rosterId)) : [];

// Each team's top-scoring starter this week, for the scout's notes.
const names = new Map((await feeds.projections(league.season, week)).map(p => [p.player_id, p.player ? `${p.player.first_name} ${p.player.last_name}` : p.player_id]));
const mvp = Object.fromEntries(weeks[week - 1].map(m => {
  const pts = m.players_points ?? {};
  const id = m.starters.filter(s => s !== "0").sort((x, y) => (pts[y] ?? 0) - (pts[x] ?? 0))[0];
  return [m.roster_id, { name: names.get(id) ?? id, points: pts[id] ?? 0 }];
}));

// Values are only "as of now", so only the latest finished week gets a dynasty table.
const latest = week === league.settings.last_scored_leg;
const [values, traded, projections] = latest
  ? await Promise.all([feeds.values(), feeds.tradedPicks(), feeds.projections(league.season, state.week)])
  : [];
const dynasty = latest
  ? dynastyRankings({ rosters, values, traded, projections, season: league.season, rounds: league.settings.draft_rounds, played: week, weeks: league.settings.playoff_week_start - 1 })
  : null;

const byOwner = new Map(users.map(u => [u.user_id, u]));
const teams = Object.fromEntries(rosters.map(r => {
  const u = byOwner.get(r.owner_id);
  return [r.roster_id, { name: teamName(u), handle: u?.display_name ?? "" }];
}));

// The season-long scout's notes (what could have been) need the whole season so far, so only the latest week gets them.
const previous = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const scout = latest ? await seasonNotes(week, { league, rosters, users, matchups: weeks }) : previous.scout ?? null;
const snapshot = {
  week, season: league.season, capturedAt: new Date().toISOString(), teams, finals, ...(byes.length && { byes }), standings, dynasty, mvp,
  ...(previous.draftOrder && { draftOrder: previous.draftOrder }),
  recap: previous.recap ?? null, ...(previous.leagueNote && { leagueNote: previous.leagueNote }), scout,
};
writeFileSync(file, JSON.stringify(snapshot, null, 2) + "\n");
const index = new URL("../lib/weeks/index.ts", import.meta.url);
const src = readFileSync(index, "utf8");
if (!src.includes(`"./${week}.json"`)) writeFileSync(index, src
  .replace(/((?:import w\d+ from "\.\/\d+\.json";\n)+)/, `$1import w${week} from "./${week}.json";\n`)
  .replace(/export const weeks = \[([^\]]*)\]/, `export const weeks = [$1, w${week}]`));
console.log(`Wrote lib/weeks/${week}.json — ${finals.length} finals, ${byes.length} byes, dynasty ${dynasty ? "captured" : "skipped"}, recap ${snapshot.recap ? "kept" : "empty"}, scout's notes ${scout ? "captured" : "skipped"}.`);
