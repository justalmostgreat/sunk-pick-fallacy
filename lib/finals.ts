// Turning Sleeper's raw matchups into results. Shared by the Tuesday snapshot and the scout, so both agree on who played whom.
import type { Matchup } from "./sleeper";

type Side = Pick<Matchup, "roster_id" | "matchup_id" | "points">;
const cents = (n: number) => Math.round(n * 100) / 100;

// A null matchup_id means Sleeper gave the team no opponent (a playoff bye, or a bracket slot not drawn yet).
// Two teams without one share the null, not a game: they are never paired with each other.
const opponent = <T extends Side>(games: T[], m: T) =>
  m.matchup_id == null ? undefined : games.find(o => o.matchup_id === m.matchup_id && o.roster_id !== m.roster_id);

/** One week's real games in matchup order, and the teams that scored without playing anyone. */
export function weekResults(games: Side[]) {
  const finals = [...new Set(games.map(m => m.matchup_id))].filter(id => id != null).sort((a, b) => a - b).flatMap(id => {
    const [a, b] = games.filter(m => m.matchup_id === id).sort((x, y) => (y.points ?? 0) - (x.points ?? 0));
    return b ? [{ matchup: id, winner: a.roster_id, loser: b.roster_id, winnerPoints: a.points ?? 0, loserPoints: b.points ?? 0 }] : [];
  });
  const byes = games.filter(m => !opponent(games, m)).map(m => ({ rosterId: m.roster_id, points: m.points ?? 0 }));
  return { finals, byes };
}

/** The regular-season table (wins, then points), rebuilt from every result. Playoff weeks never touch it: the seeds are set. */
export function regularSeasonTable(weeks: Side[][], rosterIds: number[], playoffStart: number) {
  const table = new Map(rosterIds.map(id => [id, { rosterId: id, wins: 0, losses: 0, ties: 0, pf: 0, pa: 0 }]));
  for (const games of weeks.slice(0, playoffStart - 1)) for (const m of games) {
    const t = table.get(m.roster_id), opp = opponent(games, m), mine = m.points ?? 0;
    if (!t) continue;
    t.pf += mine;
    if (!opp) continue;
    const theirs = opp.points ?? 0;
    t.pa += theirs;
    if (mine > theirs) t.wins++; else if (mine < theirs) t.losses++; else t.ties++;
  }
  return [...table.values()]
    .sort((a, b) => b.wins + b.ties / 2 - (a.wins + a.ties / 2) || b.pf - a.pf)
    .map(t => ({ ...t, pf: cents(t.pf), pa: cents(t.pa) }));
}
