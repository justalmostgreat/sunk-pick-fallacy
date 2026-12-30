// Self-check for the live and dynasty models: node scripts/check-models.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { gameClock, kickoffStandings, liveStandings, score } from "../lib/live.ts";
import { dynastyRankings } from "../lib/dynasty.ts";
import { deepNotes, ELIGIBLE, weekReport } from "../lib/deep-notes.ts";
import { bestLineup, draftOrder } from "./max-pf.mjs";
import { regularSeasonTable, weekResults } from "../lib/finals.ts";
import { noteCandidates, scoutNotes } from "../lib/insights.ts";
import { cleanReply, parseBlurb, splitHook } from "../lib/blurb.ts";
import phones from "../lib/coaches.json" with { type: "json" };
import { coachSms, firstNames } from "../lib/managers.ts";

const scoring = { rec: 0.5, bonus_rec_te: 0.5, rec_yd: 0.1, pass_td: 4 };
assert.equal(score({ rec: 4, bonus_rec_te: 4, rec_yd: 50, pts_ppr: 99 }, scoring), 9); // TE premium, unknown keys ignored

const clock = gameClock({ events: [
  { status: { period: 1, displayClock: "15:00", type: { state: "pre" } }, competitions: [{ competitors: [{ team: { abbreviation: "BUF" } }, { team: { abbreviation: "WSH" } }] }] },
  { status: { period: 3, displayClock: "15:00", type: { state: "in" } }, competitions: [{ competitors: [{ team: { abbreviation: "KC" } }, { team: { abbreviation: "DEN" } }] }] },
  { status: { period: 4, displayClock: "0:00", type: { state: "post" } }, competitions: [{ competitors: [{ team: { abbreviation: "GB" } }, { team: { abbreviation: "ATL" } }] }] },
] });
assert.equal(clock.get("WAS"), 1); // ESPN's WSH is Sleeper's WAS
assert.equal(clock.get("KC"), 0.5);
assert.equal(clock.get("GB"), 0);

const player = (id, team, pts) => ({ player_id: id, stats: { rec: pts * 2 }, player: { first_name: id, last_name: "X", position: "WR", team, injury_status: null } });
const projections = [player("a1", "GB", 10), player("a2", "KC", 10), player("a3", "GB", 10), player("b1", "BUF", 10), player("b2", "SEA", 10)]; // SEA is on bye
const roster = (id, wins, losses, fpts) => ({ roster_id: id, owner_id: String(id), players: [], settings: { wins, losses, ties: 0, fpts } });
const rosters = [roster(1, 0, 1, 100), roster(2, 1, 0, 90)];
const matchups = [
  { roster_id: 1, matchup_id: 1, points: 33, starters: ["a1", "a2", "a3", "0"], players_points: { a1: 22, a2: 8, a3: 3 } },
  { roster_id: 2, matchup_id: 1, points: 0, starters: ["b1", "b2"], players_points: {} },
];
const input = { rosters, matchups, projections, scoring: { rec: 0.5 }, clock, top100: new Set(["a1", "a3"]) };
const rows = liveStandings({ ...input, countWeek: true });
const one = rows.find(r => r.rosterId === 1), two = rows.find(r => r.rosterId === 2);
assert.equal(one.week.projected, 22 + 8 + 5 + 3); // final + half a game left + final bust + nothing for the empty slot
assert.equal(two.week.projected, 10); // bye player adds nothing
assert.equal(one.week.state, "live");
assert.equal(one.week.oppPoints, 0);
assert.ok(one.week.winProb > 0.99 && Math.abs(one.week.winProb + two.week.winProb - 1) < 1e-9);
assert.deepEqual(one.busts, [{ name: "a3 X", points: 3 }]); // finished top-100 starter under 5; a1 scored 22
assert.deepEqual([one.projected, two.projected], [{ wins: 1, losses: 1, ties: 0 }, { wins: 1, losses: 1, ties: 0 }]); // under way, so the favorite takes it
assert.equal(rows[0].rosterId, 1); // both project 1–1; season points plus this week's 33–0 break the tie
const later = liveStandings({ ...input, countWeek: false });
assert.equal(later[0].rosterId, 2); // week already counted: records alone decide
assert.equal(later[0].projected, null);

// Trailing 0–33 but favored (50 projected to 38): the week goes to the favorite, not the current leader.
const comeback = { ...input, projections: projections.map(p => (p.player_id === "b1" ? player("b1", "BUF", 50) : p)), countWeek: true };
const [first, second] = liveStandings(comeback);
assert.equal(first.rosterId, 2);
assert.ok(first.week.points < first.week.oppPoints && first.week.winProb > 0.5);
assert.deepEqual([first.projected, second.projected], [{ wins: 2, losses: 0, ties: 0 }, { wins: 0, losses: 2, ties: 0 }]);

