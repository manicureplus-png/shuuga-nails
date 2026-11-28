import { z } from "zod";
import { getDb } from "@/db";
import { inquiries, reviews } from "@/db/schema";
import { getStudioClient } from "@/app/client-auth";
import { moscowToday, notifyStudio, validSameOrigin } from "@/app/server-studio";
import { services } from "@/app/studio";

const common = { id: z.string().uuid(), name: z.string().trim().min(2).max(60), website: z.literal("").optional() };
const contact = z.string().trim().min(5).max(100);
const submissions = z.discriminatedUnion("kind", [
  z.object({ ...common, kind: z.literal("booking"), contact, service: z.string(), preferredDate: z.string().date().or(z.literal("")), message: z.string().trim().max(1000) }),
  z.object({ ...common, kind: z.literal("message"), contact, message: z.string().trim().min(5).max(1500) }),
  z.object({ ...common, kind: z.literal("review"), rating: z.number().int().min(1).max(5), message: z.string().trim().min(10).max(1200) }),
]);

export async function POST(request: Request) {
  if (!validSameOrigin(request)) return Response.json({ error: "Недопустимый запрос." }, { status: 403 });
  const user = await getStudioClient();
  const payload = await request.text();
  if (payload.length > 7000) return Response.json({ error: "Слишком длинное сообщение." }, { status: 413 });
  let raw: unknown;
  try { raw = JSON.parse(payload); } catch { return Response.json({ error: "Проверьте данные формы." }, { status: 400 }); }
  const parsed = submissions.safeParse(raw);
  if (!parsed.success) return Response.json({ error: "Проверьте поля формы." }, { status: 400 });
  const data = parsed.data;
  const db = getDb();
  const base = { id: data.id, name: data.name, message: data.message, createdAt: new Date().toISOString() };
  if (data.kind === "review") {
    if (!user) return Response.json({ error: "Войдите в личный кабинет, чтобы оставить отзыв." }, { status: 401 });
    const result = await db.insert(reviews).values({ ...base, userId: user.userId, rating: data.rating }).onConflictDoNothing().returning({ id: reviews.id });
    if (result.length) await notifyStudio(data.kind);
    return Response.json({ ok: true });
  }
  const service = data.kind === "booking" ? services.find((entry) => entry.id === data.service) : null;
  if (data.kind === "booking" && (!service || (data.preferredDate && data.preferredDate < moscowToday()))) {
    return Response.json({ error: "Выберите услугу и актуальную дату." }, { status: 400 });
  }
  const result = await db.insert(inquiries).values({
    ...base, userId: user?.userId, kind: data.kind, contact: data.contact, service: service?.name,
    preferredDate: data.kind === "booking" ? data.preferredDate || null : null,
  }).onConflictDoNothing().returning({ id: inquiries.id });
  if (result.length) await notifyStudio(data.kind);
  return Response.json({ ok: true });
}
