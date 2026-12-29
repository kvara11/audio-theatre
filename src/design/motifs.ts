/**
 * ლურჯი სუფრის ორნამენტი. ყველა ფორმა ამ პროექტისთვის დაიხატა და პიესიდან მოდის:
 * წრეულს ამოწყვეტილი ქათმები, ჩაის სტაქანი, თევზი და დანა-ჩანგალი სუფრიდან, ურმის თვალი დარისპანის გზიდან.
 * ველი 100×100. `f` ტილოს ფერია (რეზერვი), `c` ლილისფერი ჭრილი მის შიგნით.
 */
export const MOTIFS = {
  hen: {
    f: ["M8 41 L20 35 C21 24 29 18 36 23 C43 28 42 40 49 45 C58 51 72 47 80 26 C84 30 85 33 85 36 C89 35 92 37 94 40 C92 62 82 80 60 84 C38 87 22 74 20 47 Z", "M24 19 a4 4 0 1 1 6 -4 a4.2 4.2 0 1 1 7 1 a4 4 0 0 1 3 6 C35 17 29 17 24 19 Z", "M48 83 l3 0 l1 11 l8 2 l-18 0 l5 -3 Z M60 82 l3 0 l1 11 l8 2 l-18 0 l5 -3 Z"],
    c: ["M28 30 a2.4 2.4 0 1 0 .1 0 Z", "M40 58 C50 66 66 64 76 50 C74 66 62 75 50 73 C44 71 41 66 40 58 Z", "M29 46 l4 3 l-4 3 l-4 -3 Z M31 57 l4 3 l-4 3 l-4 -3 Z"],
  },
  glass: {
    f: ["M32 12 L68 12 L63 40 C61 47 66 52 66 60 C66 70 60 76 50 76 C40 76 34 70 34 60 C34 52 39 47 37 40 Z", "M16 80 C30 88 70 88 84 80 C80 92 66 95 50 95 C34 95 20 92 16 80 Z"],
    c: ["M37 18 L63 18 L62 24 L38 24 Z", "M46 34 l4 -5 l4 5 l-4 5 Z M46 52 l4 -5 l4 5 l-4 5 Z M46 66 l4 -5 l4 5 l-4 5 Z"],
  },
  fish: {
    f: ["M4 50 C18 28 48 24 72 44 L94 28 C90 42 90 58 94 72 L72 56 C48 76 18 72 4 50 Z"],
    c: ["M17 46 a3 3 0 1 0 .1 0 Z", "M29 35 C34 44 34 56 29 65 L33 66 C39 56 39 44 33 34 Z", "M44 40 l6 5 l-6 5 l-6 -5 Z M44 52 l6 5 l-6 5 l-6 -5 Z M58 46 l5 4 l-5 4 l-5 -4 Z"],
  },
  cutlery: {
    f: ["M26 6 L30 6 L30 28 L34 28 L34 6 L38 6 L38 28 L42 28 L42 6 L46 6 L46 32 C46 40 40 42 40 48 L41 92 C41 97 31 97 31 92 L32 48 C32 42 26 40 26 32 Z", "M58 6 C70 12 74 34 70 54 L66 56 L67 92 C67 97 58 97 58 92 Z"],
    c: ["M34.5 60 l1.5 -5 l1.5 5 l-1.5 5 Z M34.5 74 l1.5 -5 l1.5 5 l-1.5 5 Z M61 66 l1.5 -5 l1.5 5 l-1.5 5 Z M61 80 l1.5 -5 l1.5 5 l-1.5 5 Z"],
  },
  wheel: {
    f: ["M50 4 A46 46 0 1 0 50 96 A46 46 0 1 0 50 4 Z M50 14 A36 36 0 1 1 50 86 A36 36 0 1 1 50 14 Z", "M50 40 A10 10 0 1 0 50 60 A10 10 0 1 0 50 40 Z", ...Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, p = (r: number, d: number) => `${(50 + r * Math.cos(a + d)).toFixed(1)} ${(50 + r * Math.sin(a + d)).toFixed(1)}`; return `M${p(12, -0.2)} L${p(26, -0.16)} L${p(37, 0)} L${p(26, 0.16)} L${p(12, 0.2)} Z`; })],
    c: ["M50 46 a4 4 0 1 0 .1 0 Z", ...Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 + 0.196, x = 50 + 41 * Math.cos(a), y = 50 + 41 * Math.sin(a); return `M${(x - 1.6).toFixed(1)} ${y.toFixed(1)} a1.6 1.6 0 1 0 3.2 0 a1.6 1.6 0 1 0 -3.2 0 Z`; })],
  },
  sprig: {
    f: ["M48.5 96 L48.5 20 L51.5 20 L51.5 96 Z", "M50 4 C57 10 57 18 50 24 C43 18 43 10 50 4 Z", ...[34, 52, 70].flatMap((y) => [`M51 ${y + 10} C56 ${y - 4} 68 ${y - 8} 80 ${y - 6} C78 ${y + 6} 66 ${y + 12} 51 ${y + 10} Z`, `M49 ${y + 10} C44 ${y - 4} 32 ${y - 8} 20 ${y - 6} C22 ${y + 6} 34 ${y + 12} 49 ${y + 10} Z`])],
    c: [34, 52, 70].flatMap((y) => [`M57 ${y + 5} L73 ${y - 3} L74 ${y - 2} L58 ${y + 7} Z`, `M43 ${y + 5} L27 ${y - 3} L26 ${y - 2} L42 ${y + 7} Z`]),
  },
} satisfies Record<string, { f: string[]; c: string[] }>;
export type Motif = keyof typeof MOTIFS;

export const motifSvg = (m: Motif, x: number, y: number, s: number, ground: string, linen: string, flip = false, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot} ${s / 2} ${s / 2}) scale(${s / 100})${flip ? " translate(100 0) scale(-1 1)" : ""}"><path fill-rule="evenodd" fill="${linen}" d="${MOTIFS[m].f.join(" ")}"/><path fill="${ground}" d="${MOTIFS[m].c.join(" ")}"/></g>`;

/** არშიის ზოლი: მოტივების რიგი ორ „კბილანა“ ხაზს შორის */
export function band(w: number, h: number, seq: Motif[], ground: string, linen: string, teeth = 12) {
  const cell = h * 0.62, step = h * 0.86, n = Math.floor(w / step), off = (w - n * step) / 2;
  let s = "";
  const tn = Math.round(w / teeth), tw = w / tn;
  for (let i = 0; i < tn; i++) s += `<path fill="${linen}" d="M${(i * tw).toFixed(1)} 0 h${tw.toFixed(1)} l${(-tw / 2).toFixed(1)} ${teeth * 0.7} Z M${(i * tw).toFixed(1)} ${h} h${tw.toFixed(1)} l${(-tw / 2).toFixed(1)} ${-teeth * 0.7} Z"/>`;
  for (let i = 0; i < n; i++) s += motifSvg(seq[i % seq.length], off + i * step + (step - cell) / 2, (h - cell) / 2, cell, ground, linen, i % 2 === 1);
  return s;
}
export const PALETTE = { lila: "#20327A", night: "#0C1438", linen: "#EEF1F8", washed: "#9FB1E3", tea: "#E8953A", jam: "#C2345F" } as const;
