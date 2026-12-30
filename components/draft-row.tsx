"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DraftEntry } from "@/lib/weeks";

type Week = DraftEntry["weekly"][number];
const pts = (n: number) => n.toFixed(2);

export function MaxLineup({ week, points, actual, lineup }: Week) {
  const gain = actual == null ? null : points - actual;
  return <div className="max-lineup">
    <div className="lineup-title"><span>Week {week} · Max PF lineup</span><strong>{pts(points)}</strong></div>
    <ol>
      {lineup.map(p => <li key={p.id}>
        <span className="lineup-slot">
          {p.slot === "SUPER_FLEX" ? "SF" : p.slot}
          {p.slot !== p.position && <span> {p.position}</span>}
        </span>
        <span>{p.name}{!p.started && <i className="reserve-mark"><span className="sr-only">Outside the starting lineup</span></i>}</span>
        <b>{pts(p.points)}</b>
      </li>)}
    </ol>
    <div className="lineup-key">
      {lineup.some(p => !p.started) && <span><i className="reserve-mark" /> Bench or taxi</span>}
      {actual != null && gain != null && <span>Actual {pts(actual)} · {gain >= 0 ? "+" : ""}{pts(gain)}</span>}
    </div>
  </div>;
}

export function DraftRow({ entry, coach, owner, gap, weeks }: {
  entry: DraftEntry; coach: string; owner?: string; gap: number; weeks: number[];
}) {
  const { rosterId, weekly, pick, total } = entry;
  const [open, setOpen] = useState<number | null>(null);
  const selected = weekly.find(w => w.week === open);
  const panel = `max-pf-${rosterId}`;
  const toggle = (week: number) => setOpen(current => current === week ? null : week);

  // The whole row opens the latest week. Individual scores also open their own week.
  const score = (w: Week, compact = false) => weekly.length === 1 ? pts(w.points) :
    <button type="button" className="week-score" key={w.week} aria-controls={panel}
      aria-label={`${coach}, Week ${w.week}, ${pts(w.points)} Max PF`} aria-expanded={open === w.week}
      onClick={() => toggle(w.week)}>{compact && `W${w.week} `}{pts(w.points)}</button>;

  return <>
    <tr className={`draft-entry${pick === 1 ? " first-pick" : ""}`}>
      <td className="slot"><span>{pick === null ? "Tied" : `1.0${pick}`}</span></td>
      <th scope="row">
        <button type="button" className="lineup-toggle" aria-label={`${coach}’s Max PF lineup`} aria-controls={panel} aria-expanded={!!selected}
          onClick={() => setOpen(selected ? null : weekly[weekly.length - 1].week)}>
          {coach}<ChevronDown aria-hidden="true" size={16} />
        </button>
        {owner && <small>Pick to {owner}</small>}
      </th>
      {weeks.map(week => {
        const w = weekly.find(w => w.week === week);
        return <td className="split" key={week}>{w ? score(w) : <span aria-label="Pending">—</span>}</td>;
      })}
      <td className="total">{pts(total)}</td>
      <td>{gap === 0 ? "—" : `+${pts(gap)}`}</td>
    </tr>
    {weekly.length > 1 && <tr className="mobile-weeks">
      <td colSpan={weeks.length + 4}><div>{weekly.map(w => score(w, true))}</div></td>
    </tr>}
    <tr className="lineup-row" id={panel} hidden={!selected}>
      <td colSpan={weeks.length + 4}>{selected && <MaxLineup {...selected} />}</td>
    </tr>
  </>;
}
