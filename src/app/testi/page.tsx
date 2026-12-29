import type { Metadata } from "next"; import { BlindTest } from "@/components/BlindTest"; import { Border } from "@/components/Cloth"; import { m } from "@/lib/text"; import { mayTest, voiceTest } from "@/lib/voicetest";
export const metadata: Metadata = { title: m.test.title, robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const { k } = await searchParams, ok = mayTest(k), t = ok ? voiceTest() : null;
  return <main className="cloth"><Border /><section className="prose page test"><h1>{m.test.title}</h1>{!ok ? <p>{m.test.closed}</p> : !t ? <p>{m.test.empty}</p> : <><p>{m.test.intro}</p><p>{m.test.headphones}</p><p>{t.about}</p><BlindTest k={k!} count={t.versions.length} /></>}</section></main>;
}
