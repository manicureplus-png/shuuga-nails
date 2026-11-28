import { env } from "cloudflare:workers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { gallery } from "@/db/schema";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!env.BUCKET || !/^[a-f0-9-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const [entry] = await getDb().select({ mime: gallery.mime }).from(gallery).where(eq(gallery.id, id));
  if (!entry) return new Response(null, { status: 404 });
  const object = await env.BUCKET.head(id);
  if (!object) return new Response(null, { status: 404 });

  let offset = 0;
  let end = object.size - 1;
  const range = request.headers.get("Range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + object.size } });
    offset = match[1] ? Number(match[1]) : Math.max(object.size - Number(match[2]), 0);
    if (match[1] && match[2]) end = Math.min(Number(match[2]), end);
    if (offset > end) return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + object.size } });
  }
  const length = end - offset + 1;
  const media = await env.BUCKET.get(id, range ? { range: { offset, length } } : {});
  if (!media) return new Response(null, { status: 404 });
  const headers = new Headers({
    "Content-Type": entry.mime,
    "Content-Length": String(length),
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
    ETag: object.httpEtag,
  });
  if (range) headers.set("Content-Range", "bytes " + offset + "-" + end + "/" + object.size);
  return new Response(media.body, { status: range ? 206 : 200, headers });
}
