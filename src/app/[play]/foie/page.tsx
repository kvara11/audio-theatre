import type { Metadata } from "next"; import { notFound } from "next/navigation"; import { Foyer } from "@/components/Foyer"; import { initial } from "@/lib/initial"; import { playOf } from "@/lib/server"; import { m } from "@/lib/text";
export const metadata: Metadata = { title: m.foyer.title };
export default async function Page({ params }: { params: Promise<{ play: string }> }) { const p = playOf((await params).play); if (!p) notFound(); return <Foyer initial={initial(p.slug)} />; }
