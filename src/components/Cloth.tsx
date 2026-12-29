import { band, MOTIFS, PALETTE, type Motif } from "@/design/motifs";
import { PlayFrame } from "@/lib/play";
import type { Play } from "@/plays";
/** სუფრის არშია. CSS მასკით მეორდება, ამიტომ ნებისმიერ სიგანეზე მუშაობს */
export function Border({ flip = false }: { flip?: boolean }) { return <div className="border-band" data-flip={flip || undefined} aria-hidden="true" />; }
function bandUrl(seq: Motif[], ground: string) {
  const w = seq.length * 76 * 0.86, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(1)}" height="76" viewBox="0 0 ${w.toFixed(1)} 76">${band(w, 76, seq, ground, PALETTE.linen, 13)}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
/** თეატრის საკუთარი არშია: იქ, სადაც გვერდი არცერთ სპექტაკლს არ ეკუთვნის */
export const theatreBand = () => `:root{--band:${bandUrl(["hen", "glass", "fish", "cutlery", "wheel", "sprig"], PALETTE.lila)}}`;
/** სპექტაკლის ფერი და არშია */
export const PlayBand = ({ play }: { play: Play }) => <style dangerouslySetInnerHTML={{ __html: `[data-play="${play.slug}"]{--band:${bandUrl(play.motifs.band, PALETTE[play.theme])}}` }} />;
export function Frame({ play, children }: { play: Play; children: React.ReactNode }) { return <><PlayBand play={play} /><PlayFrame play={play}>{children}</PlayFrame></>; }
export function MotifMark({ m, size = 40, className }: { m: Motif; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true"><path fillRule="evenodd" fill="currentColor" d={MOTIFS[m].f.join(" ")} /><path fill="var(--ground)" d={MOTIFS[m].c.join(" ")} /></svg>;
}
