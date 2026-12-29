"use client";
import { createContext, useContext } from "react";
import type { Play } from "@/plays";
const Ctx = createContext<Play | null>(null);
/** გვერდის სპექტაკლი: ტექსტი, მოქმედი პირნი, მოტივები. ბრაუზერში მხოლოდ ერთი სპექტაკლის შიგთავსი მიდის */
export function PlayFrame({ play, children }: { play: Play; children: React.ReactNode }) { return <Ctx value={play}><div className="frame" data-theme={play.theme} data-play={play.slug}>{children}</div></Ctx>; }
export const usePlay = () => { const p = useContext(Ctx); if (!p) throw new Error("PlayFrame აკლია"); return p; };
