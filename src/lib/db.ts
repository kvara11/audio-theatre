import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { DATA } from "./server";

const g = globalThis as { __db?: Database.Database };
export function db() {
  if (g.__db) return g.__db;
  fs.mkdirSync(DATA, { recursive: true });
  const d = new Database(process.env.DB_FILE ?? path.join(DATA, "theatre.db"));
  d.pragma("journal_mode = WAL"); d.pragma("busy_timeout = 4000"); d.pragma("synchronous = NORMAL"); d.pragma("foreign_keys = ON");
  d.exec(`
  CREATE TABLE IF NOT EXISTS tickets(number INTEGER PRIMARY KEY AUTOINCREMENT, token TEXT UNIQUE NOT NULL, email TEXT UNIQUE NOT NULL COLLATE NOCASE, source TEXT, created_at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS mails(ticket INTEGER NOT NULL REFERENCES tickets(number) ON DELETE CASCADE, kind TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, error TEXT, PRIMARY KEY(ticket, kind));
  CREATE TABLE IF NOT EXISTS listeners(id TEXT PRIMARY KEY, ticket INTEGER, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, place TEXT, entered_at INTEGER, entered_live INTEGER NOT NULL DEFAULT 0, last_pos REAL NOT NULL DEFAULT 0, max_pos REAL NOT NULL DEFAULT 0, completed_at INTEGER, shared_at INTEGER, stalls INTEGER NOT NULL DEFAULT 0, mix TEXT);
  CREATE INDEX IF NOT EXISTS listeners_seen ON listeners(last_seen);
  CREATE TABLE IF NOT EXISTS applause(second INTEGER PRIMARY KEY, claps INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS clappers(listener TEXT PRIMARY KEY, claps INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY, listener TEXT, text TEXT NOT NULL, name TEXT, may_quote INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS ratings(listener TEXT NOT NULL, scene TEXT NOT NULL, version TEXT NOT NULL, natural_ INTEGER NOT NULL, emotion INTEGER NOT NULL, pronunciation INTEGER NOT NULL, keep_going INTEGER NOT NULL, note TEXT, at INTEGER NOT NULL, PRIMARY KEY(listener, scene, version));
  `);
  return (g.__db = d);
}
export function touch(id: string, place: string | null) {
  const n = Date.now();
  db().prepare("INSERT INTO listeners(id, first_seen, last_seen, place) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen, place=coalesce(excluded.place, place)").run(id, n, n, place);
}
/** რამდენი ადამიანია ახლა ფოიესა და დარბაზში: ნამდვილი რიცხვი, ბოლო 45 წამის სიგნალებით */
export const present = () => (db().prepare("SELECT count(*) c FROM listeners WHERE last_seen > ? AND place IN ('foyer','hall','finale')").get(Date.now() - 45_000) as { c: number }).c;
