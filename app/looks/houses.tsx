/* eslint-disable @next/next/no-img-element -- design previews; small static artwork */
import "./houses.css";
import { Ink } from "@/components/ink";
import { Price } from "@/components/price";
import { Name, PLAYOFF_TEAMS } from "@/components/program";
import type { Snapshot } from "@/lib/weeks";
import { k, moments, pts, rec, type Data } from "./data";
import { Draft, Labels, Poster, Shame, Stories, WeekLine } from "./parts";

// One house per team, kept all year: a sigil, a color, and words. Keyed by Sleeper roster id. Draft words, for the coaches to fight over.
export const HOUSE: Record<number, { sigil: string; words: string }> = {
  1: { sigil: "jag", words: "Fire and Blurb" }, // he writes the recaps
  2: { sigil: "andrew", words: "As High as Projected" }, // Projection Champ
  3: { sigil: "adi", words: "We Bend. We Do Not Kneel." }, // AdiYoga
  4: { sigil: "jit", words: "What Is 1–4 May Never Die" }, // started 1–4, made the final
  5: { sigil: "jorge", words: "Ours Is the Bye" }, // the Last Samurai, bye week fraud
  6: { sigil: "kartik", words: "Unbowed, Unbent, Unlucky" }, // second-most points, missed the playoffs
  7: { sigil: "mateo", words: "The Schedule Is Coming" },
  8: { sigil: "pranav", words: "We Do Not Show" }, // five ghost starters
  9: { sigil: "arjun", words: "The Worm Remembers" }, // squirmyearth163
  10: { sigil: "cody", words: "Hear Me Meow" }, // the crowned cat
};
const Shield = ({ id, alt = "" }: { id: number; alt?: string }) => <img className="shield" src={`/looks/h-${HOUSE[id].sigil}.webp`} alt={alt} width={420} height={528} />;

