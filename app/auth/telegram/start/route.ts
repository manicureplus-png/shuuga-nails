import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { authFlowAge, authRedirect, clientAccountPath, createTelegramFlow, safeAccountReturn, setClientAuthCookie, telegramCallbackPath, telegramIssuer, telegramLoginConfiguration } from "@/app/client-auth";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const returnTo = safeAccountReturn(url.searchParams.get("next"));
  const configuration = telegramLoginConfiguration();
  if (!configuration) return authRedirect(new URL(clientAccountPath(returnTo), url));
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const destination = new URL("/auth", telegramIssuer);
  destination.search = new URLSearchParams({
    client_id: configuration.id,
    redirect_uri: new URL(telegramCallbackPath, url).href,
    response_type: "code",
    scope: "openid profile",
    state,
    code_challenge: Buffer.from(digest).toString("base64url"),
    code_challenge_method: "S256",
  }).toString();
  const response = authRedirect(destination);
  setClientAuthCookie(response, "flow", url.protocol === "https:", await createTelegramFlow(state, verifier, returnTo, url.origin), authFlowAge);
  return response;
}
