import type { Metadata } from "next"; import { notFound } from "next/navigation"; import { Finale } from "@/components/Finale"; import { initial } from "@/lib/initial"; import { getRelease, playOf, publicUrl } from "@/lib/server"; import { m } from "@/lib/text";
export const metadata: Metadata = { title: m.hall.end };
export default async function Page({ params }: { params: Promise<{ play: string }> }) { const p = playOf((await params).play); if (!p) notFound(); return <Finale initial={initial(p.slug)} voices={getRelease(p.slug)?.voices ?? []} url={`${publicUrl()}/${p.slug}?s=megobari`} />; }
