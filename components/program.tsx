import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Ink } from "@/components/ink";
import { AnalyticsSettingsButton } from "@/components/site-analytics";
import type { DynastyRow } from "@/lib/dynasty";
import type { Note } from "@/lib/insights";
import type { LiveRow } from "@/lib/live";
import { coachSms, firstNames } from "@/lib/managers";
import { LEAGUE_ID } from "@/lib/sleeper";
import type { Snapshot } from "@/lib/weeks";

export const PLAYOFF_TEAMS = 6; // Sleeper settings.playoff_teams
export const PLAYOFF_START = 15; // Sleeper settings.playoff_week_start
/** From here on the standings are the finished regular season: playoff results never move them. */
export const isPostseason = (week: number) => week >= PLAYOFF_START;

type Names = Record<string, { name: string }>;
type Href = (rosterId: number) => string | undefined;

const pts = (n: number) => n.toFixed(2);
const thousands = (n: number) => `${(n / 1000).toFixed(1)}k`;
const pct = (p: number) => `${Math.round(p * 100)}%`;
const record = (r: { wins: number; losses: number; ties: number }) => `${r.wins}–${r.losses}${r.ties ? `–${r.ties}` : ""}`;

type Meme = NonNullable<NonNullable<Snapshot["recap"]>["meme"]>;

// Covers whose story picture doesn't fit the oval get a copy made for it: the same picture at full size, same two inks,
// with the caption placed and sized to sit inside the oval. The story keeps the original.
const OVAL_COPY: Record<string, string> = {
  "/assets/week-5.webp": "/assets/week-5-cover.webp", // caption scaled down in place
  "/assets/week-8.webp": "/assets/week-8-cover.webp", // caption stacked four lines high, above the oval's narrow foot
  "/assets/week-9.webp": "/assets/week-9-cover.webp", // caption stacked three lines high, above the oval’s narrow foot
  "/assets/week-10.webp": "/assets/week-10-cover.webp", // square photo: caption restacked three lines high on a faded foot
  "/assets/week-11.webp": "/assets/week-11-cover.webp", // cropped in on the face (the full painting shrinks it to ~20px), title restacked on a faded foot
  "/assets/week-12.webp": "/assets/week-12-cover.webp", // bottom panel only, name/score labels enlarged (Kartik's moved off the oval's edge), caption restacked on a faded foot
  "/assets/week-13.webp": "/assets/week-13-cover.webp", // upper medallions pulled into the oval arc with single-word labels, top header dropped, caption restacked on a faded foot
};

// Covers shown whole and big in a square-cornered frame instead of the oval, for posters lettered edge to edge.
const SQUARE_COVER = new Set([
  "/assets/week-14.webp", // the six-panel "Choose your fighter" playoff poster
  "/assets/week-15.webp", // the WrestleMania XV / Ass-Star Weekend double bill, in full color
]);

export function Cover({ items, meme, children }: { items: ReactNode[]; meme?: Meme | null; children: ReactNode }) {
  return <header className="cover">
    <p className="topline">{items.map((t, i) => <span key={i}>{i > 0 && <i aria-hidden="true">★</i>}{t}</span>)}</p>
    {meme?.src && SQUARE_COVER.has(meme.src)
      ? <div className="vignette poster">
        {/* eslint-disable-next-line @next/next/no-img-element -- static poster, same file as the story's */}
        <img src={meme.src} alt={meme.alt ?? meme.caption} width={meme.width} height={meme.height} fetchPriority="high" />
      </div>
      : meme
      ? <div className="vignette meme" role="img" aria-label={meme.alt ?? "Reaction photo: a man in a blazer doubled over, laughing and wincing"}><span style={meme.src ? {
        backgroundImage: `url(${OVAL_COPY[meme.src] ?? meme.src})`,
      } : undefined} /></div>
      : <div className="vignette" role="img" aria-label="Engraved bust of a football player in a leather helmet, holding a ball"><span /></div>}
    <h1>Sunk Pick Fallacy</h1>
    <div className="orn" aria-hidden="true" />
    <div className="issue">{children}</div>
  </header>;
}

export function Name({ id, names, href }: { id: number; names: Names; href?: Href }) {
  const first = firstNames[id];
  const to = href?.(id);
  const sms = coachSms(id);
  const team = names[id]?.name ?? "Unclaimed";
  return <span className="name">
    {to ? <a href={to} data-track-link={to.startsWith("#game-") ? "story" : "final"} data-track-id={id}><b>{team}</b></a> : <b>{team}</b>}
    {first && <small>{sms
      ? <a href={sms} aria-label={`text Coach ${first}`} data-track-link="coach_text" data-track-id={id} className="ph-no-capture">Coach {first}</a>
      : <>Coach {first}</>}</small>}
  </span>;
}

