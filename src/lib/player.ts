"use client";
import type HlsType from "hls.js";
import type { Mix } from "./release";
import { correct, hallPosition, phaseAt } from "./phase";
import { getHall, serverNow } from "./clock";
import { offlineUrl } from "./offline";
import { track, trackLeave } from "./track";
import { m } from "./text";

export interface PlayerState {
  status: "idle" | "waiting" | "loading" | "playing" | "paused" | "stalled" | "failed" | "ended";
  /** live: დარბაზთან ერთად; own: პრემიერის დროს, მაგრამ თავისი ტემპით; open: პრემიერის შემდეგ, თავისუფლად */
  mode: "live" | "own" | "open";
  mix: Mix; time: number; behind: number; ask: boolean; offline: boolean;
}
const POS = (play: string) => `pos-v2-${play}`, MIX = "mix-v1";
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch {} };

export class HallPlayer {
  state: PlayerState = { status: "idle", mode: "live", mix: "binaural", time: 0, behind: 0, ask: false, offline: false };
  private audio = new Audio();
  private hls: HlsType | null = null;
  private subs = new Set<() => void>();
  private timer?: ReturnType<typeof setInterval>;
  private wantPlay = false;
  private pendingSeek: number | null = null;
  private stalls = 0;
  private lastBeat = 0;
  private loadId = 0;
  private stallTimer?: ReturnType<typeof setTimeout>;
  private retryAt = 0;
  private wake = () => this.tick();
  private bye = () => { if (this.started && this.state.status !== "ended") trackLeave({ play: this.play_.slug, type: "leave", place: "hall", pos: this.audio.currentTime, stalls: this.stalls }); };