// Kickoff baseline: the table before this week counted for anything, record then points.
assert.deepEqual(kickoffStandings({ ...input, countWeek: true }).map(r => [r.rosterId, r.projected]), [[2, null], [1, null]]);
// Once Sleeper has counted the week (team 1 won 33–0), the baseline takes that result back out.
const counted = kickoffStandings({ ...input, rosters: [roster(1, 1, 1, 133), roster(2, 1, 1, 90)], countWeek: false });
const c1 = counted.find(r => r.rosterId === 1), c2 = counted.find(r => r.rosterId === 2);
assert.deepEqual([c1.wins, c1.losses, c1.pf, c2.wins, c2.losses, c2.pf], [0, 1, 100, 1, 0, 90]);
assert.equal(counted[0].rosterId, 2); // back to 1–0 over 0–1

// A matchup nobody has kicked off in (all BUF, still pregame) moves nothing, however lopsided its projections.
const idle = { ...input, countWeek: true,
  rosters: [...rosters, roster(3, 1, 0, 50), roster(4, 0, 1, 200)],
  matchups: [...matchups, { roster_id: 3, matchup_id: 2, points: 0, starters: ["c1"], players_points: {} }, { roster_id: 4, matchup_id: 2, points: 0, starters: ["c2"], players_points: {} }],
  projections: [...projections, player("c1", "BUF", 5), player("c2", "BUF", 40)] };
const now = liveStandings(idle);
const r3 = now.find(r => r.rosterId === 3), r4 = now.find(r => r.rosterId === 4);
assert.deepEqual([r3.week.state, r3.projected, r3.standingWins, r4.projected, r4.standingWins], ["pre", null, 1, null, 0]);
assert.ok(r4.week.winProb > 0.75); // 35 projected points up, still not counted before kickoff
assert.deepEqual(now.map(r => r.rosterId), [1, 2, 3, 4]); // team 1 played its way to 1–1 and past team 3 on points
assert.deepEqual(kickoffStandings(idle).map(r => r.rosterId), [2, 3, 4, 1]);
// Nothing kicked off anywhere (Tuesday until Thursday night): the live table is the kickoff table, with no projected records.
const tuesday = { ...idle, matchups: idle.matchups.map(m => ({ ...m, points: 0, players_points: {} })), clock: new Map() };
assert.deepEqual(liveStandings(tuesday).map(r => r.rosterId), kickoffStandings(tuesday).map(r => r.rosterId));
assert.ok(liveStandings(tuesday).every(r => r.projected === null && r.week.state === "pre"));

// The playoffs: the table is the finished regular season before kickoff, during the games, and after Sleeper scores them.
// Team 1 (0–1) plays team 2 (1–0); teams 3 and 4 have no opponent and share a null matchup_id.
const bye = (roster_id, id, points) => ({ roster_id, matchup_id: null, points, starters: [id], players_points: points ? { [id]: points } : {} });
const round = { ...input, playoffs: true, rosters: idle.rosters, projections: [...projections, player("c1", "KC", 5), player("c2", "KC", 40)],
  matchups: [...matchups, bye(3, "c1", 12), bye(4, "c2", 60)] };
const over = new Map([...clock].map(([team]) => [team, 0]));
const stages = {
  before: { ...round, countWeek: true, matchups: round.matchups.map(m => ({ ...m, points: 0, players_points: {} })), clock: new Map([...clock].map(([team]) => [team, 1])) },
  during: { ...round, countWeek: true },
  final: { ...round, countWeek: true, clock: over },
  scored: { ...round, countWeek: false, clock: over }, // Sleeper has scored the week and left every record alone
};
const official = [[2, 1, 0, 90], [3, 1, 0, 50], [4, 0, 1, 200], [1, 0, 1, 100]];
for (const [stage, playoffWeek] of Object.entries(stages)) {
  const table = liveStandings(playoffWeek), start = kickoffStandings(playoffWeek);
  for (const t of [table, start]) assert.deepEqual(t.map(r => [r.rosterId, r.wins, r.losses, r.pf]), official, `${stage}: the seeds moved`); // so no arrows either
  assert.ok(table.every(r => r.projected === null), `${stage}: a playoff game reached a record`);
  // The games themselves stay on the table.
  const [r2, r3, r4, r1] = table;
  assert.deepEqual([r1.week.opponent, r2.week.opponent, r3.week.opponent, r4.week.opponent], [2, 1, null, null], stage);
  assert.equal(r1.week.state, { before: "pre", during: "live" }[stage] ?? "final");
  assert.deepEqual([r1.week.points, r2.week.oppPoints, r4.week.points], stage === "before" ? [0, 0, 0] : [33, 33, 60]);
  assert.ok(Math.abs(r1.week.winProb + r2.week.winProb - 1) < 1e-9 && r1.week.winProb > 0.5);
}
// The same games in the regular season do move it, so the cases above can fail.
assert.notDeepEqual(liveStandings({ ...stages.during, playoffs: false }).map(r => r.rosterId), official.map(([id]) => id));
assert.notDeepEqual(kickoffStandings({ ...stages.scored, playoffs: false }).map(r => [r.rosterId, r.wins, r.losses, r.pf]), official);
// A round Sleeper hasn't drawn yet: ten nulls, no games, same seeds.
const undrawn = liveStandings({ ...stages.before, matchups: stages.before.matchups.map(m => ({ ...m, matchup_id: null })) });
assert.deepEqual(undrawn.map(r => [r.rosterId, r.week.opponent]), official.map(([id]) => [id, null]));

