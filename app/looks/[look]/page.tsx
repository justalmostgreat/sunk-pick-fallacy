import { notFound } from "next/navigation";
import { load } from "../data";
import { Court } from "../court";
import { Houses } from "../houses";
import { MapLook } from "../map";
import { Scroll } from "../scroll";
import { Wall } from "../wall";

export const dynamic = "force-dynamic";
export const metadata = { title: "Design preview — Sunk Pick Fallacy", robots: { index: false, follow: false } };

const LOOKS = { court: Court, wall: Wall, scroll: Scroll, map: MapLook, houses: Houses } as const;

export default async function Look({ params }: { params: Promise<{ look: string }> }) {
  const { look } = await params;
  const View = LOOKS[look as keyof typeof LOOKS];
  if (!View) notFound();
  return <View d={await load()} />;
}
