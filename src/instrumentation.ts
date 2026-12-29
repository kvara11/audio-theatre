export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.MAIL_TICK === "off") return;
  const { mailTick } = await import("./lib/mail");
  const { sweepOrders } = await import("./lib/pay");
  const { repertoire } = await import("./lib/server");
  const { db } = await import("./lib/db");
  repertoire(); // შეცდომა რეპერტუარში გაშვებისთანავე უნდა გამოჩნდეს
  db().prepare("UPDATE mails SET status='failed', error='სერვერი გადაიტვირთა' WHERE status='sending'").run();
  const g = globalThis as { __tick?: NodeJS.Timeout };
  clearInterval(g.__tick); g.__tick = setInterval(() => { mailTick().catch((e) => console.error("mail", e)); sweepOrders().catch((e) => console.error("orders", e)); }, 15_000); g.__tick.unref();
}
