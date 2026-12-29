import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { band, MOTIFS, PALETTE as P, type Motif } from "./motifs";
/* შრიფტები იტვირთება ერთხელ, პირველი კადრის წინ */
const F: [string, string, string, string?][] = [["S", "noto-serif-georgian-georgian-standard-normal", "100 900"], ["SL", "noto-serif-georgian-latin-standard-normal", "100 900"], ["F", "firago-georgian-500-normal", "500"], ["F", "firago-georgian-700-normal", "700"], ["FL", "firago-latin-500-normal", "500"]];
if (typeof document !== "undefined") { const h = delayRender("fonts"); Promise.all(F.map(async ([n, f, w]) => { const x = new FontFace(n, `url(${staticFile(`fonts/${f}.woff2`)})`, { weight: w, stretch: n[0] === "S" ? "62.5% 100%" : undefined }); await x.load(); document.fonts.add(x); })).then(() => continueRender(h)); }
export const serif = "S, SL, serif", sans = "F, FL, sans-serif";
export const NAMES: Record<string, string> = { marta: "მართა", pelagia: "პელაგია", natalia: "ნატალია", darispan: "დარისპანი", karozhna: "კაროჟნა", onisime: "ონისიმე", osiko: "ოსიკო" };
export const Glass: React.FC<{ size: number; color: string; ground: string; broken?: boolean; style?: React.CSSProperties }> = ({ size, color, ground, broken, style }) => <svg width={size} height={size} viewBox="0 0 100 100" style={style}>{broken ? <path fill={color} d="M8 82 L30 70 L42 84 Z M46 88 L52 64 L70 86 Z M72 80 L92 72 L90 88 Z M30 58 L44 52 L40 66 Z M62 56 L74 60 L64 68 Z" /> : <><path fillRule="evenodd" fill={color} d={MOTIFS.glass.f.join(" ")} /><path fill={ground} d={MOTIFS.glass.c.join(" ")} /></>}</svg>;
export const Band: React.FC<{ w: number; h: number; seq?: Motif[] }> = ({ w, h, seq = ["hen", "glass", "fish", "cutlery", "wheel", "sprig"] }) => <svg width={w} height={h} style={{ display: "block" }} dangerouslySetInnerHTML={{ __html: band(w, h, seq, P.lila, P.linen, h / 7) }} />;
export const Title: React.FC<{ size: number }> = ({ size }) => <div style={{ font: `900 ${size}px/1.02 ${serif}`, fontStretch: "62.5%", letterSpacing: -size / 110 }}>ᲓᲐᲠᲘᲡᲞᲐᲜᲘᲡ<br />ᲒᲐᲡᲐᲭᲘᲠᲘ</div>;
/** სუფრა: ჭიქა იქ დგას, საიდანაც ხმა მოდის. იგივე ფორმულა, რაც აპში */
export const spot = (az: number, dist: number) => { const a = (az * Math.PI) / 180, r = 10 + 17 * Math.min(dist, 3.6) ** 0.6; let x = 50 - r * Math.sin(a), y = 60 - r * Math.cos(a); const k = Math.hypot((x - 50) / 36, (y - 44) / 26); if (k > 1) { x = 50 + (x - 50) / k; y = 44 + (y - 44) / k; } return { x, y }; };
export { P };
