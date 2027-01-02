/* eslint-disable @next/next/no-img-element -- design previews; small static artwork */
import "./scroll.css";
import { Ink } from "@/components/ink";
import { Price } from "@/components/price";
import { Name, PLAYOFF_TEAMS } from "@/components/program";
import { k, moments, pts, rec, roman, type Data } from "./data";
import { Draft, Final, Labels, Poster, Shame, Stories, WeekLine } from "./parts";

// Titles on every row: the Small Council above the Wall, the gutter below it.
const TITLES = ["The Iron Throne", "Hand of the King", "Master of Coin", "Master of Whisperers", "Master of Laws", "Grand Maester", "Hedge Knight", "Sellsword", "Flea Bottom", "Night’s Watch"];
// Who inherits the realm one day. No throne here, only people waiting for it.
const HEIRS = ["Heir Apparent", "The Spare", "Ward of the Crown", "Squire", "Page", "Cupbearer", "Third Son", "Distant Cousin", "Disinherited", "Snow"];

export function Scroll({ d }: { d: Data }) {
  return <div className="look scroll-look"><div className="vellum">
    <i className="rod" aria-hidden="true" />
    <header>
      <p className="top">Sent by raven in Week {d.week} · <Price seed={0.335} /></p>
      <i className="raven" role="img" aria-label="A raven, engraved by Thomas Bewick" />
      <h1>Sunk Pick Fallacy</h1>
      <p className="asof"><b>A true account of the realm, as of now</b><span>Updated {d.stamp}</span></p>
    </header>

    <main>
      <Final d={d}><h2>Two claimants remain</h2><p className="sub">The final, Week {d.week}</p></Final>
      <figure className="plate-fig"><Poster snap={d.recap} eager /><figcaption>Plate {roman(d.recap.week)}. {d.recap.recap!.meme?.caption}</figcaption></figure>

      <section aria-labelledby="standings">
        <h2 id="standings">The War for the Throne</h2>
        <p className="sub">Live standings, final regular season</p>
        <ol className="roll">{d.rows.flatMap((r, i) => [
          <li key={r.rosterId} data-rank={i + 1}>
            <span className="n">{roman(i + 1)}</span>
            <div className="who"><em>{TITLES[i]}</em><Name id={r.rosterId} names={d.names} /></div>
            <p className="rec"><b>{rec(r)}</b>{pts(r.pf)}</p>
            <WeekLine r={r} names={d.names} /><Shame r={r} />
          </li>,
          ...(i + 1 === PLAYOFF_TEAMS ? [<li key="wall" className="wall"><img src="/looks/wallband.webp" alt="" /><span>The Wall, or playoff line</span></li>] : []),
        ])}</ol>
      </section>

      {d.draft && <section aria-labelledby="prince">
        <h2 id="prince">The Prince That Was Promised</h2>
        <p className="sub">Race for 1.01 in the {Number(d.draft.season) + 1} rookie draft</p>
        <Draft snap={d.draft} />
        <p className="sub">Lowest Max PF in Weeks 15–17 picks first.</p>
      </section>}

      <section className="line" aria-labelledby="dynasty">
        <i className="maester" role="img" aria-label="An old scholar reading, drawn by Howard Pyle" />
        <h2 id="dynasty">The Line of Succession</h2>
        <p className="sub">Dynasty power rankings</p>
        <ol>{d.dynasty.map((t, i) => <li key={t.rosterId}>
          <span className="n">{roman(i + 1)}</span>
          <div className="entry">
            <em>{HEIRS[i]}</em>
            <Name id={t.rosterId} names={d.names} />
            <p className="pow"><b>{Math.round(t.score)}</b>power</p>
            <p className="val">Value {k(t.total)}, picks {k(t.picks)}{t.age ? `, age ${t.age.toFixed(1)}` : ""}</p>
            <p className="assets">{t.top.map(x => x.name).join(", ")}</p>
          </div>
          {d.notes.get(t.rosterId) && <p className="aside"><i aria-hidden="true">☞</i>{d.notes.get(t.rosterId)!.text}</p>}
        </li>)}</ol>
      </section>

      <section className="letters" aria-labelledby="recap">
        <h2 id="recap">Dark Wings, Dark Words</h2>
        <p className="sub">The Week {d.recap.week} recap</p>
        <p className="lede"><Ink text={d.recap.recap!.headline} /></p>
        <Stories snap={d.recap} caps seal={<img className="wax" src="/looks/seal.webp" alt="" />} />
      </section>

      <section aria-labelledby="finals">
        <h2 id="finals">Trials by Combat</h2>
        <p className="sub">Week {d.last.week} final scores</p>
        <ol className="bouts">{d.last.finals.map(f => <li key={f.matchup}>
          <p><span>{d.last.teams[f.winner].name}</span><b>{pts(f.winnerPoints)}</b></p>
          <p className="l"><span>{d.last.teams[f.loser].name}</span><b>{pts(f.loserPoints)}</b></p>
          <Labels list={moments(d.last, f.matchup)} />
        </li>)}</ol>
      </section>
      <nav aria-labelledby="issues">
        <h2 id="issues">The Citadel’s Archives</h2>
        <p className="sub">Back issues</p>
        <ol className="archive">{[...d.weeks].reverse().map(w => <li key={w.week}><a href={`/week/${w.week}`}><b>{roman(w.week)}</b><span><Ink text={w.recap?.headline ?? "Final scores and standings"} /></span></a></li>)}</ol>
      </nav>
    </main>
    <footer><img src="/looks/ic-owl.webp" alt="" /><p>Valar morghulis. All seasons must end.</p><small>Live scores from Sleeper, dynasty values from FantasyCalc. Art from Thomas Bewick (1797), Howard Pyle (1903) and A. C. Fox-Davies (1909), public domain.</small></footer>
    <i className="rod foot-rod" aria-hidden="true" />
  </div></div>;
}
