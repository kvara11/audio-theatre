import React from "react";
import { AbsoluteFill } from "remotion";
import { Band, Glass, P, sans, Title } from "./look";
/** A3 პროპორცია. შვიდი ჭიქა და ერთი ცარიელი ადგილი */
export const Poster: React.FC<{ date: string; url: string }> = ({ date, url }) => {
  const c = 620, r = 440;
  return <AbsoluteFill style={{ background: P.lila, color: P.linen, alignItems: "center" }}><Band w={1754} h={230} />
    <div style={{ width: 1754, padding: "70px 110px 0" }}><div style={{ font: `500 56px ${sans}`, marginBottom: 14 }}>დავით კლდიაშვილი</div><Title size={248} /></div>
    <div style={{ position: "relative", width: c * 2, height: c * 2 - 90, marginTop: 6 }}>
      <svg width={c * 2} height={c * 2} style={{ position: "absolute", inset: 0 }}><circle cx={c} cy={c - 40} r={300} fill="none" stroke={P.linen} strokeWidth="4" strokeDasharray="8 14" /><circle cx={c} cy={c - 40 + r} r="88" fill="none" stroke={P.tea} strokeWidth="9" strokeDasharray="19 14" /></svg>
      {Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 2 + ((i + 1) * Math.PI) / 4; return <Glass key={i} size={184} color={P.linen} ground={P.lila} style={{ position: "absolute", left: c + r * Math.cos(a) - 92, top: c - 40 + r * Math.sin(a) - 92 }} />; })}
      <div style={{ position: "absolute", left: 0, right: 0, top: c - 178, textAlign: "center", font: `700 56px/1.4 ${sans}` }}>მართას<br />სუფრასთან<br />ერთი ადგილი<br />თავისუფალია</div></div>
    <div style={{ position: "absolute", left: 110, right: 110, bottom: 285, display: "flex", justifyContent: "space-between", alignItems: "flex-end", font: `500 46px/1.4 ${sans}` }}><div><b style={{ color: P.tea, fontSize: 66, fontWeight: 700 }}>{date}</b><br />აუდიოსპექტაკლი ყურსასმენისთვის</div><div style={{ textAlign: "right" }}>{url}</div></div>
    <div style={{ position: "absolute", bottom: 0 }}><Band w={1754} h={230} /></div></AbsoluteFill>;
};