function Move({ by, since = "last week" }: { by?: number; since?: string }) {
  if (by === undefined) return <span className="move" />;
  const label = by > 0 ? `Up ${by} since ${since}` : by < 0 ? `Down ${-by} since ${since}` : `Same spot since ${since}`;
  return <span className="move" data-dir={by > 0 ? "up" : by < 0 ? "down" : "same"} title={label}>
    <span aria-hidden="true">{by > 0 ? `▲ ${by}` : by < 0 ? `▼ ${-by}` : "—"}</span>
    <span className="sr-only">{label}</span>
  </span>;
}

const moved = (before: Map<number, number> | undefined, id: number, now: number) => (before?.has(id) ? before.get(id)! - now : undefined);

// The reaction photo, shrunk to a stamp: pinned next to top-100 players who bust or land on IR.
function Stamp({ title = "Reaction photo" }: { title?: string }) {
  return <span className="stamp" aria-hidden="true" title={title} />;
}

// The Court, home page only. The throne and the watchman belong to the rank on show, never to a manager.
function CourtMark({ rank, teams }: { rank: number; teams: number }) {
  const [src, alt] = rank === 1 ? ["/assets/court/throne-24.png", "On the throne"]
    : rank === 10 && teams === 10 ? ["/assets/court/watchman-24.png", "On the night’s watch"] : [];
  // eslint-disable-next-line @next/next/no-img-element -- a 24px ornament; next/image adds nothing here
  return src ? <img className="mark" src={src} alt={alt} width={24} height={24} /> : null;
}

function Wall() {
  return <li className="wall">
    {/* eslint-disable-next-line @next/next/no-img-element -- small static engraving */}
    <img src="/assets/court/wall.webp" alt="" width={720} height={72} />
    <span>The Wall · Playoff line</span>
  </li>;
}

// Offices of the realm, by dynasty rank.
const OFFICES = ["Sovereign", "Hand of the King", "Master of Coin", "Master of Whisperers", "Master of Laws", "Grand Maester", "Hedge Knight", "Sellsword", "Flea Bottom Regular", "Watchman of the Night"];

export function LiveStandings({ rows, names, before, href }: { rows: LiveRow[]; names: Names; before: Map<number, number>; href: Href }) {
  return <ol className="live">{rows.flatMap((r, i) => {
    const w = r.week;
    const opp = w?.opponent ? names[w.opponent]?.name : null;
    return [<li key={r.rosterId}>
      <span className="n">{i + 1}<CourtMark rank={i + 1} teams={rows.length} /></span>
      <Move by={moved(before, r.rosterId, i + 1)} since="kickoff" />
      <Name id={r.rosterId} names={names} href={href} />
      <p className="rec"><b>{record(r)}{r.projected && <>
        <span className="to" aria-hidden="true"> → </span><span className="sr-only">, {w?.state === "final" ? "now" : "projected"} </span>{record(r.projected)}
      </>}</b>{pts(r.pf)} pts</p>
      {w && <p className="wk" data-state={w.state}>{
        w.opponent == null ? (w.state === "pre" ? <>No matchup set · proj {w.projected.toFixed(1)}</> : <>No opponent · {pts(w.points)} pts</>)
        : w.state === "final" ? <>{w.winProb > 0.5 ? "Won" : w.winProb < 0.5 ? "Lost" : "Tied"} {pts(w.points)}–{pts(w.oppPoints)} vs {opp}</>
        : w.state === "live" ? <>{pts(w.points)} · proj {w.projected.toFixed(1)} vs {opp} · <b>{pct(w.winProb)}</b></>
        : <>vs {opp} · proj {w.projected.toFixed(1)} · <b>{pct(w.winProb)}</b> to win</>
      }</p>}
      {r.busts.length > 0 && <p className="bust">{r.busts.map(b => <span key={b.name}><Stamp />{b.name} {pts(b.points)}</span>)}</p>}
    </li>, ...(i + 1 === PLAYOFF_TEAMS && rows.length > PLAYOFF_TEAMS ? [<Wall key="wall" />] : [])];
  })}</ol>;
}

