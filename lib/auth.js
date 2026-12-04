import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "naranjo_admin";

function secret() {
  return process.env.ADMIN_SECRET || "naranjo-huehue-cambia-esta-clave";
}

export function expectedPassword() {
  return process.env.ADMIN_PASSWORD || "naranjo2026";
}

export function passwordsMatch(input) {
  const a = Buffer.from(String(input));
  const b = Buffer.from(expectedPassword());
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function signSession() {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 12;
  const body = Buffer.from(JSON.stringify({ exp, role: "admin" })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySession(token) {
  if (!token || !token.includes(".")) return false;
  const [body, sig] = token.split(".");
  const expected = createHmac("sha256", secret()).update(body).digest("base64url");
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString());
    return data.role === "admin" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export async function isAdmin() {
  const jar = await cookies();
  return verifySession(jar.get(COOKIE)?.value);
}