const values = [
  { player: { name: "Star", sleeperId: "s", position: "QB", maybeAge: 24 }, value: 9000, redraftValue: 0, overallRank: 5 }, // out for the season
  { player: { name: "Vet", sleeperId: "v", position: "RB", maybeAge: 30 }, value: 1000, redraftValue: 5000, overallRank: 150 },
  { player: { name: "2027 1st", position: "PICK" }, value: 3000, redraftValue: 0, overallRank: 20 },
  { player: { name: "2028 1st", position: "PICK" }, value: 2000, redraftValue: 0, overallRank: 40 },
];
const league = {
  rosters: [{ ...rosters[0], players: ["s"] }, { ...rosters[1], players: ["v", "nobody"] }],
  values,
  traded: [{ season: "2027", round: 1, roster_id: 1, owner_id: 2 }], // team 1 traded its 2027 1st to team 2
  projections: [{ player_id: "s", stats: {}, player: { first_name: "", last_name: "", position: "QB", team: null, injury_status: "IR" } }],
  season: "2026",
  rounds: 1,
  played: 1,
  weeks: 14,
};
const dyn = dynastyRankings({ ...league, cuts: {} });
const t1 = dyn.find(d => d.rosterId === 1), t2 = dyn.find(d => d.rosterId === 2);
assert.deepEqual([t1.players, t1.picks, t2.players, t2.picks], [9000, 2000, 1000, 8000]);
assert.equal(t1.record, "0–1");
assert.ok(Math.abs(t2.projectedWins - (1 + 13 / (1 + Math.exp(-0.5)))) < 1e-9); // 1–0 plus 13 games at ~62%
assert.equal(dyn[0].rosterId, 2); // more long-run value loses to a far better season (and record)
assert.ok(Math.abs(t2.score - (50 + 50 * 9000 / 11000)) < 1e-9);
assert.deepEqual(t1.hurt, [{ name: "Star", status: "IR", rank: 5 }]);
assert.equal(t2.age, 30);
assert.equal(dynastyRankings({ ...league, cuts: { s: 0.5 } }).find(d => d.rosterId === 1).total, 6500); // injury cut

