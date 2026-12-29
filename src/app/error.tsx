"use client"; import { m } from "@/lib/text";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { return <main className="hall"><div className="hall-door"><h1>{m.error.title}</h1><p>{m.error.text}</p><button className="btn" onClick={reset}>{m.error.retry}</button></div></main>; }
