/* eslint-disable @next/next/no-img-element -- design previews; small static artwork */
import "./court.css";
import { Ink } from "@/components/ink";
import { Price } from "@/components/price";
import { Name, PLAYOFF_TEAMS } from "@/components/program";
import { k, moments, pts, rec, type Data } from "./data";
import { Draft, Final, Labels, Poster, Shame, Stories, WeekLine } from "./parts";

// Offices on the dynasty list, as they run today. No throne there: it's a projection.
const OFFICES = ["Sovereign", "Hand of the King", "Master of Coin", "Master of Whisperers", "Master of Laws", "Grand Maester", "Hedge Knight", "Sellsword", "Flea Bottom Regular", "Watchman of the Night"];

export function Court({ d }: { d: Data }) {
  return <div className="look court-look">
    <header>
      <div className="hall">
        <p className="top"><span>By order of the Commissioner</span><span>Week {d.week}</span><span><Price seed={0.335} /></span></p>
        <img className="king" src="/looks/king.webp" alt="A weary king on a throne of swords, holding a scepter topped with a football" width={2100} height={1659} />
      </div>
      <div className="title">
        <h1>Sunk Pick Fallacy</h1>
        <p><b>The realm, as of now</b><span>Updated {d.stamp}</span></p>
      </div>
      <Final d={d}><h2>You win or you finish second</h2><p className="sub">The final · Week {d.week}</p></Final>
      <figure className="hung">
        <img className="rail" src="/looks/sword.webp" alt="" />
        <Poster snap={d.recap} eager />
        <figcaption>Hung in the great hall: Week {d.recap.week}</figcaption>
      </figure>
    </header>

    <main>
      <section aria-labelledby="standings">
        <h2 id="standings">The War for the Throne</h2>
        <p className="sub">Live standings · final regular season</p>
        <ol className="roll">{d.rows.flatMap((r, i) => [
          <li key={r.rosterId} data-rank={i + 1} className={i >= PLAYOFF_TEAMS ? "out" : undefined}>
            <span className="n">{i + 1}</span>
            <div className="who">{i === 0 && <em>Sits the Iron Throne</em>}{i === 9 && <em>Has taken the black</em>}<Name id={r.rosterId} names={d.names} /></div>
            <p className="rec"><b>{rec(r)}</b>{pts(r.pf)}</p>
            <WeekLine r={r} names={d.names} /><Shame r={r} />
            {i === 9 && <i className="brother" aria-hidden="true" />}
          </li>,
          ...(i + 1 === PLAYOFF_TEAMS ? [<li key="wall" className="wall"><img src="/looks/wallband.webp" alt="" /><span>The Wall · playoff line</span></li>] : []),
        ])}</ol>
      </section>

      {d.draft && <section aria-labelledby="prince">
        <h2 id="prince">The Prince That Was Promised</h2>
        <p className="sub">Race for 1.01 in the {Number(d.draft.season) + 1} rookie draft</p>
        <Draft snap={d.draft} />
        <p className="sub">Lowest Max PF in Weeks 15–17 picks first.</p>
      </section>}

      <section className="scroll" aria-labelledby="dynasty">
        <i className="rod" aria-hidden="true" />
        <div className="sheet">
          <h2 id="dynasty">The Maester’s Scroll</h2>
          <p className="sub">Dynasty power rankings · who rules for years</p>
          <ol>{d.dynasty.map((t, i) => <li key={t.rosterId}>
            <span className="n">{i + 1}</span>
            <div>
              <p className="office">{OFFICES[i]}</p>
              <Name id={t.rosterId} names={d.names} />
              <p className="pow"><b>{Math.round(t.score)}</b>power</p>
              <p className="val">Value {k(t.total)} · picks {k(t.picks)}{t.age ? ` · age ${t.age.toFixed(1)}` : ""}</p>
              <p className="assets">{t.top.map(x => x.name).join(" · ")}</p>
              {d.notes.get(t.rosterId) && <p className="aside"><b>Maester’s note.</b> {d.notes.get(t.rosterId)!.text}</p>}
            </div>
          </li>)}</ol>
          <img className="wax" src="/looks/seal.webp" alt="" />
        </div>
        <i className="rod" aria-hidden="true" />
      </section>

      <section className="chronicle" aria-labelledby="recap">
        <h2 id="recap">The Chronicle</h2>
        <p className="sub">Week {d.recap.week} recap</p>
        <p className="lede"><Ink text={d.recap.recap!.headline} /></p>
        <Stories snap={d.recap} icons="ink" />
      </section>

      <div className="pair">
        <section aria-labelledby="finals">
          <h2 id="finals">Trial by Combat</h2>
          <p className="sub">Week {d.last.week} final scores</p>
          <ol className="bouts">{d.last.finals.map(f => <li key={f.matchup}>
            <p><span>{d.last.teams[f.winner].name}</span><b>{pts(f.winnerPoints)}</b></p>
            <p className="l"><span>{d.last.teams[f.loser].name}</span><b>{pts(f.loserPoints)}</b></p>
            <Labels list={moments(d.last, f.matchup)} icons="ink" />
          </li>)}</ol>
        </section>
        <nav aria-labelledby="issues">
          <h2 id="issues">The Citadel’s Archives</h2>
          <p className="sub">Back issues</p>
          <ol className="archive">{[...d.weeks].reverse().map(w => <li key={w.week}><a href={`/week/${w.week}`}><b>Week {w.week}</b><span><Ink text={w.recap?.headline ?? "Final scores and standings"} /></span></a></li>)}</ol>
        </nav>
      </div>
    </main>

    <footer><img src="/looks/crossed.webp" alt="" /><p>Valar morghulis. All seasons must end.</p><small>Live scores from Sleeper · dynasty values from FantasyCalc · art from Howard Pyle (1903) and A. C. Fox-Davies (1909), public domain</small></footer>
  </div>;
}