export function Houses({ d }: { d: Data }) {
  const banner = (r: Data["rows"][number], i: number) => <li key={r.rosterId} className={`h-${HOUSE[r.rosterId].sigil}`} data-rank={i + 1}>
    <Shield id={r.rosterId} />
    <div className="who">{i === 0 && <em>Holds the Iron Throne</em>}{i === 9 && <em>Has taken the black</em>}<Name id={r.rosterId} names={d.names} /><p className="words">“{HOUSE[r.rosterId].words}”</p></div>
    <p className="rec"><b>{rec(r)}</b>{pts(r.pf)}</p>
    <WeekLine r={r} names={d.names} /><Shame r={r} />
    <span className="n">{i + 1}</span>
  </li>;
  const clash = (snap: Snapshot) => function Clash(g: Snapshot["finals"][number]) {
    return <div className="clash">{[[g.winner, g.winnerPoints], [g.loser, g.loserPoints]].map(([id, p], i) => <div key={id} className={`h-${HOUSE[id].sigil}${i ? " l" : ""}`}><Shield id={id} /><Name id={id} names={snap.teams} /><strong>{pts(p)}</strong></div>)}</div>;
  };
  return <div className="look houses-look">
    <header>
      <p className="top"><span>The Great Houses of</span></p>
      <h1>Sunk Pick Fallacy</h1>
      <div className="arms"><img className="beast" src="/looks/bs-dragon.webp" alt="" /><img className="league" src="/looks/h-league.webp" alt="The league’s arms: a football sunk on an anchor, held up by two dragons" /><img className="beast r" src="/looks/bs-dragon.webp" alt="" /></div>
      <p className="motto">We never learn</p>
      <p className="asof">Week {d.week} · Updated {d.stamp}<br /><Price seed={0.335} /></p>
    </header>

    <main>
      {d.final && <div className="lists">
        <h2>Two houses left standing</h2><p className="sub">The final, Week {d.week}</p>
        <div className="clash">{d.final.map((r, i) => <div key={r.rosterId} className={`h-${HOUSE[r.rosterId].sigil}`} data-i={i}><Shield id={r.rosterId} /><Name id={r.rosterId} names={d.names} /><strong>{pts(r.week!.points)}</strong><span>{Math.round(r.week!.winProb * 100)}% to win</span></div>)}</div>
      </div>}
      <figure className="tapestry"><Poster snap={d.recap} eager /></figure>

      <section className="field" aria-labelledby="standings">
        <h2 id="standings">The War for the Throne</h2>
        <p className="sub">Live standings, final regular season</p>
        <ol className="banners">{d.rows.slice(0, PLAYOFF_TEAMS).map(banner)}</ol>
        <div className="wall"><img src="/looks/wallband.webp" alt="" /><span>The Wall: playoff line</span></div>
        <ol className="banners fallen">{d.rows.slice(PLAYOFF_TEAMS).map((r, i) => banner(r, i + PLAYOFF_TEAMS))}</ol>
      </section>

      {d.draft && <section aria-labelledby="prince">
        <h2 id="prince">The Prince That Was Promised</h2>
        <p className="sub">Race for 1.01 in the {Number(d.draft.season) + 1} rookie draft</p>
        <Draft snap={d.draft} />
      </section>}

      <section className="roster" aria-labelledby="dynasty">
        <h2 id="dynasty">Houses Built to Last</h2>
        <p className="sub">Dynasty power rankings</p>
        <ol>{d.dynasty.map((t, i) => <li key={t.rosterId} className={`h-${HOUSE[t.rosterId].sigil}`}>
          <div className="hang"><Shield id={t.rosterId} /><span className="n">{i + 1}</span></div>
          <div>
            <Name id={t.rosterId} names={d.names} /><p className="pow"><b>{Math.round(t.score)}</b>power</p>
            <p className="val">Value {k(t.total)}, picks {k(t.picks)}{t.age ? `, age ${t.age.toFixed(1)}` : ""}</p>
            <p className="assets">{t.top.map(x => x.name).join(", ")}</p>
            {d.notes.get(t.rosterId) && <p className="aside">{d.notes.get(t.rosterId)!.text}</p>}
          </div>
        </li>)}</ol>
      </section>

      <section className="songs" aria-labelledby="recap">
        <h2 id="recap">The Songs of Week {d.recap.week}</h2>
        <p className="sub">Recap</p>
        <p className="lede"><Ink text={d.recap.recap!.headline} /></p>
        <Stories snap={d.recap} score={clash(d.recap)} />
      </section>

      <section aria-labelledby="finals">
        <h2 id="finals">Trial by Combat</h2>
        <p className="sub">Week {d.last.week} final scores</p>
        <ol className="bouts">{d.last.finals.map(f => <li key={f.matchup}>
          <p><Shield id={f.winner} /><span>{d.last.teams[f.winner].name}</span><b>{pts(f.winnerPoints)}</b></p>
          <p className="l"><Shield id={f.loser} /><span>{d.last.teams[f.loser].name}</span><b>{pts(f.loserPoints)}</b></p>
          <Labels list={moments(d.last, f.matchup)} />
        </li>)}</ol>
      </section>
      <nav aria-labelledby="issues">
        <h2 id="issues">The Citadel’s Archives</h2>
        <p className="sub">Back issues</p>
        <ol className="archive">{[...d.weeks].reverse().map(w => <li key={w.week}><a href={`/week/${w.week}`}><b>Week {w.week}</b><span><Ink text={w.recap?.headline ?? "Final scores and standings"} /></span></a></li>)}</ol>
      </nav>
    </main>
    <footer><p>Valar morghulis. All seasons must end.</p><small>Live scores from Sleeper, dynasty values from FantasyCalc. Sigils drawn for this league, with a cat, phoenix, worm, bomb and anchor from A. C. Fox-Davies (1909) and dragons from John Vinycomb (1906), public domain.</small></footer>
  </div>;
}
