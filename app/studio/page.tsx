import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { ImagePlus, MessageSquare, Star } from "lucide-react";
import { getDb } from "@/db";
import { gallery, inquiries, reviews } from "@/db/schema";
import { SiteHeader } from "../site-header";
import { requireChatGPTUser } from "../chatgpt-auth";
import { isStudioAdmin } from "../server-studio";
import { requestStates, reviewStates } from "../studio";
import { AdminForm } from "./admin-forms";

export const dynamic = "force-dynamic";
export const metadata = { title: "Панель студии — SHUUGA NAILS" };

export default async function Studio() {
  if (!isStudioAdmin(await requireChatGPTUser("/studio"))) redirect("/");
  const db = getDb();
  const [requests, allReviews, media] = await Promise.all([
    db.select().from(inquiries).orderBy(desc(inquiries.createdAt)).limit(100),
    db.select().from(reviews).orderBy(desc(reviews.createdAt)).limit(100),
    db.select().from(gallery).orderBy(desc(gallery.createdAt)).limit(60),
  ]);

  return <>
    <SiteHeader signedIn />
    <main className="shell subpage">
      <div className="subpage-heading"><div className="section-heading"><p className="eyebrow">SHUUGA NAILS</p><h1>Панель <em>студии</em></h1></div><a className="button button-outline" href="/account">Личный кабинет</a></div>
      <div className="account-grid admin-grid">
        <section className="dashboard-panel"><div className="dashboard-heading"><MessageSquare size={23} /><h2>Обращения</h2></div>
          {requests.length ? requests.map((item) => <article className="dashboard-entry" key={item.id}>
            <div className="entry-head"><h3>{item.kind === "booking" ? item.service : "Вопрос студии"}</h3><span className="status-label">{requestStates[item.status]}</span></div>
            <p><b>{item.name}</b> · {item.contact}</p>
            {item.preferredDate && <p>Желаемая дата {item.preferredDate.split("-").reverse().join(".")}</p>}
            {item.message && <p className="preserve-lines">{item.message}</p>}
            {!item.userId && <p className="form-note">Ответьте гостю по указанному контакту.</p>}
            <AdminForm key={item.status + item.reply} mode="reply" id={item.id} status={item.status} reply={item.reply} />
          </article>) : <p className="empty-state">Обращений пока нет.</p>}
        </section>
        <div className="admin-side">
          <section className="dashboard-panel"><div className="dashboard-heading"><Star size={23} /><h2>Отзывы</h2></div>
            {allReviews.length ? allReviews.map((item) => <article className="dashboard-entry" key={item.id}>
              <div className="entry-head"><h3>{item.name} · {item.rating} из 5</h3><span className="status-label">{reviewStates[item.status]}</span></div>
              <p className="preserve-lines">{item.message}</p>
              <AdminForm mode="review" id={item.id} status={item.status} />
            </article>) : <p className="empty-state">Отзывов пока нет.</p>}
          </section>
          <section className="dashboard-panel"><div className="dashboard-heading"><ImagePlus size={23} /><h2>Фото и видео</h2></div>
            <AdminForm mode="upload" />
            {media.length > 0 && <ul className="uploaded-list">{media.map((item) => <li key={item.id}><a className="text-link" href={"/media/" + item.id}>{item.title}</a></li>)}</ul>}
          </section>
        </div>
      </div>
    </main>
  </>;
}
