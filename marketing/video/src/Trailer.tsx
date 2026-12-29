import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Glass, NAMES, P, sans, serif, spot, Title } from "./look";
export type Line = { who: string; text: string; start: number; end: number; az: number; dist: number };
export type TrailerProps = { audio: string; lines: Line[]; breakAt: number | null; titleAt: number; duration: number; date: string };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const Trailer: React.FC<TrailerProps> = ({ audio, lines, breakAt, titleAt, date }) => {
  const f = useCurrentFrame(), { fps, width: W, height: H } = useVideoConfig(), t = f / fps, tall = H > W, U = Math.min(W, H) / 1080;
  const now = lines.find((l) => t >= l.start - 0.08 && t < l.end + 0.25), broken = breakAt !== null && t >= breakAt;
  // ორი მოსაუბრე იქ დგას, საიდანაც ისმის. სხვადასხვა სცენის ნაკრებში კი შვიდივე თავის ადგილზეა, თორემ ჭიქები ერთმანეთს დაეფარება
  const many = new Set(lines.map((l) => l.who)).size > 3, AZ: Record<string, number> = { pelagia: 74, marta: 43, osiko: 12, onisime: -17, darispan: -46, natalia: -76, karozhna: -108 };
  const seats = many ? Object.entries(AZ).map(([who, az]) => ({ who, az, dist: 2.1 })) : Object.values(Object.fromEntries(lines.filter((l) => l.start - 0.5 <= t).map((l) => [l.who, l])));
  const table = tall ? { left: W * 0.06, top: H * 0.12, w: W * 0.88 } : { left: W * 0.04, top: H * 0.16, w: W * 0.46 }, k = table.w / 100, out = interpolate(t, [titleAt - 0.7, titleAt], [1, 0], clamp);
  const shake = breakAt !== null && t >= breakAt && t < breakAt + 0.35 ? Math.sin(t * 90) * 7 * (1 - (t - breakAt) / 0.35) * U : 0;
  return <AbsoluteFill style={{ background: P.night, color: P.linen }}><Audio src={staticFile(audio)} />
    {t < titleAt && <AbsoluteFill style={{ opacity: out }}>
      <svg viewBox="0 0 100 86" style={{ position: "absolute", left: table.left + shake, top: table.top, width: table.w }}><ellipse cx="50" cy="44" rx="46" ry="38" fill="#141f57" /><ellipse cx="50" cy="44" rx="43.5" ry="35.6" fill="none" stroke="#33458f" strokeWidth=".5" strokeDasharray="1.4 1.4" /><circle cx="50" cy="66" r="2.6" fill="none" stroke={P.washed} strokeWidth=".6" strokeDasharray="1.1 .9" /><text x="50" y="74" textAnchor="middle" fill={P.washed} style={{ font: `500 3.8px ${sans}` }}>შენ</text></svg>
      {seats.map((s) => { const p = spot(s.az, s.dist), first = many ? { start: 0.2 } : lines.find((l) => l.who === s.who)!, on = now?.who === s.who, e = spring({ frame: f - (first.start - 0.4) * fps, fps, config: { damping: 18 } }), z = 13 * k; return <div key={s.who} style={{ position: "absolute", left: table.left + p.x * k - z / 2, top: table.top + p.y * k - z * 0.75, width: z, opacity: e, transform: `translateY(${(1 - e) * -30 * U}px)`, textAlign: "center" }}><Glass size={z} color={on ? P.tea : "#6f82c4"} ground="#141f57" broken={broken && s.who === "karozhna"} /><div style={{ font: `500 ${3.8 * k}px/1 ${sans}`, color: on ? P.linen : P.washed, whiteSpace: "nowrap", marginLeft: -z, marginRight: -z }}>{NAMES[s.who]}</div></div>; })}
      {now && <div style={{ position: "absolute", ...(tall ? { left: W * 0.09, right: W * 0.09, top: H * 0.56, bottom: H * 0.12 } : { left: W * 0.54, right: W * 0.06, top: 0, bottom: 0 }), display: "flex", alignItems: tall ? "flex-start" : "center", opacity: interpolate(t, [now.start - 0.08, now.start + 0.2], [0, 1], clamp) }}><div style={{ font: `500 ${(now.text.length > 110 ? 58 : now.text.length > 60 ? 68 : 88) * U}px/1.32 ${serif}`, fontStretch: "85%", textWrap: "balance" } as React.CSSProperties}>{now.text}</div></div>}
    </AbsoluteFill>}
    {t >= titleAt && <End t={t - titleAt} date={date} W={W} H={H} U={U} tall={tall} />}
  </AbsoluteFill>;
};
const End: React.FC<{ t: number; date: string; W: number; H: number; U: number; tall: boolean }> = ({ t, date, W, H, U, tall }) => {
  const a = (d: number) => interpolate(t, [d, d + 0.5], [0, 1], clamp), bh = 170 * U, slide = interpolate(t, [0, 0.6], [1, 0], { ...clamp, easing: (x) => 1 - (1 - x) ** 3 });
  return <AbsoluteFill style={{ background: P.lila }}><div style={{ transform: `translateY(${-bh * slide}px)` }}><Band w={W} h={bh} /></div><div style={{ position: "absolute", bottom: 0, transform: `translateY(${bh * slide}px) ` }}><Band w={W} h={bh} /></div>
    <AbsoluteFill style={{ padding: tall ? `0 ${90 * U}px` : `0 ${150 * U}px`, flexDirection: tall ? "column" : "row", justifyContent: tall ? "center" : "space-between", alignItems: tall ? "flex-start" : "center", gap: 50 * U }}>
      <div><div style={{ font: `500 ${46 * U}px ${sans}`, opacity: a(0.3), marginBottom: 18 * U }}>დავით კლდიაშვილი</div><div style={{ opacity: a(0.3) }}><Title size={(tall ? 146 : 150) * U} /></div><div style={{ font: `700 ${(tall ? 54 : 48) * U}px/1.35 ${sans}`, color: P.tea, opacity: a(1.4), marginTop: 40 * U }}>მართას სუფრასთან<br />ერთი ადგილი თავისუფალია</div><div style={{ font: `500 ${44 * U}px ${sans}`, opacity: a(2.4), marginTop: 36 * U }}>{date}</div></div>
      <Glass size={(tall ? 300 : 420) * U} color={P.tea} ground={P.lila} style={{ opacity: a(1), alignSelf: tall ? "flex-end" : "center", flex: "none" }} />
    </AbsoluteFill></AbsoluteFill>;
};
