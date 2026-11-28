import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { gallery, inquiries, reviews } from "@/db/schema";
import { getStudioAdmin, validSameOrigin } from "@/app/server-studio";

const actions = z.discriminatedUnion("action", [
  z.object({ action: z.literal("review"), id: z.string().uuid(), status: z.enum(["published", "hidden"]) }),
  z.object({ action: z.literal("reply"), id: z.string().uuid(), reply: z.string().trim().max(1500), status: z.enum(["new", "answered", "closed"]) }),
]);

const mediaLimit = 18 * 1024 * 1024;

async function getVerifiedMime(file: File) {
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const at = (offset: number, value: string) => [...value].every((char, i) => bytes[offset + i] === char.charCodeAt(0));
  if (file.type === "image/jpeg" && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return file.type;
  if (file.type === "image/png" && bytes[0] === 137 && at(1, "PNG")) return file.type;
  if (file.type === "image/webp" && at(0, "RIFF") && at(8, "WEBP")) return file.type;
  if (file.type === "video/mp4" && at(4, "ftyp")) return file.type;
  if (file.type === "video/webm" && [26, 69, 223, 163].every((value, i) => bytes[i] === value)) return file.type;
  return null;
}

export async function POST(request: Request) {
  if (!validSameOrigin(request) || !await getStudioAdmin()) {
    return Response.json({ error: "Доступ только для администратора." }, { status: 403 });
  }

  const db = getDb();
  if (request.headers.get("Content-Type")?.startsWith("multipart/form-data")) {
    if (!env.BUCKET) return Response.json({ error: "Хранилище пока недоступно." }, { status: 503 });
    const length = Number(request.headers.get("Content-Length"));
    if (length > mediaLimit + 8192) return Response.json({ error: "Файл больше 18 МБ." }, { status: 413 });
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    const name = z.string().trim().min(2).max(90).safeParse(form?.get("title"));
    if (!(file instanceof File) || !file.size || file.size > mediaLimit || !name.success) {
      return Response.json({ error: "Укажите название и выберите файл до 18 МБ." }, { status: 400 });
    }
    const mime = await getVerifiedMime(file);
    if (!mime) return Response.json({ error: "Поддерживаются JPG, PNG, WebP, MP4 и WebM." }, { status: 400 });
    const id = crypto.randomUUID();
    await env.BUCKET.put(id, file.stream(), { httpMetadata: { contentType: mime } });
    try {
      await db.insert(gallery).values({ id, title: name.data, mime, createdAt: new Date().toISOString() });
    } catch (error) {
      await env.BUCKET.delete(id).catch(() => {});
      throw error;
    }
    return Response.json({ ok: true });
  }

  const parsed = actions.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Проверьте поля формы." }, { status: 400 });
  const data = parsed.data;
  if (data.action === "review") {
    await db.update(reviews).set({ status: data.status }).where(eq(reviews.id, data.id));
  } else {
    if (data.status === "answered" && !data.reply) return Response.json({ error: "Укажите ответ студии." }, { status: 400 });
    await db.update(inquiries).set({ status: data.status, reply: data.reply }).where(eq(inquiries.id, data.id));
  }
  return Response.json({ ok: true });
}
