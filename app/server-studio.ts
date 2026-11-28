import { env } from "cloudflare:workers";
import { getChatGPTUser, type ChatGPTUser } from "./chatgpt-auth";

export function isStudioAdmin(user: ChatGPTUser | null) {
  const adminEmail = env.STUDIO_ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(adminEmail && user?.email.toLowerCase() === adminEmail);
}

export async function getStudioAdmin() {
  const user = await getChatGPTUser();
  return isStudioAdmin(user) ? user : null;
}

export function telegramLink() {
  const name = env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  return name && /^[a-zA-Z0-9_]{5,32}$/.test(name) ? `https://t.me/${name}` : null;
}

export async function sendTelegram(chatId: string | number, message: string, links?: unknown) {
  const token = env.TELEGRAM_BOT_TOKEN;
  if (!token || !/^\d+:[\w-]+$/.test(token)) return false;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: message, reply_markup: links }),
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return false;
    return (await response.json<{ ok: boolean }>()).ok === true;
  } catch {
    return false;
  }
}

export async function notifyStudio(kind: "booking" | "message" | "review") {
  const chatId = env.TELEGRAM_ADMIN_CHAT_ID;
  if (!chatId) return;
  const titles = { booking: "Новая заявка на запись", message: "Новое сообщение", review: "Новый отзыв на модерации" };
  await sendTelegram(chatId, `${titles[kind]} · SHUUGA NAILS\nОткройте панель студии на сайте.`);
}

export function validSameOrigin(request: Request) {
  try {
    const origin = request.headers.get("Origin");
    return Boolean(origin && new URL(origin).origin === new URL(request.url).origin);
  } catch {
    return false;
  }
}

export function moscowToday() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(new Date());
}
