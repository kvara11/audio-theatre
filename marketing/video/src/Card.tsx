import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Band, Glass, NAMES, P, sans, serif } from "./look";
import type { Motif } from "./motifs";
import { MOTIFS } from "./motifs";
export type CardProps = { who: string; about: string; text: string; voice: string; audio: string | null; levels: number[]; duration: number };
/** ყოველ პერსონაჟს თავისი ნივთი აქვს პიესიდან */
const THING: Record<string, Motif> = { marta: "cutlery", pelagia: "sprig", natalia: "fish", darispan: "wheel", karozhna: "glass", onisime: "hen", osiko: "glass" };
export const Card: React.FC<CardProps> = ({ who, about, text, voice, audio, levels }) => {
  const f = useCurrentFrame(), { width: W, fps } = useVideoConfig(), lv = levels[Math.floor((f / fps) * 25)] ?? 0, m = MOTIFS[THING[who]], s = 1 + lv * 0.05;
  return <AbsoluteFill style={{ background: P.lila, color: P.linen }}>{audio && <Audio src={staticFile(audio)} />}<Band w={W} h={120} />
    <div style={{ padding: "54px 84px 0" }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}><div><div style={{ font: `900 128px/1 ${serif}`, fontStretch: "62.5%" }}>{NAMES[who]}</div></div>
      {who === "osiko" ? <svg width="230" height="230" viewBox="0 0 100 100" style={{ transform: `scale(${s})` }}><path fill="none" stroke={P.tea} strokeWidth="2.4" strokeDasharray="5 4" d={MOTIFS.glass.f.join(" ")} /></svg> : who === "karozhna" ? <Glass size={230} color={P.tea} ground={P.lila} broken style={{ transform: `scale(${s})` }} /> : <svg width="230" height="230" viewBox="0 0 100 100" style={{ transform: `scale(${s})` }}><path fillRule="evenodd" fill={P.tea} d={m.f.join(" ")} /><path fill={P.lila} d={m.c.join(" ")} /></svg>}</div>
      <div style={{ font: `500 44px/1.4 ${sans}`, color: P.washed, marginTop: 26 }}>{about}</div></div>
    <div style={{ position: "absolute", left: 84, right: 84, top: 600, bottom: 250, display: "flex", alignItems: "center" }}><div style={{ font: `500 ${text.length > 170 ? 50 : text.length > 95 ? 56 : 68}px/1.36 ${serif}`, fontStretch: "85%", textWrap: "balance" } as React.CSSProperties}>{text.split("\n").map((q) => <div key={q} style={{ marginBottom: 22 }}>„{q}“</div>)}</div></div>
    <div style={{ position: "absolute", left: 84, right: 84, bottom: 164, display: "flex", justifyContent: "space-between", font: `500 34px/1.4 ${sans}`, opacity: interpolate(f, [0, 1], [1, 1]) }}><span>დარისპანის გასაჭირი</span><span style={{ color: P.washed }}>{voice}</span></div>
    <div style={{ position: "absolute", bottom: 0 }}><Band w={W} h={120} /></div></AbsoluteFill>;
};