// Scout's notes: four teams, two weeks. Team 1 wins both (one squeaker); team 4 scores big but loses twice.
const final = (matchup, winner, loser, winnerPoints, loserPoints) => ({ matchup, winner, loser, winnerPoints, loserPoints });
const snap = (week, finals, mvp) => ({ week, season: "2026", capturedAt: "", teams: {}, finals, standings: [{ rosterId: 1 }], dynasty: null, recap: null, mvp });
const weeks = [
  snap(1, [final(1, 1, 2, 120, 118), final(2, 3, 4, 150, 140)], { 1: { name: "Ace", points: 30 } }),
  snap(2, [final(1, 1, 3, 130, 125), final(2, 2, 4, 160, 145)], { 1: { name: "Ace", points: 35 } }),
];
const row = (rosterId, total, picks, age) => ({ rosterId, total, picks, age, players: total - picks, score: 0, record: "", projectedWins: 0, top: [], hurt: [] });
const dynasty = [row(1, 900, 100, 24), row(2, 800, 300, 27), row(3, 700, 200, 25), row(4, 600, 150, 26)];
const said = [...noteCandidates({ weeks, dynasty, first: { 1: "Jag" }, playoffStart: 15 })].flatMap(([id, cs]) => cs.map(c => `${id}:${c.text}`));
assert.ok(said.includes("1:Won 2 straight."));
assert.ok(said.includes("1:Ace has been the top scorer every week, 65.00 total."));
assert.ok(said.includes("1:Averaging 125.0 a week, worst in the league."));
assert.ok(said.includes("4:Lost 2 straight."));
assert.ok(said.includes("4:4–2 against the whole league, 0–2 in real life. Unlucky.")); // 140 and 145 beat most of the league
assert.ok(!said.some(s => s.startsWith("1:") && s.includes("Unlucky")));
for (let s = 0; s < 60; s++) {
  const notes = scoutNotes({ weeks, dynasty, first: {}, playoffStart: 15, seed: s / 60 });
  assert.equal(notes.size, 4);
  const kinds = [...notes.values()].map(n => n.kind);
  assert.ok(kinds.every(k => kinds.filter(x => x === k).length <= 2)); // variety
}
assert.deepEqual(scoutNotes({ weeks, dynasty, first: {}, playoffStart: 15, seed: 0.42 }), scoutNotes({ weeks, dynasty, first: {}, playoffStart: 15, seed: 0.42 })); // same seed, same notes
// Season-long notes: four teams, two weeks, lineup QB / RB / FLEX.
const mu = (roster_id, matchup_id, starters, pp, bench = []) => ({ roster_id, matchup_id, starters, players: [...starters, ...bench], players_points: pp, points: starters.reduce((a, p) => a + pp[p], 0) });
const people = Object.fromEntries([["q", "QB"], ["r", "RB"], ["w", "WR"], ["d", "WR"]].flatMap(([k, position]) => [1, 2, 3, 4, 9].map(i => [`${k}${i}`, { name: `${k.toUpperCase()} ${i}`, position }])));
const played = Object.fromEntries(Object.keys(people).map(p => [p, { points: 0, played: true }]));
const season = {
  week: 2, playoffStart: 15, slots: ["QB", "RB", "FLEX", "BN", "BN"], scoring: { rush_yd: 0.1, pass_yd: 0.04 },
  teams: { 1: "One", 2: "Two", 3: "Three", 4: "Four" }, first: { 1: "Jag", 2: "Andrew", 4: "Cody" },
  matchups: [
    [mu(1, 1, ["q1", "r1", "w1"], { q1: 20, r1: 2, w1: 10, r9: 15, d2: 0 }, ["r9", "d2"]), mu(2, 1, ["q2", "r2", "w2"], { q2: 25, r2: 10, w2: 5, d1: 0 }, ["d1"]),
      mu(3, 2, ["q3", "r3", "w3"], { q3: 20, r3: 10, w3: 5 }), mu(4, 2, ["q4", "r4", "w4"], { q4: 10, r4: 10, w4: 10 })],
    [mu(1, 1, ["q1", "r1", "w1"], { q1: 20, r1: 2, w1: 10, r9: 15 }, ["r9"]), mu(3, 1, ["q3", "r3", "w3"], { q3: 20, r3: 10, w3: 5 }),
      mu(2, 2, ["q2", "r2", "w2"], { q2: 20, r2: 9, w2: 1 }), mu(4, 2, ["q4", "r4", "w4"], { q4: 11, r4: 11, w4: 11, d1: 10 }, ["d1"])],
  ],
  projected: [{}, {}],
  stats: [played, { ...played, d1: { points: 10, played: true }, d2: { points: 1, played: true } }],
  players: people,
  moves: [[{ type: "free_agent", status: "complete", adds: null, drops: { d1: 2 }, roster_ids: [2] }, { type: "free_agent", status: "complete", adds: null, drops: { d2: 1 }, roster_ids: [1] }], []],
  draft: [],
  rosters: { 1: [], 2: [], 3: [], 4: ["d1"] },
};
const deep = deepNotes(season);
const textOf = (id, kind) => deep[id].filter(c => c.kind === kind).map(c => c.text);
// R 9 started over R 1 both weeks turns two losses (by 8 and 3) into wins.
assert.deepEqual(textOf(1, "swap"), ["Starting R 9 over R 1 in the 2 weeks Jag had both would have made Jag 2–0, not 0–2."]);
// D 1, dropped by Andrew in Week 1, scored 10 in Week 2: in for W 2 (1 point), 39 beats Cody's 33.
assert.deepEqual(textOf(2, "got away"), ["Andrew dropped D 1 in Week 1. D 1’s 10.00 in Week 2 would have beaten Cody instead of losing by 3.00. D 1 is on Cody’s roster now."]);
assert.deepEqual(textOf(1, "got away"), []); // D 2's 1 point flips nothing, so no note
assert.deepEqual(textOf(1, "projected"), []); // no projections, no projection notes
assert.ok(deep[1].some(c => c.kind === "costly call" && c.text.startsWith("Lost Week 2 to Three by 3.00 with R 9’s 15.00 on the bench.")));
assert.ok(deep[2].some(c => c.text === "Andrew lost Week 2 by 3.00. 31 more rushing yards, or 76 passing yards, would have flipped it."));
// The Tuesday report on the same league's Week 2: One lost to Three by 3, Two lost to Four by 3.
const report = weekReport(season, { commissioner: 1, playoffTeams: 2 });
const gameOf = loser => report.games.find(g => g.loser === loser);
assert.equal(report.games.length, 2);
assert.ok(gameOf(1).angles.includes("Jag lost by 3.00 with R 9’s 15.00 on the bench. R 1 started and scored 2.00."));
assert.ok(gameOf(1).angles.includes("Jag was 31 rushing yards, or 76 passing yards, from a win."));
assert.ok(gameOf(1).tags.includes("the commissioner is in it") && gameOf(1).tags.includes("bench flip"));
assert.ok(gameOf(2).angles.includes("Andrew dropped D 1 in Week 1. D 1 scored 10.00 this week, enough to flip it (now on Cody’s roster)."));
assert.ok(gameOf(2).angles.includes("Now: Cody 1–1, 3rd (up 1) · Andrew 1–1, 2nd (down 1).")); // Andrew led after Week 1; Three passes, Cody stays out on points
assert.ok(!gameOf(2).tags.includes("playoff line"));
assert.ok(report.around.some(a => a.startsWith("In the playoffs today: ")));
assert.ok(report.games.every(g => g.angles.every(a => a.trim() !== "---"))); // readers.mjs inserts above the first "---"

