import path from "node:path";
import { sendFile } from "@/lib/files";
import { listenerId, MEDIA } from "@/lib/server";
import { mayTest, shuffled, voiceTest } from "@/lib/voicetest";
/** მისამართში მხოლოდ რიგის ნომერია, რომ ვერსიის ვინაობა არ გამჟღავნდეს */
export async function GET(req: Request, { params }: { params: Promise<{ slot: string }> }) {
  const t = voiceTest(), slot = Number((await params).slot); if (!mayTest(new URL(req.url).searchParams.get("k")) || !t) return new Response(null, { status: 403 });
  const v = shuffled(t.versions, await listenerId())[slot]; if (!v) return new Response(null, { status: 404 });
  return sendFile(req, path.join(MEDIA, "voice-test", path.basename(v.file)), "private, no-store");
}
