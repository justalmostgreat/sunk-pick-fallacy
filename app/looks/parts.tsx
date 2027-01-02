/* eslint-disable @next/next/no-img-element -- design previews; small static artwork */
import { DraftRow, MaxLineup } from "@/components/draft-row";
import { Ink } from "@/components/ink";
import { Name } from "@/components/program";
import type { LiveRow } from "@/lib/live";
import type { Snapshot } from "@/lib/weeks";
import { coach, moments, pts, type Data, type Moment } from "./data";

const pct = (p: number) => `${Math.round(p * 100)}%`;

/** This week's line, word for word what the live standings say today. */
export function WeekLine({ r, names }: { r: LiveRow; names: Data["names"] }) {
  const w = r.week;
  if (!w) return null;
  const opp = w.opponent ? names[w.opponent]?.name : null;
  return <p className="wk">{
    w.opponent == null ? (w.state === "pre" ? <>No matchup set · proj {w.projected.toFixed(1)}</> : <>No opponent · {pts(w.points)} pts</>)
    : w.state === "final" ? <>{w.winProb > 0.5 ? "Won" : w.winProb < 0.5 ? "Lost" : "Tied"} {pts(w.points)}–{pts(w.oppPoints)} vs {opp}</>
    : w.state === "live" ? <>{pts(w.points)} · proj {w.projected.toFixed(1)} vs {opp} · <b>{pct(w.winProb)}</b></>
    : <>vs {opp} · proj {w.projected.toFixed(1)} · <b>{pct(w.winProb)}</b> to win</>
  }</p>;
}

export function Shame({ r }: { r: LiveRow }) {
  return r.busts.length ? <p className="shame"><b>Shame!</b> {r.busts.map(b => `${b.name} ${pts(b.points)}`).join(" · ")}</p> : null;
}

/** The championship, while it's being played. */
export function Final({ d, children }: { d: Data; children?: React.ReactNode }) {
  if (!d.final) return null;
  const [a, b] = d.final;
  return <section className="final" aria-label="The final">
    {children}
    <div className="duel">
      {[a, b].map((r, i) => <div key={r.rosterId} data-side={i ? "r" : "l"}><Name id={r.rosterId} names={d.names} /><strong>{pts(r.week!.points)}</strong><span>{pct(r.week!.winProb)} to win</span></div>)}
    </div>
    <div className="odds" aria-hidden="true"><i style={{ width: pct(a.week!.winProb) }} /></div>
  </section>;
}

export function Draft({ snap }: { snap: Snapshot }) {
  const rows = snap.draftOrder!, wk = [15, 16, 17];
  return <table className="draft-board">
    <caption className="sr-only">Non-playoff draft order by lowest Max PF</caption>
    <thead><tr><th scope="col">Pick</th><th scope="col">Coach</th>{wk.map(w => <th scope="col" key={w} className="split">Wk {w}</th>)}<th scope="col">Max PF</th><th scope="col">Gap</th></tr></thead>
    <tbody>{rows.map(r => <DraftRow key={r.rosterId} entry={r} weeks={wk} coach={coach(r.rosterId, snap)} owner={r.ownerId === r.rosterId ? undefined : coach(r.ownerId, snap)} gap={r.total - rows[0].total} />)}</tbody>
  </table>;
}

export function Labels({ list, icons = "ic" }: { list: Moment[]; icons?: "ic" | "ink" }) {
  return list.length ? <ul className="labels">{list.map(m => <li key={m.key} data-key={m.key}><img src={`/looks/${icons}-${m.key}.webp`} alt="" /><span><b>{m.say}</b><small>{m.means}</small></span></li>)}</ul> : null;
}

/** Story copy exactly as written. `caps` swaps the first letter for an illuminated one when there's a drawing of it. */
export function Tale({ text, caps }: { text: string; caps?: boolean }) {
  const first = text[0], lit = caps && "HIP".includes(first);
  return <div className="body">{text.split(/\n{2,}/).map((p, i) => <p key={i}>{i === 0 && lit
    ? <><i className="cap" style={{ maskImage: `url(/looks/cap-${first}.webp)`, WebkitMaskImage: `url(/looks/cap-${first}.webp)` }} /><span className="sr-only">{first}</span><Ink text={p.slice(1)} /></>
    : <Ink text={p} />}</p>)}</div>;
}

export function Receipts({ list }: { list: { label: string; value: string }[] }) {
  return <ul className="receipts">{list.map(r => <li key={r.label}><span>{r.label}</span><i /><b>{r.value}</b></li>)}</ul>;
}

export function Poster({ snap, eager }: { snap: Snapshot; eager?: boolean }) {
  const m = snap.recap?.meme;
  return m?.src ? <img className="plate" src={m.src} alt={m.alt ?? m.caption} width={m.width} height={m.height} loading={eager ? "eager" : "lazy"} /> : null;
}

/** The recap's stories, then the league note. Each look supplies the frame around them. */
export function Stories({ snap, caps, score, seal, icons }: { snap: Snapshot; caps?: boolean; score?: (g: Snapshot["finals"][number]) => React.ReactNode; seal?: React.ReactNode; icons?: "ic" | "ink" }) {
  const { recap, leagueNote } = snap;
  const entry = snap.draftOrder?.find(r => r.rosterId === leagueNote?.lineupRosterId), lineup = entry?.weekly.find(w => w.week === snap.week);
  return <>
    {recap!.featured.map(f => {
      const g = snap.finals.find(x => x.matchup === f.matchup)!;
      return <article key={f.matchup} id={`game-${f.matchup}`} className="tale">
        {score ? score(g) : <div className="box"><div><Name id={g.winner} names={snap.teams} /><strong>{pts(g.winnerPoints)}</strong></div><span>Final</span><div className="l"><Name id={g.loser} names={snap.teams} /><strong>{pts(g.loserPoints)}</strong></div></div>}
        <Labels list={moments(snap, f.matchup)} icons={icons} />
        <h3><Ink text={f.hook} /></h3>
        <Tale text={f.body} caps={caps} />
        <Receipts list={f.receipts} />
        {seal}
      </article>;
    })}
    {leagueNote && <article className="tale note" id="league-note">
      <h3><Ink text={leagueNote.hook} /></h3>
      <Tale text={leagueNote.body} caps={caps} />
      {entry && lineup && <details className="note-lineup"><summary>{coach(entry.rosterId, snap)}’s Week {lineup.week} Max PF lineup · {pts(lineup.points)}</summary><MaxLineup {...lineup} /></details>}
      {seal}
    </article>}
  </>;
}