// The same league with Week 3 as its first playoff week: Andrew knocks out Jag by 2 while Three and Cody sit on byes.
const third = [mu(1, 1, ["q1", "r1", "w1"], { q1: 20, r1: 2, w1: 10, r9: 15 }, ["r9"]), mu(2, 1, ["q2", "r2", "w2"], { q2: 20, r2: 9, w2: 5 }),
  mu(3, null, ["q3", "r3", "w3"], { q3: 25, r3: 10, w3: 5 }), mu(4, null, ["q4", "r4", "w4"], { q4: 10, r4: 5, w4: 5 })];
const bracket = { ...season, week: 3, playoffStart: 3, matchups: [...season.matchups, third], moves: [...season.moves, []],
  projected: [{}, {}, { q1: 30, r1: 9, w1: 9, q2: 20, r2: 9, w2: 9 }], stats: [...season.stats, { ...played, d2: { points: 13, played: true } }] };
const post = deepNotes(bracket);
const records = text => [...text.matchAll(/\b(\d+)–(\d+)(?:–(\d+))?\b/g)].map(m => Number(m[1]) + Number(m[2]) + Number(m[3] ?? 0));
const stated = Object.values(post).flat().flatMap(c => records(c.text));
assert.ok(stated.length >= 4 && stated.every(n => n === 2), `a playoff game in a record: ${stated}`);
assert.deepEqual(post[1].filter(c => c.kind === "swap").map(c => c.text), textOf(1, "swap")); // still two weeks, still 2–0 against 0–2
// One playoff game is still worth a note: the bench call, the margin, the projections, a dropped player.
const jag = post[1].map(c => c.text);
assert.ok(jag.includes("Lost Week 3 to Andrew by 2.00 with R 9’s 15.00 on the bench. R 1 started and scored 2.00."));
assert.ok(jag.includes("Jag lost Week 3 by 2.00. 21 more rushing yards, or 51 passing yards, would have flipped it."));
assert.ok(jag.includes("Sleeper had Jag beating Andrew by 10.0 in Week 3. Jag lost by 2.00."));
assert.ok(jag.includes("Jag dropped D 2 in Week 1. D 2’s 13.00 in Week 3 would have beaten Andrew instead of losing by 2.00. D 2 is still a free agent."));
// Flips in both seasons: every one is a win, and only the regular-season one is in the record.
const both = deepNotes({ ...bracket, stats: [season.stats[0], { ...season.stats[1], d2: { points: 14, played: true } }, bracket.stats[2]] });
assert.ok(both[1].some(c => c.text.includes("That’s 2 wins D 2 would have added: Jag would be 1–1 in the regular season.")));
// The Tuesday report: one real game, the final seeds, and nobody moving or crossing the line.
const knockout = weekReport(bracket, { commissioner: 1, playoffTeams: 2 });
assert.deepEqual(knockout.games.map(g => [g.winner, g.loser]), [[2, 1]]);
assert.ok(knockout.around.includes("Final seeds: Three 2–0, Andrew 1–1. Missed the playoffs: Cody 1–1, Jag 0–2."));
assert.ok(!knockout.around.some(a => a.startsWith("On the move")) && !knockout.games[0].tags.includes("playoff line"));
assert.ok(knockout.games[0].angles.includes("Regular season: Andrew 1–1, 2nd · Jag 0–2, 4th."));
assert.ok(knockout.games[0].tags.includes("bench flip") && knockout.games[0].tags.includes("nail-biter by 2.00"));

// The saved notes join the draw, and the picks still respect the two-per-kind cap.
const withDeep = [...weeks.slice(0, -1), { ...weeks.at(-1), scout: { 1: [{ kind: "swap", score: 5, text: "Saved note." }] } }];
assert.ok(noteCandidates({ weeks: withDeep, dynasty, first: {}, playoffStart: 15 }).get(1).some(c => c.text === "Saved note."));
assert.ok(Array.from({ length: 40 }, (_, s) => scoutNotes({ weeks: withDeep, dynasty, first: {}, playoffStart: 15, seed: s / 40 }).get(1).text).includes("Saved note."));

// A playoff week on the page: it counts toward a run of results, never toward a record or the points faced.
const postseason = { weeks: [...weeks, { ...snap(3, [final(1, 2, 4, 200, 190)]), byes: [{ rosterId: 1, points: 90 }, { rosterId: 3, points: 80 }] }], dynasty, first: {}, playoffStart: 3 };
const four = noteCandidates(postseason).get(4).map(c => c.text);
assert.ok(four.includes("4–2 against the whole league, 0–2 in real life. Unlucky.") && four.includes("Lost 3 straight."));
assert.ok(four.some(t => t.startsWith("Has faced 310.00 points, the most in the league."))); // 150 + 160, not the playoff 200

