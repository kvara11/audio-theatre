import type { Metadata } from "next"; import { notFound } from "next/navigation";
import { Frame } from "@/components/Cloth"; import { playOf } from "@/lib/server"; import { m } from "@/lib/text";
type P = { params: Promise<{ play: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = playOf((await params).play); if (!p) return {};
  return { title: { default: `${p.title}. ${p.author}`, template: `%s. ${p.title}` }, description: p.description, openGraph: { title: p.title, description: p.description, siteName: m.meta.site, locale: "ka_GE", type: "website", images: [{ url: `/og/${p.slug}.png`, width: 1200, height: 630 }] } };
}
export default async function Layout({ params, children }: P & { children: React.ReactNode }) { const p = playOf((await params).play); if (!p) notFound(); return <Frame play={p}>{children}</Frame>; }
