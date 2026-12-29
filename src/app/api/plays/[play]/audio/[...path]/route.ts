import path from "node:path";
import { sendFile } from "@/lib/files";
import { currentPhase, getRelease, getShow, mediaOf, playOf } from "@/lib/server";
import { ticketFor } from "@/lib/tickets";
export const dynamic = "force-dynamic";
const HLS = /^(binaural|stereo)\/(master\.m3u8|(low|mid|high)\/(index\.m3u8|init\.mp4|seg_\d{4}\.m4s))$/;
const DOWNLOAD = /^download\/(binaural|stereo)\.m4a$/;
const KEEP = "private, max-age=31536000, immutable";
/**
 * სპექტაკლის ხმა. ფაილები public-ში არ დევს: ერთადერთი გზა ეს მარშრუტია. ფარდამდე ის ყველას უარს ეუბნება,
 * ფარდის შემდეგ კი უშვებს მხოლოდ მას, ვისაც ამ სპექტაკლის ბილეთი აქვს. private: საზიარო ქეში ფაილს ვერ შეინახავს და უბილეთოს ვერ მისცემს.
 */
export async function GET(req: Request, { params }: { params: Promise<{ play: string; path: string[] }> }) {
  const { play, path: [build, ...rest] } = await params, p = rest.join("/"), no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (!playOf(play)) return no(404);
  const phase = currentPhase(play);
  if (phase === "announced" || phase === "foyer") return no(403);
  if (!getShow(play).ready) return no(503);
  if (!(await ticketFor(play))) return no(402);
  if (build !== getRelease(play)!.buildId) return no(404);
  if (HLS.test(p)) return sendFile(req, path.join(mediaOf(play), "hls", p), KEEP);
  if (DOWNLOAD.test(p)) return phase === "open" ? sendFile(req, path.join(mediaOf(play), p), KEEP) : no(403);
  return no(404);
}
