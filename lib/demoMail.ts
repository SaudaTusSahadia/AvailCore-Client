/**
 * Local-demo stand-in for the transactional inbox. Real deployments email the
 * code; here we keep the latest email code per address in sessionStorage so
 * the verification screen can show a "demo inbox" hint after a resend.
 */
const KEY = "availcore.demoMail.v1";

type Entry = { code: string; at: string };

function readAll(): Record<string, Entry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, Entry>) : {};
  } catch {
    return {};
  }
}

export function saveDemoEmailCode(email: string, code: string) {
  if (typeof window === "undefined") return;
  try {
    const all = readAll();
    all[email.trim().toLowerCase()] = { code, at: new Date().toISOString() };
    window.sessionStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // The demo hint is best-effort when storage is unavailable.
  }
}

export function readDemoEmailCode(email: string) {
  const entry = readAll()[email.trim().toLowerCase()];
  return entry?.code ?? "";
}

export function clearDemoEmailCode(email: string) {
  if (typeof window === "undefined") return;
  try {
    const all = readAll();
    delete all[email.trim().toLowerCase()];
    window.sessionStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors.
  }
}
