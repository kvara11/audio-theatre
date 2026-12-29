import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { json } from "@/lib/server";
export async function DELETE(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, d = db();
  const t = d.prepare("SELECT number FROM tickets WHERE token=?").get(token) as { number: number } | undefined;
  if (!t) return json({ error: "missing" }, 404);
  d.transaction(() => { d.prepare("UPDATE listeners SET ticket=NULL WHERE ticket=?").run(t.number); d.prepare("DELETE FROM tickets WHERE number=?").run(t.number); })();
  (await cookies()).delete("ticket");
  return json({ ok: true });
}
