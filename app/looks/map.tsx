/* eslint-disable @next/next/no-img-element -- design previews; small static artwork */
import "./map.css";
import { Ink } from "@/components/ink";
import { Price } from "@/components/price";
import { Name, PLAYOFF_TEAMS } from "@/components/program";
import { k, moments, pts, rec, type Data } from "./data";
import { Draft, Final, Labels, Poster, Shame, Stories, WeekLine } from "./parts";

// Where each rank sits on the 1200 × 2120 map. Whoever holds the rank holds the castle.
const PLACE = [[610, 1850], [395, 1680], [800, 1585], [405, 1425], [795, 1275], [440, 1115], [775, 640], [405, 525], [775, 400], [520, 262]];
const at = (x: number, y: number) => ({ left: `${x / 12}%`, top: `${y / 21.2}%` });
// The Iron Bank lends to everyone and always collects.
const CREDIT = ["Favored client", "Good for the debt", "Sound", "Solvent", "Watched", "Overextended", "Behind on payments", "In arrears", "Sent to collections", "The Bank will have its due"];

export function MapLook({ d }: { d: Data }) {
  const spot = new Map(d.rows.map((r, i) => [r.rosterId, PLACE[i]]));
  const seen = new Set<number>();
  const battles = d.rows.flatMap(r => {
    const o = r.week?.opponent;
    if (o == null || seen.has(r.rosterId)) return [];
    seen.add(o);
    const [ax, ay] = spot.get(r.rosterId)!, [bx, by] = spot.get(o)!;
    return [{ id: r.rosterId, x: (ax + bx) / 2, y: (ay + by) / 2 - 74 }];
  });
  const row = (r: Data["rows"][number], i: number) => <li key={r.rosterId} data-rank={i + 1}>
    <span className="n">{i + 1}</span>
    <div className="who">{i === 0 && <em>Holds the Iron Throne</em>}{i === 9 && <em>Has taken the black</em>}<Name id={r.rosterId} names={d.names} /></div>
    <p className="rec"><b>{rec(r)}</b>{pts(r.pf)}</p>
    <WeekLine r={r} names={d.names} /><Shame r={r} />
  </li>;
  return <div className="look map-look">
    <header>
      <div className="cartouche">
        <p className="top">A true map of the realm in Week {d.week}</p>
        <h1>Sunk Pick Fallacy</h1>
        <p className="asof">Updated {d.stamp}<br /><Price seed={0.335} /></p>
      </div>
      <figure className="chart" aria-label="The standings drawn as a map: playoff teams south of the Wall, everyone else north of it">
        <img src="/looks/realm.webp" alt="" width={1200} height={2120} />
        {d.rows.map((r, i) => <div key={r.rosterId} className="hold" data-rank={i + 1} style={at(PLACE[i][0], PLACE[i][1] + 14)}><b>{d.names[r.rosterId].name}</b><span>{i === 0 ? "The Iron Throne, " : ""}{rec(r)}</span></div>)}
        {battles.map(b => <img key={b.id} className="clash" src="/looks/crossed.webp" alt="" style={at(b.x, b.y)} />)}
        <i style={at(600, 760)} className="wl">The Wall</i>
        <i style={at(44, 905)} className="up">The Narrow Spread</i>
        <i style={at(1150, 1560)} className="dn">Bay of Bad Beats</i>
        <i style={at(1080, 352)}>Here be trade offers</i>
        <i style={at(958, 1496)}>The Waiver Wire</i>
        <i style={at(262, 1842)}>Flea Flicker Bottom</i>
        <i style={at(302, 410)}>Bust Barrens</i>
      </figure>
      <aside>
        <Final d={d}><h2>The last battle</h2><p className="sub">The final, Week {d.week}</p></Final>
        <figure className="tavern"><Poster snap={d.recap} eager /><figcaption>Posted in every tavern, Week {d.recap.week}</figcaption></figure>
      </aside>
    </header>

    <main>
      <section aria-labelledby="standings">
        <h2 id="standings">Strongholds of the Realm</h2>
        <p className="sub">Live standings, final regular season</p>
        <ol className="roll">{d.rows.slice(0, PLAYOFF_TEAMS).map(row)}</ol>
      </section>
      <div className="wall"><img src="/looks/wallband.webp" alt="" /><span>The Wall: playoff line</span></div>
      <section className="north" aria-label="North of the Wall">
        <ol className="roll">{d.rows.slice(PLAYOFF_TEAMS).map((r, i) => row(r, i + PLAYOFF_TEAMS))}</ol>
        {d.draft && <div className="promised"><h2>The Prince That Was Promised</h2><p className="sub">Race for 1.01 in the {Number(d.draft.season) + 1} rookie draft</p><Draft snap={d.draft} /></div>}
      </section>

      <section className="ledger" aria-labelledby="dynasty">
        <h2 id="dynasty">The Iron Bank’s Ledger</h2>
        <p className="sub">Dynasty power rankings</p>
        <ol>{d.dynasty.map((t, i) => <li key={t.rosterId}>
          <span className="n">{i + 1}</span>
          <div className="acct"><Name id={t.rosterId} names={d.names} /><em>{CREDIT[i]}</em></div>
          <dl><div><dt>Power</dt><dd>{Math.round(t.score)}</dd></div><div><dt>Value</dt><dd>{k(t.total)}</dd></div><div><dt>Picks</dt><dd>{k(t.picks)}</dd></div><div><dt>Age</dt><dd>{t.age?.toFixed(1) ?? "—"}</dd></div></dl>
          <p className="assets">{t.top.map(x => x.name).join(", ")}</p>
          {d.notes.get(t.rosterId) && <p className="aside">{d.notes.get(t.rosterId)!.text}</p>}
        </li>)}</ol>
      </section>

      <section className="tidings" aria-labelledby="recap">
        <h2 id="recap">Tidings from the Field</h2>
        <p className="sub">Week {d.recap.week} recap</p>
        <p className="lede"><Ink text={d.recap.recap!.headline} /></p>
        <Stories snap={d.recap} />
      </section>

      <section className="fields" aria-labelledby="finals">
        <h2 id="finals">Trial by Combat</h2>
        <p className="sub">Week {d.last.week} final scores</p>
        <ol className="bouts">{d.last.finals.map(f => <li key={f.matchup}>
          <p><span>{d.last.teams[f.winner].name}</span><b>{pts(f.winnerPoints)}</b></p>
          <p className="l"><span>{d.last.teams[f.loser].name}</span><b>{pts(f.loserPoints)}</b></p>
          <Labels list={moments(d.last, f.matchup)} />
        </li>)}</ol>
      </section>
      <nav aria-labelledby="issues">
        <h2 id="issues">Older Maps</h2>
        <p className="sub">Back issues</p>
        <ol className="archive">{[...d.weeks].reverse().map(w => <li key={w.week}><a href={`/week/${w.week}`}><b>Week {w.week}</b><span><Ink text={w.recap?.headline ?? "Final scores and standings"} /></span></a></li>)}</ol>
      </nav>
    </main>
    <footer><img src="/looks/bs-seahorse.webp" alt="" /><p>Valar morghulis. All seasons must end.</p><small>Live scores from Sleeper, dynasty values from FantasyCalc. Original map. Sea beasts from John Vinycomb (1906), ship from A. C. Fox-Davies (1909), public domain.</small></footer>
  </div>;
}
