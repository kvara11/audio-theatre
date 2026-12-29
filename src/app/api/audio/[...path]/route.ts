import path from "node:path";
import { sendFile } from "@/lib/files";
import { currentPhase, getRelease, getShow, MEDIA } from "@/lib/server";
export const dynamic = "force-dynamic";
const HLS = /^(binaural|stereo)\/(master\.m3u8|(low|mid|high)\/(index\.m3u8|init\.mp4|seg_\d{4}\.m4s))$/;
const DOWNLOAD = /^download\/(binaural|stereo)\.m4a$/;
/**
 * სპექტაკლის ხმა. ფაილები public-ში არ დევს: ერთადერთი გზა ეს მარშრუტია და ფარდამდე ის ყველას უარს ეუბნება.
 * მისამართში buildId-ია, ამიტომ ფარდის შემდეგ CDN-ს შეუძლია ფაილების სამუდამოდ შენახვა.
 */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [build, ...rest] = (await params).path, p = rest.join("/"), no = { "Cache-Control": "no-store" };
  const phase = currentPhase(), show = getShow();
  if (phase === "announced" || phase === "foyer") return new Response(null, { status: 403, headers: no });
  if (!show.ready) return new Response(null, { status: 503, headers: no });
  if (build !== getRelease()!.buildId) return new Response(null, { status: 404, headers: no });
  if (HLS.test(p)) return sendFile(req, path.join(MEDIA, "release", "hls", p), "public, max-age=31536000, immutable");
  if (DOWNLOAD.test(p)) return phase === "open" ? sendFile(req, path.join(MEDIA, "release", p), "public, max-age=31536000, immutable") : new Response(null, { status: 403, headers: no });
  return new Response(null, { status: 404, headers: no });
}
