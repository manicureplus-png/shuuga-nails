import { CalendarDays, MessageSquare, Send, Star } from "lucide-react";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { inquiries, reviews } from "@/db/schema";
import { chatGPTSignOutPath } from "../chatgpt-auth";
import { getStudioClient, safeAccountReturn, telegramLoginConfiguration, telegramSignInPath } from "../client-auth";
import { SiteHeader } from "../site-header";
import { getStudioAdmin } from "../server-studio";
import { bookingUrl, requestStates, reviewStates } from "../studio";

export const dynamic = "force-dynamic";
export const metadata = { title: "Личный кабинет — SHUUGA NAILS" };

export default async function Account({ searchParams }: { searchParams: Promise<{ next?: string; login?: string }> }) {
  const user = await getStudioClient();
  if (!user) {
    const query = await searchParams;
    const returnTo = safeAccountReturn(query.next);
    const ready = telegramLoginConfiguration();
    return <>
      <SiteHeader signedIn={false} />
      <main className="shell login-page">
        <section className="login-panel" aria-labelledby="login-title">
          <p className="eyebrow">SHUUGA NAILS</p>
          <h1 id="login-title">Личный <em>кабинет</em></h1>
          <p>Здесь собраны ваши обращения, ответы студии и отзывы.</p>
          {query.login === "retry" && ready && <p className="form-error" role="alert">Вход не завершился. Попробуйте ещё раз.</p>}
          {ready ? <a href={telegramSignInPath(returnTo)} target="_top" className="button button-primary"><Send size={18} /> Войти через Telegram</a> :
            <p className="login-note">Вход через Telegram пока недоступен. Записаться или отправить вопрос студии можно без входа.</p>}
          <div className="actions-row"><a href={bookingUrl} className="text-link">Онлайн-запись</a><a href="/#contact" className="text-link">Связаться со студией</a></div>
        </section>
      </main>
    </>;
  }
  const db = getDb();
  const [requests, ownReviews, admin] = await Promise.all([
    db.select().from(inquiries).where(eq(inquiries.userId, user.userId)).orderBy(desc(inquiries.createdAt)).limit(50),
    db.select().from(reviews).where(eq(reviews.userId, user.userId)).orderBy(desc(reviews.createdAt)).limit(50),
    getStudioAdmin(),
  ]);
  return <>
    <SiteHeader signedIn admin={Boolean(admin)} />
    <main className="shell subpage">
      <div className="subpage-heading">
        <div className="section-heading">
          <p className="eyebrow">SHUUGA NAILS</p><h1>Личный <em>кабинет</em></h1>
          {user.name && <p>{"Здравствуйте, " + user.name + "!"}</p>}
        </div>
        {user.method === "telegram" ? <form method="post" action="/auth/logout"><button type="submit" className="button button-outline">Выйти</button></form> :
          <a href={chatGPTSignOutPath("/")} target="_top" className="button button-outline">Выйти</a>}
      </div>
      <div className="account-grid">
        <section className="dashboard-panel" aria-labelledby="my-requests">
          <div className="dashboard-heading"><MessageSquare size={23} /><h2 id="my-requests">Мои обращения</h2></div>
          {requests.length ? requests.map((item) => <article className="dashboard-entry" key={item.id}>
            <div className="entry-head"><h3>{item.kind === "booking" ? item.service : "Вопрос студии"}</h3><span className="status-label">{requestStates[item.status]}</span></div>
            {item.preferredDate && <p className="form-note"><CalendarDays size={16} /> Желаемая дата {item.preferredDate.split("-").reverse().join(".")}</p>}
            {item.message && <p className="preserve-lines">{item.message}</p>}
            {item.reply && <div className="studio-reply"><b>Ответ студии</b><p className="preserve-lines">{item.reply}</p></div>}
          </article>) : <p className="empty-state">Заявки и ответы студии появятся здесь после обращения через сайт.</p>}
          <div className="actions-row"><a className="button button-primary" href="/#contact">Написать студии</a><a className="text-link" href={bookingUrl}>Запись в DIKIDI</a></div>
        </section>
        <section className="dashboard-panel" aria-labelledby="my-reviews">
          <div className="dashboard-heading"><Star size={23} /><h2 id="my-reviews">Мои отзывы</h2></div>
          {ownReviews.length ? ownReviews.map((item) => <article className="dashboard-entry" key={item.id}>
            <div className="entry-head"><h3>{item.rating} из 5</h3><span className="status-label">{reviewStates[item.status]}</span></div>
            <p className="preserve-lines">{item.message}</p>
          </article>) : <p className="empty-state">Ваши отзывы и их статусы появятся здесь.</p>}
          <a className="button button-outline" href="/#reviews">Оставить отзыв</a>
        </section>
      </div>
    </main>
  </>;
}