  constructor(private play_: { slug: string; title: string; author: string }, private buildId: string, private onEnd: () => void) {
    const a = this.audio; a.preload = "auto"; (a as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    const mix = read(MIX); if (mix === "stereo" || mix === "binaural") this.state.mix = mix;
    a.addEventListener("loadedmetadata", () => this.settle());
    a.addEventListener("playing", () => { clearTimeout(this.stallTimer); if (this.started) this.set({ status: "playing" }); });
    a.addEventListener("waiting", () => { if (this.started && this.wantPlay) this.markStall(); });
    // სისტემურმა პაუზამ (ზარი, ყურსასმენის გამოძრობა) იგივე უნდა ქნას, რაც ღილაკმა
    a.addEventListener("pause", () => { if (this.started && this.wantPlay && !a.ended && !this.pendingReload) { this.wantPlay = false; this.set({ status: "paused" }); this.session(); } });
    a.addEventListener("ended", () => { if (this.started && a.currentTime > 5) this.finish(); });
    a.addEventListener("error", () => { if (this.started && !this.hls && !this.pendingReload) this.recover(); });
    addEventListener("pagehide", this.bye); document.addEventListener("visibilitychange", this.wake);
  }
  private started = false;
  private pendingReload = false;
  subscribe = (f: () => void) => { this.subs.add(f); return () => this.subs.delete(f); };
  snapshot = () => this.state;
  private set(p: Partial<PlayerState>) { this.state = { ...this.state, ...p }; this.subs.forEach((f) => f()); }
  private target() { return hallPosition(serverNow(), getHall()); }
  static saved(play: string) { const v = Number(read(POS(play))); return Number.isFinite(v) && v > 20 ? v : 0; }

  /** იძახება მხოლოდ მომხმარებლის შეხებიდან: ბრაუზერი ხმას სხვანაირად არ ჩართავს */
  async enter(opts: { from?: number; offline?: boolean } = {}) {
    void import("hls.js");
    this.timer ??= setInterval(() => this.tick(), 500);
    const phase = opts.offline ? "open" : phaseAt(serverNow(), getHall());
    void track({ play: this.play_.slug, type: "enter", place: "hall", mix: this.state.mix });
    if (phase === "announced" || phase === "foyer") {
      // ფარდამდე მშვიდი ატმოსფერო უკრავს: ხმის ელემენტი „გახსნილი“ რჩება და ჩაკეტილ ეკრანზეც დროულად დაიწყება
      this.audio.src = "/sound/hush.m4a"; this.audio.loop = true; this.set({ status: "waiting", mode: "live" }); this.session();
      try { await this.audio.play(); } catch {}
      return;
    }
    this.begin(phase === "open" ? "open" : "live", phase === "open" ? (opts.from ?? 0) : this.target());
  }
  private begin(mode: PlayerState["mode"], at: number) { this.audio.loop = false; this.started = true; this.wantPlay = true; this.set({ mode, status: "loading" }); void this.load(at); this.session(); }

  private async load(at: number) {
    const id = ++this.loadId; this.pendingReload = true;
    this.hls?.destroy(); this.hls = null; this.pendingSeek = at; this.audio.playbackRate = 1;
    const blob = await offlineUrl(this.play_.slug, this.buildId, this.state.mix); if (id !== this.loadId) return;
    this.set({ offline: !!blob });
    const url = blob ?? `/api/plays/${this.play_.slug}/audio/${this.buildId}/${this.state.mix}/master.m3u8`;
    const ua = navigator.userAgent, safari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(ua) || /iPhone|iPad|iPod/.test(ua);
    if (!blob && !safari) {
      const Hls = (await import("hls.js")).default; if (id !== this.loadId) return;
      if (Hls.isSupported()) {
        const retry = { maxNumRetry: 40, retryDelayMs: 600, maxRetryDelayMs: 6000, backoff: "exponential" as const };
        const policy = { default: { maxTimeToFirstByteMs: 12_000, maxLoadTimeMs: 40_000, timeoutRetry: retry, errorRetry: retry } };
        const h = (this.hls = new Hls({ startPosition: at, maxBufferLength: 180, maxMaxBufferLength: 600, backBufferLength: 60, abrEwmaDefaultEstimate: 160_000, abrBandWidthUpFactor: 0.6, manifestLoadPolicy: policy, playlistLoadPolicy: policy, fragLoadPolicy: policy }));
        h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { if (d.response?.code === 402) return location.reload(); /* ბილეთი აღარ არის: გვერდი თვითონ ახსნის */ if (d.type === Hls.ErrorTypes.MEDIA_ERROR) h.recoverMediaError(); else this.recover(); } });
        h.loadSource(url); h.attachMedia(this.audio); this.pendingReload = false; this.play(); return;
      }
    }
    this.audio.src = url; this.audio.load(); this.pendingReload = false; this.play();
  }
  /** მეტამონაცემის მოსვლისას: ცოცხალ დარბაზში სამიზნე წამი თავიდან ითვლება, რადგან ჩატვირთვამ დრო წაიღო */
  private settle() {
    if (!this.started || this.pendingSeek === null) return;
    const t = this.state.mode === "live" && this.wantPlay ? this.target() : this.pendingSeek; this.pendingSeek = null;
    if (Math.abs(this.audio.currentTime - t) > 0.3) this.audio.currentTime = t;
  }
  private play() { if (this.wantPlay) this.audio.play().catch((e: Error) => { if (e.name === "NotAllowedError") { this.wantPlay = false; this.set({ status: "paused" }); } }); }
  private markStall() { clearTimeout(this.stallTimer); this.stallTimer = setTimeout(() => { if (this.started && this.wantPlay && this.audio.readyState < 3) { this.stalls++; this.set({ status: this.state.status === "loading" ? "loading" : "stalled" }); } }, 700); }
  private recover() {
    this.set({ status: "stalled" }); const at = this.audio.currentTime || this.pendingSeek || 0;
    this.retryAt = Date.now() + 4000; this.pendingSeek = at;
  }
  retry = () => { this.wantPlay = true; this.set({ status: "loading" }); void this.load(this.state.mode === "live" ? this.target() : this.audio.currentTime || this.pendingSeek || 0); };

  private tick() {
    const s = this.state, h = getHall(), now = serverNow();
    if (s.status === "waiting") { if (h.premiereAt !== null && now >= h.premiereAt) this.begin("live", this.target()); return; }
    if (!this.started || s.status === "ended") return;
    if (this.retryAt && Date.now() > this.retryAt) { this.retryAt = 0; this.retry(); return; }
    const time = this.pendingSeek ?? this.audio.currentTime, phase = phaseAt(now, h);
    let { mode, ask } = s; const behind = mode === "open" ? 0 : (now - (h.premiereAt ?? now)) / 1000 - time;
    if (mode === "own" && phase === "open") { mode = "open"; ask = false; }
    if (mode === "live" && s.status === "playing" && !this.audio.seeking && !ask) {
      const c = correct(behind, this.audio.playbackRate);
      if (c.do === "rate") this.audio.playbackRate = c.rate; else if (c.do === "seek") this.audio.currentTime = this.target(); else if (c.do === "ask") { ask = true; this.audio.playbackRate = 1; }
    }
    if (time !== s.time || mode !== s.mode || ask !== s.ask || Math.abs(behind - s.behind) > 0.4) this.set({ time, mode, ask, behind });
    if (Date.now() - this.lastBeat > 20_000) { this.lastBeat = Date.now(); void track({ play: this.play_.slug, type: "progress", place: "hall", pos: time, stalls: this.stalls, mix: s.mix }); if (mode !== "live" && time > 20) write(POS(this.play_.slug), String(Math.floor(time))); this.session(); }
  }
  pause = () => { this.wantPlay = false; this.audio.pause(); this.set({ status: "paused" }); if (this.state.mode !== "live") write(POS(this.play_.slug), String(Math.floor(this.audio.currentTime))); this.session(); };
  /** პაუზის შემდეგ ცოცხალ დარბაზში მსმენელი თავად ირჩევს; ჩაკეტილ ეკრანზე კითხვას ვერ დავსვამთ, ამიტომ თავისი ადგილიდან გრძელდება */
  resume = (fromLockScreen = false) => {
    if (this.state.mode === "live") { const behind = this.target() - this.audio.currentTime; if (behind > 1.5 && !fromLockScreen) { this.set({ ask: true, behind }); return; } if (behind > 1.5) this.set({ mode: "own" }); }
    this.wantPlay = true; this.play(); this.session();
  };
  catchUp = () => { this.set({ mode: "live", ask: false }); this.audio.playbackRate = 1; this.wantPlay = true; if (this.target() >= getHall().durationMs / 1000 - 0.5) return this.finish(); this.audio.currentTime = this.target(); this.play(); this.session(); };
  ownPace = () => { this.set({ mode: phaseAt(serverNow(), getHall()) === "open" ? "open" : "own", ask: false }); this.audio.playbackRate = 1; this.wantPlay = true; this.play(); this.session(); };
  seek = (t: number) => { if (this.state.mode !== "open") return; const v = Math.min(Math.max(0, t), getHall().durationMs / 1000 - 1); if (this.audio.readyState < 1) this.pendingSeek = v; else this.audio.currentTime = v; this.set({ time: v }); write(POS(this.play_.slug), String(Math.floor(v))); this.session(); };
  setMix = (mix: Mix) => { if (mix === this.state.mix) return; const at = this.pendingSeek ?? this.audio.currentTime; write(MIX, mix); this.set({ mix }); if (this.started) void this.load(this.state.mode === "live" && !this.state.ask ? this.target() : at); };

  private session() {
    if (!("mediaSession" in navigator)) return; const ms = navigator.mediaSession, open = this.state.mode === "open" && this.started;
    ms.metadata = new MediaMetadata({ title: this.play_.title, artist: this.play_.author, album: m.meta.site, artwork: [{ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] });
    ms.playbackState = this.wantPlay || this.state.status === "waiting" ? "playing" : "paused";
    const on = (a: MediaSessionAction, f: MediaSessionActionHandler | null) => { try { ms.setActionHandler(a, f); } catch {} };
    on("play", () => (this.state.status === "waiting" ? void this.audio.play() : this.resume(true))); on("pause", () => (this.state.status === "waiting" ? this.audio.pause() : this.pause()));
    on("seekto", open ? (d) => this.seek(d.seekTime ?? 0) : null); on("seekbackward", open ? (d) => this.seek(this.audio.currentTime - (d.seekOffset ?? 15)) : null); on("seekforward", open ? (d) => this.seek(this.audio.currentTime + (d.seekOffset ?? 15)) : null);
    on("previoustrack", null); on("nexttrack", null);
    try { if (open && this.audio.duration > 0 && Number.isFinite(this.audio.duration)) ms.setPositionState({ duration: this.audio.duration, position: Math.min(this.audio.currentTime, this.audio.duration), playbackRate: 1 }); else ms.setPositionState(); } catch {}
  }
  private finish() { this.wantPlay = false; this.audio.pause(); this.set({ status: "ended" }); write(POS(this.play_.slug), "0"); void track({ play: this.play_.slug, type: "complete", place: "hall", pos: Math.max(this.audio.currentTime, this.state.time), stalls: this.stalls }); this.onEnd(); }
  destroy() { this.bye(); clearInterval(this.timer); clearTimeout(this.stallTimer); this.loadId++; this.started = false; this.hls?.destroy(); this.audio.pause(); this.audio.removeAttribute("src"); removeEventListener("pagehide", this.bye); document.removeEventListener("visibilitychange", this.wake); if ("mediaSession" in navigator) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; } }
}
