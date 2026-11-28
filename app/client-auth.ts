import { env } from "cloudflare:workers";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { getChatGPTUser } from "./chatgpt-auth";

export type StudioClient = { userId: string; name: string; method: "telegram" | "legacy" };

const issuer = "shuuga-nails";
const flowAudience = "telegram-login";
const sessionAudience = "studio-client";
export const telegramIssuer = "https://oauth.telegram.org";
export const telegramCallbackPath = "/auth/telegram/callback";
export const authFlowAge = 8 * 60;
export const clientSessionAge = 7 * 24 * 60 * 60;

function jwtKey() {
  const secret = env.TELEGRAM_LOGIN_CLIENT_SECRET;
  return secret && secret.length >= 24 ? createHmac("sha256", secret).update("SHUUGA NAILS client sessions v1").digest() : null;
}

export function telegramLoginConfiguration() {
  const id = env.TELEGRAM_LOGIN_CLIENT_ID?.trim();
  const secret = env.TELEGRAM_LOGIN_CLIENT_SECRET;
  return id && /^\d{5,22}$/.test(id) && secret && jwtKey() ? { id, secret } : null;
}

export function safeAccountReturn(value: string | null | undefined, fallback = "/account") {
  if (!value || value.length > 500 || !value.startsWith("/") || value.startsWith("//")) return fallback;
  try {
    const url = new URL(value, "https://studio.invalid");
    if (url.origin !== "https://studio.invalid" || url.pathname.startsWith("/auth/")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

export function clientAccountPath(returnTo = "/account") {
  return returnTo === "/account" ? "/account" : "/account?next=" + encodeURIComponent(safeAccountReturn(returnTo));
}

export function telegramSignInPath(returnTo: string) {
  return "/auth/telegram/start?next=" + encodeURIComponent(safeAccountReturn(returnTo));
}

export function authCookieName(kind: "flow" | "session", secure: boolean) {
  return (secure ? "__Host-" : "") + "shuuga-" + kind;
}

export function setClientAuthCookie(response: NextResponse, kind: "flow" | "session", secure: boolean, value: string, maxAge: number) {
  response.cookies.set(authCookieName(kind, secure), value, {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge,
  });
}

export function authRedirect(url: URL, status: 302 | 303 = 302) {
  return NextResponse.redirect(url, { status, headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

async function sign(payload: JWTPayload, audience: string, lifetime: number) {
  const key = jwtKey();
  if (!key) throw new Error("Missing studio session key");
  const expiry = Math.floor(Date.now() / 1000) + lifetime;
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuer(issuer)
    .setAudience(audience).setIssuedAt().setExpirationTime(expiry).sign(key);
}

async function read(token: string | undefined, audience: string) {
  const key = jwtKey();
  if (!key || !token || token.length > 4096) return null;
  try {
    return (await jwtVerify(token, key, { issuer, audience, algorithms: ["HS256"], requiredClaims: ["exp", "iat"] })).payload;
  } catch {
    return null;
  }
}

export function createTelegramFlow(state: string, verifier: string, returnTo: string, origin: string) {
  return sign({ state, verifier, returnTo, origin }, flowAudience, authFlowAge);
}

export async function readTelegramFlow(token: string | undefined) {
  const flow = await read(token, flowAudience);
  return flow && typeof flow.state === "string" && typeof flow.verifier === "string" &&
    typeof flow.returnTo === "string" && typeof flow.origin === "string" ?
    { state: flow.state, verifier: flow.verifier, returnTo: safeAccountReturn(flow.returnTo), origin: flow.origin } : null;
}

export function createTelegramSession(subject: string, name: string) {
  return sign({ sub: "telegram:" + subject, name }, sessionAudience, clientSessionAge);
}

export async function getStudioClient(): Promise<StudioClient | null> {
  const jar = await cookies();
  const token = jar.get(authCookieName("session", true))?.value ?? jar.get(authCookieName("session", false))?.value;
  const client = await read(token, sessionAudience);
  if (client?.sub?.startsWith("telegram:") && typeof client.name === "string") {
    return { userId: client.sub, name: client.name, method: "telegram" };
  }
  const previousIdentity = await getChatGPTUser();
  return previousIdentity ?
    { userId: previousIdentity.userId, name: previousIdentity.fullName ?? "", method: "legacy" } : null;
}
