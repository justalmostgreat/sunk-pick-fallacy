/* eslint-disable @next/next/no-img-element -- design previews; small static artwork */
import "./wall.css";
import { Ink } from "@/components/ink";
import { Price } from "@/components/price";
import { Name, PLAYOFF_TEAMS } from "@/components/program";
import { k, moments, pts, rec, type Data } from "./data";
import { Draft, Final, Labels, Poster, Shame, Stories, WeekLine } from "./parts";

// The maester's forecast: a dynasty list is a prediction, so each rank gets a season.
const SEASONS = ["Endless Summer", "Long Summer", "High Summer", "Late Summer", "Harvest", "Autumn", "First Frost", "Winter Is Coming", "Deep Winter", "The Long Night"];
const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

export function Wall({ d }: { d: Data }) {
  const row = (r: Data["rows"][number], i: number) => <li key={r.rosterId} data-rank={i + 1}>
    <span className="n">{i + 1}</span>
    <div className="who">{i === 0 && <em>Sits the Iron Throne</em>}{i === 9 && <em>Has taken the black</em>}<Name id={r.rosterId} names={d.names} /></div>
    <p className="rec"><b>{rec(r)}</b>{pts(r.pf)}</p>
    <WeekLine r={r} names={d.names} /><Shame r={r} />
  </li>;
  return <div className="look wall-look">
    <header>
      <p className="top"><span>The Night’s Watch</span><span>Week {d.week}</span><span><Price seed={0.335} /></span></p>
      <h1><span>Sunk Pick</span> <span>Fallacy</span></h1>
      <div className="ice"><img src="/looks/wall-tall.png" alt="Two travelers at the foot of an enormous wall of ice at night" width={1200} height={1720} /><i className="torch" aria-hidden="true" /></div>
      <p className="asof"><b>The night is dark and full of bad beats</b><span>Updated {d.stamp}</span></p>
    </header>

    <main>
      <Final d={d}><h2>Winter came for {WORDS[d.rows.length - 2].toLowerCase()} of you</h2><p className="sub">The final · Week {d.week}</p></Final>
      <figure className="frozen"><Poster snap={d.recap} eager /><i className="icicles" aria-hidden="true" /></figure>

      <section className="south" aria-labelledby="standings">
        <h2 id="standings">South of the Wall</h2>
        <p className="sub">Live standings · final regular season</p>
        <ol className="roll">{d.rows.slice(0, PLAYOFF_TEAMS).map(row)}</ol>
      </section>
      <div className="thewall"><div><b>The Wall</b><span>Playoff line</span></div></div>
      <section className="snow" aria-labelledby="beyond">
        <h2 id="beyond">Beyond the Wall</h2>
        <ol className="roll">{d.rows.slice(PLAYOFF_TEAMS).map((r, i) => row(r, i + PLAYOFF_TEAMS))}</ol>
        {d.draft && <div className="promised">
          <h2>The Prince That Was Promised</h2>
          <p className="sub">Race for 1.01 in the {Number(d.draft.season) + 1} rookie draft</p>
          <Draft snap={d.draft} />
        </div>}
        <div className="oath"><i aria-hidden="true" /><p>And now their watch is ended.</p></div>
      </section>

      <section className="forecast" aria-labelledby="dynasty">
        <h2 id="dynasty">The Long Forecast</h2>
        <p className="sub">Dynasty power rankings · who has summers left</p>
        <ol>{d.dynasty.map((t, i) => <li key={t.rosterId} data-s={i + 1}>
          <div className="sky"><i aria-hidden="true" /><b>{SEASONS[i]}</b><span>{i + 1}</span></div>
          <div className="land">
            <Name id={t.rosterId} names={d.names} /><p className="pow"><b>{Math.round(t.score)}</b>power</p>
            <p className="val">Value {k(t.total)} · picks {k(t.picks)}{t.age ? ` · age ${t.age.toFixed(1)}` : ""}</p>
            <p className="assets">{t.top.map(x => x.name).join(" · ")}</p>
            {d.notes.get(t.rosterId) && <p className="aside">{d.notes.get(t.rosterId)!.text}</p>}
          </div>
        </li>)}</ol>
      </section>

      <section className="ravens" aria-labelledby="recap">
        <i className="bird" role="img" aria-label="A white raven, engraved by Thomas Bewick" />
        <h2 id="recap">Dark Wings, Dark Words</h2>
        <p className="sub">Week {d.recap.week} recap</p>
        <p className="lede"><Ink text={d.recap.recap!.headline} /></p>
        <Stories snap={d.recap} icons="ink" />
      </section>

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
        <h2 id="issues">The Watch’s Log</h2>
        <p className="sub">Back issues</p>
        <ol className="archive">{[...d.weeks].reverse().map(w => <li key={w.week}><a href={`/week/${w.week}`}><b>Week {w.week}</b><span><Ink text={w.recap?.headline ?? "Final scores and standings"} /></span></a></li>)}</ol>
      </nav>
    </main>
    <footer><img src="/looks/ink-snow.webp" alt="" /><p>Valar morghulis. All seasons must end.</p><small>Live scores from Sleeper · dynasty values from FantasyCalc · art from Gustave Doré (1868), Thomas Bewick (1797) and Howard Pyle (1903), public domain</small></footer>
  </div>;
}
