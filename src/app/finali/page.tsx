import type { Metadata } from "next"; import { Finale } from "@/components/Finale"; import { initial } from "@/lib/initial"; import { getRelease, publicUrl } from "@/lib/server"; import { m } from "@/lib/text";
export const metadata: Metadata = { title: m.hall.end };
export default function Page() { return <Finale initial={initial()} voices={getRelease()?.voices ?? []} url={`${publicUrl()}/?s=megobari`} />; }
