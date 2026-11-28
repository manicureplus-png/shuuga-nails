import { env } from "cloudflare:workers";
import { createHash, timingSafeEqual } from "node:crypto";
import { sendTelegram } from "@/app/server-studio";
import { bookingUrl, mapUrl, studioAddress } from "@/app/studio";

export async function POST(request: Request) {
  const secret = env.TELEGRAM_WEBHOOK_SECRET;
  const provided = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
  if (!secret || !provided || !equalSecrets(secret, provided)) return new Response(null, { status: 403 });
  const update = await request.json<{ message?: { chat?: { id?: number; type?: string }; text?: string } }>().catch(() => null);
  const message = update?.message;
  const id = message?.chat?.id;
  if (!id || message?.chat?.type !== "private" || typeof message.text !== "string") return Response.json({ ok: true });
  const origin = new URL(request.url).origin;
  const sent = await sendTelegram(id, "Привет! Это SHUUGA NAILS 🤎\nВыберите удобное время для записи или напишите нам через сайт.\n" + studioAddress + ".", {
    inline_keyboard: [
      [{ text: "Записаться в DIKIDI", url: bookingUrl }],
      [{ text: "Написать студии", url: origin + "/#contact" }],
      [{ text: "Как добраться", url: mapUrl }],
    ],
  });
  return Response.json({ ok: sent }, { status: sent ? 200 : 502 });
}

function equalSecrets(expected: string, actual: string) {
  const [left, right] = [expected, actual].map((value) => createHash("sha256").update(value).digest());
  return timingSafeEqual(left, right);
}
