import type { Metadata } from "next"; import Link from "next/link"; import { Border } from "@/components/Cloth"; import { m } from "@/lib/text";
export const metadata: Metadata = { title: m.privacy.title };
export default function Page() { return <main className="cloth"><Border /><section className="prose page"><h1>{m.privacy.title}</h1>{m.privacy.points.map((p) => <p key={p}>{p}</p>)}<Link className="btn quiet" href="/">{m.privacy.back}</Link></section></main>; }
