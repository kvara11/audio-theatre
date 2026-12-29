import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { DATA } from "./server";

const VERSION = 2;
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, play TEXT NOT NULL, email TEXT, source TEXT, amount INTEGER NOT NULL, provider TEXT NOT NULL, ref TEXT, status TEXT NOT NULL DEFAULT 'new', test_result TEXT, ticket INTEGER, created_at INTEGER NOT NULL, closed_at INTEGER);
  CREATE INDEX IF NOT EXISTS orders_status ON orders(status, created_at);
  CREATE TABLE IF NOT EXISTS tickets(number INTEGER PRIMARY KEY AUTOINCREMENT, play TEXT NOT NULL, token TEXT UNIQUE NOT NULL, email TEXT NOT NULL COLLATE NOCASE, source TEXT, order_id TEXT, created_at INTEGER NOT NULL, UNIQUE(play, email));
  CREATE TABLE IF NOT EXISTS devices(ticket INTEGER NOT NULL REFERENCES tickets(number) ON DELETE CASCADE, listener TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(ticket, listener));
  CREATE TABLE IF NOT EXISTS mails(ticket INTEGER NOT NULL REFERENCES tickets(number) ON DELETE CASCADE, kind TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, error TEXT, PRIMARY KEY(ticket, kind));
  CREATE TABLE IF NOT EXISTS listeners(id TEXT PRIMARY KEY, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, place TEXT, play TEXT);
  CREATE INDEX IF NOT EXISTS listeners_seen ON listeners(last_seen);
  CREATE TABLE IF NOT EXISTS visits(listener TEXT NOT NULL, play TEXT NOT NULL, ticket INTEGER, last_seen INTEGER NOT NULL, entered_at INTEGER, entered_live INTEGER NOT NULL DEFAULT 0, last_pos REAL NOT NULL DEFAULT 0, max_pos REAL NOT NULL DEFAULT 0, completed_at INTEGER, shared_at INTEGER, stalls INTEGER NOT NULL DEFAULT 0, mix TEXT, PRIMARY KEY(listener, play));
  CREATE TABLE IF NOT EXISTS applause(play TEXT NOT NULL, second INTEGER NOT NULL, claps INTEGER NOT NULL, PRIMARY KEY(play, second));
  CREATE TABLE IF NOT EXISTS clappers(play TEXT NOT NULL, listener TEXT NOT NULL, claps INTEGER NOT NULL, PRIMARY KEY(play, listener));
  CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY, play TEXT NOT NULL, listener TEXT, text TEXT NOT NULL, name TEXT, may_quote INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS ratings(listener TEXT NOT NULL, scene TEXT NOT NULL, version TEXT NOT NULL, natural_ INTEGER NOT NULL, emotion INTEGER NOT NULL, pronunciation INTEGER NOT NULL, keep_going INTEGER NOT NULL, note TEXT, at INTEGER NOT NULL, PRIMARY KEY(listener, scene, version));`;

/** პირველ ვერსიაში ერთი სპექტაკლი იყო. ძველი ჩანაწერები „დარისპანს“ მიეწერება, არაფერი იკარგება */
export function migrate(d: Database.Database) {
  const v = d.pragma("user_version", { simple: true }) as number; if (v >= VERSION) return;
  const old = !!d.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='tickets'").get();
  d.pragma("foreign_keys = OFF");
  d.transaction(() => {
    const T = ["tickets", "mails", "listeners", "applause", "clappers", "feedback"];
    if (old) { d.exec("DROP INDEX IF EXISTS listeners_seen"); for (const t of T) d.exec(`ALTER TABLE ${t} RENAME TO v1_${t}`); }
    d.exec(SCHEMA);
    if (old) {
      d.exec(`INSERT INTO tickets(number,play,token,email,source,created_at) SELECT number,'darispani',token,email,source,created_at FROM v1_tickets;
        INSERT INTO mails SELECT ticket,kind,status,attempts,at,error FROM v1_mails WHERE kind NOT IN ('date','ticket-nodate');
        INSERT INTO listeners SELECT id,first_seen,last_seen,place,'darispani' FROM v1_listeners;
        INSERT INTO visits SELECT id,'darispani',ticket,last_seen,entered_at,entered_live,last_pos,max_pos,completed_at,shared_at,stalls,mix FROM v1_listeners;
        INSERT INTO devices SELECT ticket,id,last_seen FROM v1_listeners WHERE ticket IN (SELECT number FROM v1_tickets);
        INSERT INTO applause SELECT 'darispani',second,claps FROM v1_applause; INSERT INTO clappers SELECT 'darispani',listener,claps FROM v1_clappers;
        INSERT INTO feedback SELECT id,'darispani',listener,text,name,may_quote,at FROM v1_feedback;`);
      for (const t of [...T].reverse()) d.exec(`DROP TABLE v1_${t}`);
    }
    d.pragma(`user_version = ${VERSION}`);
  })();
  d.pragma("foreign_keys = ON");
}
const g = globalThis as { __db?: Database.Database };
export function db() {
  if (g.__db) return g.__db;
  fs.mkdirSync(DATA, { recursive: true });
  const d = new Database(process.env.DB_FILE ?? path.join(DATA, "theatre.db"));
  d.pragma("journal_mode = WAL"); d.pragma("busy_timeout = 4000"); d.pragma("synchronous = NORMAL"); migrate(d); d.pragma("foreign_keys = ON");
  return (g.__db = d);
}
export function touch(id: string, place: string | null, play: string | null) {
  const n = Date.now(), d = db();
  d.prepare("INSERT INTO listeners VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen, place=coalesce(excluded.place, place), play=coalesce(excluded.play, play)").run(id, n, n, place, play);
  if (play) d.prepare("INSERT INTO visits(listener,play,last_seen) VALUES(?,?,?) ON CONFLICT(listener,play) DO UPDATE SET last_seen=excluded.last_seen").run(id, play, n);
}
/** რამდენი ადამიანია ახლა ამ სპექტაკლის ფოიესა და დარბაზში: ნამდვილი რიცხვი, ბოლო 45 წამის სიგნალებით */
export const present = (play: string) => (db().prepare("SELECT count(*) c FROM listeners WHERE play=? AND last_seen > ? AND place IN ('foyer','hall','finale')").get(play, Date.now() - 45_000) as { c: number }).c;