// A playoff week: four real games and two byes. The byes share a null matchup_id and must never become a game.
const scored = (roster_id, matchup_id, points) => ({ roster_id, matchup_id, points });
const playoff = [scored(1, 1, 168.1), scored(2, 2, 110.7), scored(3, 5, 148.44), scored(4, 2, 128.12), scored(5, null, 108.78),
  scored(6, 4, 134.98), scored(7, 1, 177.58), scored(8, 5, 152.7), scored(9, 4, 142.72), scored(10, null, 108.66)];
const results = weekResults(playoff);
assert.deepEqual(results.finals.map(f => [f.matchup, f.winner, f.loser]), [[1, 7, 1], [2, 4, 2], [4, 9, 6], [5, 8, 3]]);
assert.deepEqual(results.byes, [{ rosterId: 5, points: 108.78 }, { rosterId: 10, points: 108.66 }]);
assert.deepEqual(weekResults(playoff.map(m => ({ ...m, matchup_id: null }))).finals, []); // a bracket not drawn yet has no games
// The table counts regular-season weeks only, and a week without an opponent adds points but no result.
const regular = [[scored(1, 1, 100), scored(2, 1, 90), scored(3, null, 80)], [scored(1, 1, 50), scored(3, 1, 60), scored(2, null, 70)]];
const seeds = [{ rosterId: 1, wins: 1, losses: 1, ties: 0, pf: 150, pa: 150 }, { rosterId: 3, wins: 1, losses: 0, ties: 0, pf: 140, pa: 50 }, { rosterId: 2, wins: 0, losses: 1, ties: 0, pf: 160, pa: 100 }];
assert.deepEqual(regularSeasonTable(regular, [1, 2, 3], 3), seeds);
assert.deepEqual(regularSeasonTable([...regular, playoff], [1, 2, 3], 3), seeds);
// Max PF uses historical rosters, independent of starters, opponents or consolation wins.
const positions = ["QB", "RB", "RB", "WR", "WR", "WR", "TE", "TE", "RB", "WR", "QB", "QB"];
const catalog = Object.fromEntries(positions.map((pos, i) => [`p${i}`, { full_name: `Player ${i}`, fantasy_positions: [pos] }]));
const line = (id, taxiPoints) => ({
  roster_id: id, matchup_id: null, points: 110, starters: Object.keys(catalog).slice(0, 11),
  players: Object.keys(catalog), players_points: Object.fromEntries(Object.keys(catalog).map((p, i) => [p, i === 11 ? taxiPoints : 10])),
});
const slots = ["QB", "RB", "RB", "WR", "WR", "WR", "TE", "FLEX", "FLEX", "FLEX", "SUPER_FLEX"];
const extra = line(8, 20.01);
extra.players_points.p10 = 15;
assert.equal(bestLineup(extra, slots, catalog).cents, 12501); // two of the three QBs, never a QB in FLEX
assert.deepEqual(bestLineup({ players: ["a", "b", "c"], players_points: { a: 30, b: 20, c: -1 } }, ["RB", "WR"], {
  a: { fantasy_positions: ["RB", "WR"] }, b: { fantasy_positions: ["RB"] }, c: { fantasy_positions: ["WR"] },
}), { cents: 5000, ids: ["b", "a"] }); // assign a to WR, not the first eligible slot
assert.throws(() => bestLineup({ ...extra, players: ["p1", "p1"] }, ["RB", "RB"], catalog), /complete lineup/);
assert.throws(() => bestLineup({ ...extra, players_points: {} }, slots, catalog), /Missing points/);
assert.throws(() => bestLineup(extra, slots, {}), /position/);

const orderInput = {
  standings: [10, 5, 4, 7, 1, 2, 6, 8, 3, 9].map(rosterId => ({ rosterId, wins: rosterId === 6 ? 6 : 5, ties: 0 })),
  league: { season: "2026", roster_positions: [...slots, "BN"], settings: { playoff_week_start: 15, playoff_teams: 6, last_scored_leg: 17 } },
  matchups: {
    14: [line(3, 100)], 15: [line(1, 0), line(3, 12.01), line(6, 10), line(8, 10), line(9, 11)],
    16: [line(3, 10), line(6, 14), line(8, 12.01), line(9, 12)], 17: [3, 6, 8, 9].map(id => line(id, 10)),
  },
  players: catalog, traded: [{ season: "2027", round: 1, roster_id: 8, owner_id: 2 }],
};
const opening = draftOrder({ ...orderInput, through: 15 });
assert.deepEqual(opening.map(r => [r.pick, r.rosterId, r.ownerId, r.total]), [
  [1, 8, 2, 110], [2, 6, 6, 110], [3, 9, 9, 111], [4, 3, 3, 112.01],
]); // worse regular-season record wins equal points, and the pick still belongs to the buyer
const closing = draftOrder({ ...orderInput, through: 17 });
assert.deepEqual(closing.map(r => [r.pick, r.total]), [[null, 332.01], [null, 332.01], [3, 333], [4, 334]]);
const history = closing.find(r => r.rosterId === 8).weekly;
assert.deepEqual(history.map(w => [w.week, w.points]), [[15, 110], [16, 112.01], [17, 110]]);
assert.deepEqual(history[1].lineup.filter(p => !p.started).map(p => [p.name, p.points]), [["Player 11", 12.01]]);
assert.equal(history[1].actual, 110);
assert.ok(!history[0].lineup.some(p => p.id === "p11"));
assert.throws(() => draftOrder({ ...orderInput, through: 18 }), /playoff weeks/);
assert.throws(() => draftOrder({ ...orderInput, through: 16, matchups: { ...orderInput.matchups, 16: [line(8, 0)] } }), /Incomplete/);
const unscored = line(3, 0);
for (const id of unscored.players) unscored.players_points[id] = 0;
assert.throws(() => draftOrder({ ...orderInput, through: 17, matchups: { ...orderInput.matchups, 17: [unscored, ...orderInput.matchups[17].slice(1)] } }), /Unscored/);
orderInput.matchups[15][1].players_points.p11 = 11.99; // a correction affects the next cumulative order
assert.equal(draftOrder({ ...orderInput, through: 17 })[0].rosterId, 3);

