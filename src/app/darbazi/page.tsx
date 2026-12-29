import fs from "node:fs"; import path from "node:path";
import type { Metadata } from "next"; import { Hall } from "@/components/Hall"; import { initial } from "@/lib/initial"; import { getRelease, MEDIA, rehearsal } from "@/lib/server"; import { m } from "@/lib/text";
export const metadata: Metadata = { title: m.hall.enter };
export default function Page() { let mb = 0; try { mb = Math.round(fs.statSync(path.join(MEDIA, "release/download/binaural.m4a")).size / 1e6); } catch {} return <Hall initial={initial()} buildId={getRelease()?.buildId ?? null} sizeMb={mb} rehearsal={rehearsal()} />; }
