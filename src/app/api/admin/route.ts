import { redirect } from "next/navigation";
import { allow, grantAdmin } from "@/lib/server";
export async function POST(req: Request) {
  if (!(await allow("admin", 10, 10 * 60_000))) redirect("/kulisebi?e=1");
  const ok = await grantAdmin(String((await req.formData()).get("token") ?? "")); redirect(ok ? "/kulisebi" : "/kulisebi?e=1");
}