// Every frozen week: numbered games only, each team in one game or on a bye, stories on games that happened, and no playoff results in the table.
const frozen = readdirSync(new URL("../lib/weeks/", import.meta.url)).filter(f => /^\d+\.json$/.test(f))
  .map(f => JSON.parse(readFileSync(new URL(`../lib/weeks/${f}`, import.meta.url), "utf8"))).sort((x, y) => x.week - y.week);
// Every displayed lineup must account for its full weekly score, once per player and slot.
for (const row of [...closing, ...frozen.flatMap(w => w.draftOrder ?? [])]) {
  assert.equal(row.weekly.reduce((sum, w) => sum + Math.round(w.points * 100), 0), Math.round(row.total * 100));
  for (const w of row.weekly) {
    assert.deepEqual(w.lineup.map(p => p.slot), slots);
    assert.equal(new Set(w.lineup.map(p => p.id)).size, slots.length);
    assert.ok(w.lineup.every(p => p.name && ELIGIBLE[p.slot].includes(p.position)));
    assert.equal(w.lineup.reduce((sum, p) => sum + Math.round(p.points * 100), 0), Math.round(w.points * 100));
  }
}
for (const w of frozen) {
  assert.ok(w.finals.every(f => Number.isInteger(f.matchup)), `Week ${w.week}: a final without a matchup`);
  const ids = [...w.finals.flatMap(f => [f.winner, f.loser]), ...(w.byes ?? []).map(b => b.rosterId)];
  assert.equal(new Set(ids).size, ids.length, `Week ${w.week}: a team appears twice`);
  assert.ok((w.recap?.featured ?? []).every(f => w.finals.some(g => g.matchup === f.matchup)), `Week ${w.week}: a story without a game`);
  if (w.leagueNote?.lineupRosterId != null) {
    const entry = w.draftOrder?.find(r => r.rosterId === w.leagueNote.lineupRosterId);
    assert.ok(entry?.weekly.some(s => s.week === w.week), `Week ${w.week}: league note missing its Max PF lineup`);
  }
  assert.ok(w.standings.every(t => t.wins + t.losses + t.ties <= 14), `Week ${w.week}: a playoff result in the regular-season table`);
  const games = Math.min(w.week, 14);
  for (const c of Object.values(w.scout ?? {}).flat()) assert.ok(records(c.text).every(n => n === games), `Week ${w.week}: not a ${games}-game record in "${c.text}"`);
}

