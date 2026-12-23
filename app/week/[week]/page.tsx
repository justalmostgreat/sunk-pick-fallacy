/* eslint-disable @next/next/no-html-link-for-pages -- Native document links avoid Vinext production router failures. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackIssues, Cover, DraftOrder, DynastyList, Finals, Footer, Recap, StandingsTable, PLAYOFF_START, isPostseason } from "@/components/program";
import { Price } from "@/components/price";
import { scoutNotes } from "@/lib/insights";
import { firstNames } from "@/lib/managers";
import { weeks } from "@/lib/weeks";

type Props = { params: Promise<{ week: string }> };

const find = async ({ params }: Props) => {
  const { week } = await params;
  return weeks.find(w => String(w.week) === week);
};
const day = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" }).format(new Date(iso));

export function generateStaticParams() {
  return weeks.map(w => ({ week: String(w.week) }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const snap = await find(props);
  return { title: snap ? `Week ${snap.week} — Sunk Pick Fallacy` : "Sunk Pick Fallacy" };
}

// A frozen back issue: standings, blurb and finals exactly as they stood after that week.
export default async function WeekPage(props: Props) {
  const snap = await find(props);
  if (!snap) notFound();
  const href = (id: number) => {
    const f = snap.finals.find(g => g.winner === id || g.loser === id);
    return f && `#${snap.recap?.featured.some(x => x.matchup === f.matchup) ? "game" : "final"}-${f.matchup}`;
  };

  return <div className="program">
    <Cover items={["Official program", `Week ${snap.week} final`, <Price key="price" seed={(snap.week * 0.618) % 1} />]} meme={snap.recap?.cover === "meme" ? snap.recap.meme : null}>
      <b>Back issue</b>
      <span>As it stood {day(snap.capturedAt)} · <a href="/" data-track-link="home">Back to live standings</a></span>
    </Cover>

    <main>
      <section aria-labelledby="standings" data-track-section="standings" data-track-week={snap.week}>
        <h2 className="shead" id="standings">{isPostseason(snap.week) ? "Regular-season standings" : `Standings after Week ${snap.week}`}</h2>
        <p className="sub">{isPostseason(snap.week) ? "Final · wins, then points · top 6 made the playoffs" : "Wins, then points · top 6 make the playoffs"}</p>
        <StandingsTable snap={snap} href={href} />
      </section>

      <DraftOrder snap={snap} />

      {snap.dynasty && <section aria-labelledby="dynasty" data-track-section="dynasty_rankings" data-track-week={snap.week}>
        <h2 className="shead" id="dynasty">Dynasty power rankings</h2>
        <p className="sub">Which teams are set up as a true dynasty · as of {day(snap.capturedAt)}</p>
        <DynastyList rows={snap.dynasty} names={snap.teams} href={href}
          notes={scoutNotes({ weeks: weeks.filter(w => w.week <= snap.week), dynasty: snap.dynasty, first: firstNames, playoffStart: PLAYOFF_START, seed: (snap.week * 0.618) % 1 })} />
      </section>}

      <Recap snap={snap} />

      <div className="around">
        <Finals snap={snap} />
        <BackIssues weeks={weeks} current={snap.week} />
      </div>
    </main>

    <Footer>Scores and standings from Sleeper · dynasty values from FantasyCalc · half-PPR, TEs +0.5 per catch, 4-point passing TDs</Footer>
  </div>;
}
