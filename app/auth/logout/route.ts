import { authRedirect, setClientAuthCookie } from "@/app/client-auth";
import { validSameOrigin } from "@/app/server-studio";

export async function POST(request: Request) {
  if (!validSameOrigin(request)) return new Response(null, { status: 403 });
  const url = new URL(request.url);
  const response = authRedirect(new URL("/", url), 303);
  setClientAuthCookie(response, "session", url.protocol === "https:", "", 0);
  return response;
}
