// Shared data for the five Game of Thrones design previews. Everything here is real: live Sleeper feeds plus the saved weeks.
// Preview only. Once one look is picked, it moves into the main pages and this folder goes away.
import { PLAYOFF_START, PLAYOFF_TEAMS } from "@/components/program";
import { dynastyRankings } from "@/lib/dynasty";
import { scoutNotes } from "@/lib/insights";
import { gameClock, liveStandings } from "@/lib/live";
import { firstNames } from "@/lib/managers";
import { feeds, teamName } from "@/lib/sleeper";
import { weeks, type Snapshot } from "@/lib/weeks";

export type Moment = { key: "ladder" | "fire" | "axe" | "raven" | "beacon"; say: string; means: string };

const rankOf = (ids: number[]) => new Map(ids.map((id, i) => [id, i + 1]));
export const pts = (n: number) => n.toFixed(2);
export const k = (n: number) => `${(n / 1000).toFixed(1)}k`;
export const rec = (r: { wins: number; losses: number; ties: number }) => `${r.wins}–${r.losses}${r.ties ? `–${r.ties}` : ""}`;
export const roman = (n: number) => ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII"][n] ?? String(n);
export const coach = (id: number, snap: Snapshot) => firstNames[id] ?? snap.teams[id].name;

/** The quotes, each fired by something that happened in the scores. Plain English always rides along. */
export function moments(snap: Snapshot, matchup: number): Moment[] {
  const g = snap.finals.find(f => f.matchup === matchup);
  if (!g) return [];
  const seed = rankOf(snap.standings.map(s => s.rosterId)), who = (id: number) => coach(id, snap);
  const margin = g.winnerPoints - g.loserPoints, out: Moment[] = [];
  const a = seed.get(g.winner)!, b = seed.get(g.loser)!;
  if (g.winnerPoints >= 150) out.push({ key: "fire", say: "Dracarys", means: `${who(g.winner)} scored ${pts(g.winnerPoints)}` });
  if (margin >= 50) out.push({ key: "axe", say: "Red Wedding", means: `won by ${pts(margin)}` });
  if (snap.week >= PLAYOFF_START && a <= PLAYOFF_TEAMS && b <= PLAYOFF_TEAMS && a - b >= 1) out.push({ key: "ladder", say: "Chaos is a ladder", means: `the ${a} seed beat the ${b} seed` });
  const last = [...weeks].reverse().find(w => w.week < snap.week && w.finals.some(f => [f.winner, f.loser].includes(g.winner) && [f.winner, f.loser].includes(g.loser)));
  const prev = last?.finals.find(f => [f.winner, f.loser].includes(g.winner) && [f.winner, f.loser].includes(g.loser));
  if (last && prev?.winner === g.loser) out.push({ key: "raven", say: "The North remembers", means: `payback for Week ${last.week}` });
  if (margin < 5) out.push({ key: "beacon", say: "Not today", means: `survived by ${pts(margin)}` });
  return out;
}

/** Playoff teams that haven't lost since the bracket began. */
function claimants(upTo: number) {
  const first = weeks.find(w => w.week === PLAYOFF_START);
  if (!first) return [];
  const alive = new Set(first.standings.slice(0, PLAYOFF_TEAMS).map(s => s.rosterId));
  for (const w of weeks) if (w.week >= PLAYOFF_START && w.week < upTo) for (const f of w.finals) alive.delete(f.loser);
  return [...alive];
}

export async function load() {
  const state = await feeds.state();
  const [league, rosters, users, matchups, projections] = await Promise.all([feeds.league(), feeds.rosters(), feeds.users(), feeds.matchups(state.week), feeds.projections(state.season, state.week)]);
  const [espn, values, traded] = await Promise.all([feeds.scoreboard().catch(() => null), feeds.values().catch(() => null), feeds.tradedPicks().catch(() => [])]);
  const clock = espn?.week?.number === state.week ? gameClock(espn) : new Map<string, number>();
  const top100 = new Set((values ?? []).filter(v => v.overallRank <= 100).flatMap(v => (v.player.sleeperId ? [v.player.sleeperId] : [])));
  const owner = new Map(users.map(u => [u.user_id, u]));
  const playoffs = state.week >= league.settings.playoff_week_start;
  const rows = liveStandings({ rosters, matchups, projections, scoring: league.scoring_settings, clock, countWeek: league.settings.last_scored_leg < state.week, playoffs, top100 });
  const last = weeks[weeks.length - 1];
  const dynasty = (values && dynastyRankings({ rosters, values, traded, projections, season: league.season, rounds: league.settings.draft_rounds, played: league.settings.last_scored_leg, weeks: league.settings.playoff_week_start - 1 })) || last.dynasty!;
  const names: Record<string, { name: string }> = Object.fromEntries(rosters.map(r => [r.roster_id, { name: teamName(owner.get(r.owner_id)) }]));
  const alive = claimants(state.week);
  const final = rows.filter(r => alive.includes(r.rosterId));
  return {
    week: state.week, names, rows, last, weeks, dynasty, playoffs,
    before: last.dynasty ? rankOf(last.dynasty.map(d => d.rosterId)) : undefined,
    recap: [...weeks].reverse().find(w => w.recap?.featured.some(f => f.body))!,
    draft: weeks.findLast(w => w.season === last.season && w.draftOrder?.length),
    final: final.length === 2 && final[0].week?.opponent === final[1].rosterId ? final : null,
    notes: scoutNotes({ weeks, dynasty, first: firstNames, live: rows, playoffStart: PLAYOFF_START, seed: 0.42 }),
    gamesLive: espn?.events.filter(e => e.status.type.state === "in").length ?? 0,
    stamp: new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "2-digit", timeZone: "America/New_York", timeZoneName: "short" }).format(new Date()),
  };
}
export type Data = Awaited<ReturnType<typeof load>>;