export function StandingsTable({ snap, href }: { snap: Snapshot; href?: Href }) {
  return <table className="table">
    <caption className="sr-only">{isPostseason(snap.week) ? "Final regular-season standings" : `Standings after week ${snap.week}`}</caption>
    <thead><tr><th scope="col">Pos.</th><th scope="col">Club</th><th scope="col">W</th><th scope="col">L</th><th scope="col">For</th><th scope="col">Agst.</th></tr></thead>
    <tbody>{snap.standings.flatMap((s, i) => [
      <tr key={s.rosterId}><td>{i + 1}</td><td><Name id={s.rosterId} names={snap.teams} href={href} /></td><td>{s.wins}</td><td>{s.losses}</td><td>{pts(s.pf)}</td><td>{pts(s.pa)}</td></tr>,
      ...(i + 1 === PLAYOFF_TEAMS ? [<tr key="line" className="line" aria-hidden="true"><td colSpan={6}>★ Playoff line ★</td></tr>] : []),
    ])}</tbody>
  </table>;
}

// Standings keep their original seeds. The four clubs below the Wall have their own race.
export function DraftOrder({ snap }: { snap: Snapshot }) {
  const rows = snap.draftOrder;
  if (!rows?.length) return null;
  const coach = (id: number) => firstNames[id] ?? snap.teams[id].name;
  const weeks = [15, 16, 17];
  const draw = rows.some(r => r.pick === null);
  return <section className="race" aria-labelledby="max-pf">
    <h2 className="shead" id="max-pf">Race for 1.01</h2>
    <p className="sub">{Number(snap.season) + 1} rookie draft · {snap.week < 17 ? `Provisional through Week ${snap.week}` : "Through Week 17 · Pending stat corrections"}</p>
    <table className="draft-board">
      <caption className="sr-only">Non-playoff draft order by lowest Max PF. Gap is points above the leader.</caption>
      <thead><tr>
        <th scope="col">Pick</th><th scope="col">Coach</th>
        {weeks.map(w => <th scope="col" key={w} className="split">Wk {w}</th>)}
        <th scope="col">Max PF</th><th scope="col">Gap</th>
      </tr></thead>
      <tbody>{rows.map(r => <tr key={r.rosterId} className={r.pick === 1 ? "first-pick" : undefined}>
        <td className="slot"><span>{r.pick === null ? "Tied" : `1.0${r.pick}`}</span></td>
        <th scope="row">{coach(r.rosterId)}
          {r.ownerId !== r.rosterId && <small>Pick to {coach(r.ownerId)}</small>}
          {r.weekly.length > 1 && <small className="splits">{r.weekly.map((n, i) => <span key={weeks[i]}>W{weeks[i]} {pts(n)}</span>)}</small>}
        </th>
        {weeks.map((w, i) => <td className="split" key={w}>{r.weekly[i] == null ? <span aria-label="Pending">—</span> : pts(r.weekly[i])}</td>)}
        <td className="total">{pts(r.total)}</td>
        <td>{r.total === rows[0].total ? "—" : `+${pts(r.total - rows[0].total)}`}</td>
      </tr>)}</tbody>
    </table>
    <p className="sub">Lowest Max PF in Weeks <span>15–17</span> picks first. Each week’s best legal lineup can include bench and taxi players.</p>
    {draw && <p className="sub">If Max PF and regular-season record are still tied after Week 17, the commissioner draws for those picks.</p>}
  </section>;
}

export function DynastyList({ rows, names, before, href, notes, offices }: { rows: DynastyRow[]; names: Names; before?: Map<number, number>; href?: Href; notes?: Map<number, Note>; offices?: boolean }) {
  return <ol className="dynasty">{rows.map((d, i) => {
    const hurt = d.hurt.find(h => h.status === "IR" && h.rank <= 100);
    return <li key={d.rosterId}>
    <span className="n">{i + 1}</span>
    <div>
      <div className="head"><span className="who"><Name id={d.rosterId} names={names} href={href} />{hurt && <Stamp title={`${hurt.name} is on IR`} />}</span><Move by={moved(before, d.rosterId, i + 1)} /></div>
      {offices && OFFICES[i] && <p className="office">{OFFICES[i]}</p>}
      <p className="val"><b>{Math.round(d.score)}</b>power · {d.record} · on pace for {d.projectedWins.toFixed(1)} wins</p>
      <p className="val">Value {thousands(d.total)} · picks {thousands(d.picks)}{d.age ? ` · average age ${d.age.toFixed(1)}` : ""}</p>
      <p className="assets">{d.top.map(t => t.name).join(" · ")}</p>
      {notes?.get(d.rosterId) && <p className="scout">{notes.get(d.rosterId)!.text}</p>}
    </div>
  </li>;
  })}</ol>;
}

function Press({ meme }: { meme: Meme }) {
  const width = meme.width ?? 440, height = meme.height ?? 322;
  return <figure className="press" style={{ maxWidth: Math.min(460, Math.round(440 * width / height)) }}>
    {/* eslint-disable-next-line @next/next/no-img-element -- small static duotone; next/image adds nothing here */}
    <img src={meme.src ?? "/assets/meme-reaction.webp"} alt={meme.alt ?? (meme.src ? meme.caption : "A man in a blazer doubled over, laughing and wincing")} width={width} height={height} loading="lazy" />
    <figcaption>{meme.caption}<span>Photo: the group chat</span></figcaption>
  </figure>;
}

