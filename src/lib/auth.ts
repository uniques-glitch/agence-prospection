import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { query } from "./db";
import { verifyPassword } from "./password";

const COOKIE = "agence_session";
const SESSION_DAYS = 7;

export interface User {
  id: number;
  email: string;
  name: string;
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Limite simple contre les essais de mot de passe à répétition (par adresse email).
const failures = new Map<string, { count: number; until: number }>();
const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60 * 1000;

export function isLocked(email: string) {
  const f = failures.get(email);
  return !!f && f.count >= MAX_FAILURES && f.until > Date.now();
}

export async function checkCredentials(email: string, password: string): Promise<User | null> {
  const key = email.toLowerCase();
  if (isLocked(key)) return null;
  const rows = await query<User & { password_hash: string }>(
    "SELECT id, email, name, password_hash FROM users WHERE lower(email) = $1",
    [key],
  );
  const user = rows[0];
  const ok = user ? await verifyPassword(password, user.password_hash) : false;
  if (!ok) {
    const f = failures.get(key);
    const count = f && f.until > Date.now() ? f.count + 1 : 1;
    failures.set(key, { count, until: Date.now() + LOCK_MS });
    return null;
  }
  failures.delete(key);
  return { id: user!.id, email: user!.email, name: user!.name };
}

export async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await query("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
    hashToken(token),
    userId,
    expires,
  ]);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
  jar.delete(COOKIE);
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const rows = await query<User>(
    `SELECT u.id, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// Ferme les autres sessions de l'utilisateur (après un changement de mot de passe).
export async function endOtherSessions(userId: number) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value ?? "";
  await query("DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2", [userId, hashToken(token)]);
}
