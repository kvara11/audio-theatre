import Link from "next/link"; import { m } from "@/lib/text";
/** თეატრის ზოლი: საიდან მოხვედი და სად არის შენი ბილეთები */
export function TopBar({ home = false }: { home?: boolean }) { return <nav className="top" aria-label={m.home.theatre}>{home ? <h1>{m.home.theatre}</h1> : <Link href="/" className="top-name">{m.home.theatre}</Link>}<Link href="/chemi-biletebi">{m.home.myTickets}</Link></nav>; }
