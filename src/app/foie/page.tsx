import type { Metadata } from "next"; import { Foyer } from "@/components/Foyer"; import { initial } from "@/lib/initial"; import { m } from "@/lib/text";
export const metadata: Metadata = { title: m.foyer.title };
export default function Page() { return <Foyer initial={initial()} />; }
