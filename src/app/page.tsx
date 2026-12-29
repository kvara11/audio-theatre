import fs from "node:fs"; import path from "node:path";
import { cookies } from "next/headers";
import { Afisha } from "@/components/Afisha";
import { db } from "@/lib/db";
import { initial } from "@/lib/initial";
import { getRelease } from "@/lib/server";
import { m } from "@/lib/text";
export default async function Page() {
  const t = (await cookies()).get("ticket")?.value, has = t && db().prepare("SELECT 1 FROM tickets WHERE token=?").get(t), i = initial(), r = getRelease(), a = m.afisha, kinds = new Set(r?.voices.map((v) => v.kind));
  const note = !r ? "" : kinds.size > 1 ? a.aiMixed : kinds.has("ai") ? a.aiAll : a.humanAll;
  return <Afisha initial={i} ticket={has ? t : null} minutes={Math.round(i.show.durationMs / 60_000)} aiNote={note && `${note}.`} trailer={fs.existsSync(path.join(process.cwd(), "public/sound/trailer.m4a"))} />;
}
