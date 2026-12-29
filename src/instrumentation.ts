export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.MAIL_TICK === "off") return;
  const { mailTick } = await import("./lib/mail");
  const { db } = await import("./lib/db");
  db().prepare("UPDATE mails SET status='failed', error='სერვერი გადაიტვირთა' WHERE status='sending'").run();
  const g = globalThis as { __tick?: NodeJS.Timeout };
  clearInterval(g.__tick); g.__tick = setInterval(() => mailTick().catch((e) => console.error("mail", e)), 15_000); g.__tick.unref();
}