// Story copy as written: a blank line starts a new paragraph, a single line break stays a line break.
function Story({ text }: { text: string }) {
  return <div className="body">{text.split(/\n{2,}/).map((p, i) => <p key={i}><Ink text={p} /></p>)}</div>;
}

export function Recap({ snap }: { snap: Snapshot }) {
  const { recap, leagueNote } = snap;
  if (!recap) return null;
  const game = (m: number) => snap.finals.find(f => f.matchup === m)!;
  const memeOn = (m: number) => !!recap.meme && [game(m).winner, game(m).loser].includes(recap.meme.rosterId);
  return <section className="notes" aria-labelledby={`recap-${snap.week}`} data-track-section="recap" data-track-week={snap.week}>
    <h2 className="shead" id={`recap-${snap.week}`}>Week {snap.week} recap</h2>
    <p className="sub"><Ink text={recap.headline} /></p>
    {recap.featured.map(f => {
      const g = game(f.matchup);
      return <article key={f.matchup} id={`game-${f.matchup}`} className="card" data-track-story={`game-${f.matchup}`} data-track-week={snap.week} data-track-matchup={f.matchup}>
        <div className="box">
          <div><Name id={g.winner} names={snap.teams} /><strong>{pts(g.winnerPoints)}</strong></div>
          <span>Final</span>
          <div className="l"><Name id={g.loser} names={snap.teams} /><strong>{pts(g.loserPoints)}</strong></div>
        </div>
        {f.hook && <h3><Ink text={f.hook} /></h3>}
        {f.body && <Story text={f.body} />}
        <ul className="receipts" aria-label="Receipts">{f.receipts.map(r => <li key={r.label}><span>{r.label}</span><i /><b>{r.value}</b></li>)}</ul>
        {memeOn(f.matchup) && <Press meme={recap.meme!} />}
      </article>;
    })}
    {recap.meme && !recap.featured.some(f => memeOn(f.matchup)) && <Press meme={recap.meme} />}
    {/* No matchup, so no score box, and no data-track-story: Tuesday's report only knows week-N-game-M stories. */}
    {leagueNote && <article className="card league-note" id="league-note">
      <h3><Ink text={leagueNote.hook} /></h3>
      <Story text={leagueNote.body} />
    </article>}
  </section>;
}

export function Finals({ snap }: { snap: Snapshot }) {
  return <section aria-labelledby={`finals-${snap.week}`} data-track-section="final_scores" data-track-week={snap.week}>
    <h2 className="shead small" id={`finals-${snap.week}`}>Week {snap.week} final scores</h2>
    <ol className="finals">{snap.finals.map(f => <li key={f.matchup} id={`final-${f.matchup}`}>
      <span>{snap.teams[f.winner].name} <b>{pts(f.winnerPoints)}</b></span>
      <span className="l">{snap.teams[f.loser].name} <b>{pts(f.loserPoints)}</b></span>
    </li>)}</ol>
    {!!snap.byes?.length && <>
      <h3 className="byes">Byes · no opponent</h3>
      <ul className="finals">{snap.byes.map(b => <li key={b.rosterId}><span>{snap.teams[b.rosterId].name} <b>{pts(b.points)}</b></span></li>)}</ul>
    </>}
  </section>;
}

export function BackIssues({ weeks, current }: { weeks: Snapshot[]; current?: number }) {
  return <nav className="issues" aria-labelledby="issues" data-track-section="back_issues">
    <h2 className="shead small" id="issues">Back issues</h2>
    <ol>{[...weeks].reverse().map(w => <li key={w.week}>
      <a href={`/week/${w.week}`} aria-current={w.week === current ? "page" : undefined} data-track-link="back_issue" data-track-week={w.week}>
        <b>Week {w.week}</b><span>{w.recap ? <Ink text={w.recap.headline} /> : "Final scores and standings"}</span>
      </a>
    </li>)}</ol>
  </nav>;
}

export function Footer({ children }: { children: ReactNode }) {
  return <footer className="foot">
    <div className="orn" aria-hidden="true" />
    <p>{children}</p>
    <p><a href={`https://sleeper.com/leagues/${LEAGUE_ID}`} target="_blank" rel="noreferrer" data-track-link="sleeper">League on Sleeper <ArrowUpRight size={14} aria-hidden="true" /></a></p>
    <p><a href="/privacy">Privacy</a> · <AnalyticsSettingsButton /></p>
  </footer>;
}
