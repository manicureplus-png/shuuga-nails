import { createRemoteJWKSet, jwtVerify } from "jose";
import type { NextRequest } from "next/server";
import { authCookieName, authRedirect, clientSessionAge, createTelegramSession, readTelegramFlow, setClientAuthCookie, telegramCallbackPath, telegramIssuer, telegramLoginConfiguration } from "@/app/client-auth";

const telegramKeys = createRemoteJWKSet(new URL("/.well-known/jwks.json", telegramIssuer), { timeoutDuration: 5000 });

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const secure = url.protocol === "https:";
  const failure = authRedirect(new URL("/account?login=retry", url));
  setClientAuthCookie(failure, "flow", secure, "", 0);

  const configuration = telegramLoginConfiguration();
  const flow = await readTelegramFlow(request.cookies.get(authCookieName("flow", secure))?.value);
  const code = url.searchParams.get("code");
  if (!configuration || !flow || flow.origin !== url.origin || !code || code.length > 2048 ||
      url.searchParams.get("state") !== flow.state) return failure;

  try {
    const exchange = await fetch(new URL("/token", telegramIssuer), {
      method: "POST", redirect: "error",
      headers: {
        Authorization: "Basic " + Buffer.from(configuration.id + ":" + configuration.secret).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "authorization_code", code, client_id: configuration.id,
        redirect_uri: new URL(telegramCallbackPath, url).href, code_verifier: flow.verifier,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!exchange.ok) return failure;
    const data = await exchange.json<{ id_token?: string }>();
    if (!data.id_token || data.id_token.length > 8000) return failure;
    const { payload } = await jwtVerify(data.id_token, telegramKeys, {
      issuer: telegramIssuer, audience: configuration.id, algorithms: ["RS256"],
      requiredClaims: ["sub", "exp", "iat"], maxTokenAge: "10 minutes", clockTolerance: "30 seconds",
    });
    if (!payload.sub || !/^[A-Za-z0-9_-]{1,128}$/.test(payload.sub)) return failure;
    const name = typeof payload.name === "string" ? payload.name.trim().slice(0, 80) : "";
    const response = authRedirect(new URL(flow.returnTo, url));
    setClientAuthCookie(response, "flow", secure, "", 0);
    setClientAuthCookie(response, "session", secure, await createTelegramSession(payload.sub, name), clientSessionAge);
    return response;
  } catch {
    return failure;
  }
}
