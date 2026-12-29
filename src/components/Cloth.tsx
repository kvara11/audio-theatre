import { band, motifSvg, MOTIFS, type Motif } from "@/design/motifs";
const SEQ: Motif[] = ["hen", "glass", "fish", "cutlery", "wheel", "sprig"];
/** სუფრის არშია. CSS მასკით მეორდება, ამიტომ ნებისმიერ სიგანეზე მუშაობს */
export function Border({ flip = false }: { flip?: boolean }) { return <div className="border-band" data-flip={flip || undefined} aria-hidden="true" />; }
export function borderCss() {
  const w = 6 * 76 * 0.86, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(1)}" height="76" viewBox="0 0 ${w.toFixed(1)} 76">${band(w, 76, SEQ, "#20327A", "#EEF1F8", 13)}</svg>`;
  return `:root{--band:url("data:image/svg+xml,${encodeURIComponent(svg)}")}`;
}
export function MotifMark({ m, size = 40, className }: { m: Motif; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true"><path fillRule="evenodd" fill="currentColor" d={MOTIFS[m].f.join(" ")} /><path fill="var(--ground)" d={MOTIFS[m].c.join(" ")} /></svg>;
}
export { motifSvg };
