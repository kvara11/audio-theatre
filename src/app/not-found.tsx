import Link from "next/link"; import { Border } from "@/components/Cloth"; import { m } from "@/lib/text";
export default function NotFound() { return <main className="cloth"><Border /><section className="prose page"><h1>{m.error.notFound}</h1><p>{m.error.notFoundText}</p><Link className="btn" href="/">{m.ticket.home}</Link></section></main>; }