// Blurb parser: the real formats from the Week 1 and Week 2 blurbs.
assert.deepEqual(splitHook("CODY’S BALL KNOWLEDGE ISN’T ENOUGH. 151.04 points, and more"), { hook: "CODY’S BALL KNOWLEDGE ISN’T ENOUGH.", body: "151.04 points, and more" });
assert.deepEqual(splitHook("YALL REALLY LET THE COMMISH GET KENNETH WALKER 😼😭 I went into MNF"), { hook: "YALL REALLY LET THE COMMISH GET KENNETH WALKER 😼😭", body: "I went into MNF" });
assert.deepEqual(splitHook("THE COMMISH HAS FALLEN ALREADY. 🙌🏽 Jit puts up"), { hook: "THE COMMISH HAS FALLEN ALREADY. 🙌🏽", body: "Jit puts up" });
const blurbTeams = [{ id: 1, names: ["Jag", "Commish"] }, { id: 2, names: ["Andrew"] }, { id: 3, names: ["Adi", "Aditya"] }, { id: 4, names: ["Jit"] }];
const blurbFinals = [{ matchup: 1, winner: 4, loser: 1 }, { matchup: 2, winner: 2, loser: 3 }];
const parsed = parseBlurb("🚨 WEEK 2 RECAP 🚨\n\nANDREW ESCAPES 😭 Aditya stays winless.\n\nTHE COMMISH HAS FALLEN. 🙌🏽 Jit beat Jag.\nmeme: Jag - Oof\ncover: meme", blurbTeams, blurbFinals);
assert.equal(parsed.headline, "🚨 WEEK 2 RECAP 🚨");
assert.deepEqual(parsed.games.map(g => [g.matchup, g.hook, g.body]), [[2, "ANDREW ESCAPES 😭", "Aditya stays winless."], [1, "THE COMMISH HAS FALLEN. 🙌🏽", "Jit beat Jag."]]);
assert.deepEqual([parsed.meme, parsed.cover, parsed.problems], [{ rosterId: 1, caption: "Oof" }, true, []]);
assert.ok(parseBlurb("SOMETHING HAPPENED 💀 but no names.", blurbTeams, blurbFinals).problems.length); // nothing to place: refuse
assert.deepEqual(splitHook("CODY WINS… BUT AT WHAT COST The story goes here."), { hook: "CODY WINS… BUT AT WHAT COST", body: "The story goes here." });
const emailBody = "WEEK 3 RECAP\n\nTHE COMMISH WINS. Jag scored\nmore than Jit this week.\n\nmeme: Jag - I ain't write back\ncover: meme\nmeme-image: /assets/week-3-geno.png";
const emailTail = "\n\nOn Tue, Sep 29, 2026 at 6:32 PM github-actions[bot] <\n***@***.***> wrote:\n\n> Assigned #7\n> Old story Adi beat Andrew.\nmeme: Adi - Quoted directive must never run\ncover: meme";
const emailParsed = parseBlurb(emailBody + emailTail, blurbTeams, blurbFinals);
assert.deepEqual(emailParsed.problems, []);
assert.equal(emailParsed.games.length, 1);
assert.equal(emailParsed.games[0].body, "Jag scored more than Jit this week.");
assert.equal(emailParsed.meme.rosterId, 1);
assert.equal(emailParsed.meme.src, "/assets/week-3-geno.png");
assert.equal(cleanReply("On Sunday, Jag decided to win.\nThat is the whole story."), "On Sunday, Jag decided to win.\nThat is the whole story.");
assert.ok(parseBlurb(emailBody + "\n[image: image.png]", blurbTeams, blurbFinals).problems.some(p => p.includes("email image attachments")));
assert.ok(parseBlurb("THE COMMISH WINS. Jag beat Jit.\ncover: meme", blurbTeams, blurbFinals).problems.length);
assert.ok(parseBlurb(emailBody.replace("/assets/week-3-geno.png", "https://github.com/user-attachments/assets/private"), blurbTeams, blurbFinals).problems.length);
assert.ok(parseBlurb(emailBody.replace("/assets/week-3-geno.png", "/assets/../secret.png"), blurbTeams, blurbFinals).problems.length);
assert.equal(parseBlurb("WEEK 3 RECAP\nTHE COMMISH WINS. Jag beat Jit.\nADI WINS. Adi beat Andrew.", blurbTeams, blurbFinals).games.length, 2);
// A headline that names coaches stays the headline instead of claiming one of their games.
const named = parseBlurb("WEEK 6 RECAP 🚨 Jit takes the throne and Adi’s prayers have hands\n\nTHE COMMISH FALLS. Jit beat Jag.\n\nPRAYERS WORK. Andrew lost to Adi.", blurbTeams, blurbFinals);
assert.equal(named.headline, "WEEK 6 RECAP 🚨 Jit takes the throne and Adi’s prayers have hands");
assert.deepEqual([named.games.map(g => g.matchup), named.problems], [[1, 2], []]);
// So does a "headline:" line without the WEEK N RECAP opener; every paragraph is then a story.
const titled = parseBlurb("headline: LUCKY 🚨 Jit takes the throne and Adi wakes up\n\nTHE COMMISH FALLS. Jit beat Jag.\n\nPRAYERS WORK. Andrew lost to Adi.", blurbTeams, blurbFinals);
assert.equal(titled.headline, "LUCKY 🚨 Jit takes the throne and Adi wakes up");
assert.deepEqual([titled.games.map(g => g.matchup), titled.problems], [[1, 2], []]);

// Coach phone links: every named coach, including Jag. Aditya shares Adi's line.
const expected = {
  Cody: "sms:+15127058862", Kartik: "sms:+15129447692", Mateo: "sms:+12817017994", Adi: "sms:+13172940319",
  Pranav: "sms:+19494443827", Jit: "sms:+15128797920", Jorge: "sms:+14692332661", Andrew: "sms:+19792481448",
  Arjun: "sms:+15129640714", Jag: "sms:+15125876628",
};
assert.equal(phones.Aditya, phones.Adi);
assert.equal(phones.Jag, "+15125876628");
assert.equal(Object.keys(phones).filter(n => n !== "Aditya").length, 10);
for (const [id, name] of Object.entries(firstNames)) {
  assert.equal(coachSms(Number(id)), expected[name], name);
  assert.ok(!coachSms(Number(id))?.startsWith("tel:"), name);
}
console.log("models ok");
