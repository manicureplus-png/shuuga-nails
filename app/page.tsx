import { CalendarDays, Heart, MapPin, Paintbrush, Send, Sparkles, Star } from "lucide-react";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { gallery, reviews } from "@/db/schema";
import { chatGPTSignInPath, getChatGPTUser } from "./chatgpt-auth";
import { Brand, SiteHeader } from "./site-header";
import { ClientForm, ContactForm } from "./client-form";
import { GalleryView, type MediaCard } from "./gallery-view";
import { isStudioAdmin, moscowToday, telegramLink } from "./server-studio";
import { bookingUrl, galleryExamples, mapUrl, services } from "./studio";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const db = getDb();
  const [user, publicReviews, uploads, params] = await Promise.all([
    getChatGPTUser(),
    db.select({ id: reviews.id, name: reviews.name, rating: reviews.rating, message: reviews.message }).from(reviews).where(eq(reviews.status, "published")).orderBy(desc(reviews.createdAt)).limit(12),
    db.select().from(gallery).orderBy(desc(gallery.createdAt)).limit(60),
    searchParams,
  ]);
  const service = services.find((item) => item.id === params.service)?.id;
  const clientName = user?.fullName?.split(" ")[0] ?? "";
  const telegram = telegramLink();
  const works: MediaCard[] = [
    ...uploads.map((entry) => ({
      id: entry.id, title: entry.title, src: "/media/" + entry.id,
      category: entry.mime.startsWith("video/") ? "Видео" : "Фото", video: entry.mime.startsWith("video/"),
    })),
    ...galleryExamples.map((entry) => ({ ...entry, src: "/media/vera-" + entry.id + ".jpg" })),
  ];
  const film = { id: "showreel", title: "Работы Веры в видео", src: "/media/vera-showreel.mp4", category: "Видео", video: true, poster: "/media/vera-5827.jpg" };
  const serviceIcons = [Sparkles, Heart, Paintbrush];

  return <>
    <SiteHeader signedIn={Boolean(user)} admin={isStudioAdmin(user)} />
    <main>
      <section className="hero shell" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><span /> Студия маникюра в Путилково</p>
          <h1 id="hero-title">Маникюр<br /> <em>с характером</em></h1>
          <p className="hero-intro">Молочные оттенки, выразительный френч и дизайн по вашей идее. Делаем маникюр и педикюр в SHUUGA NAILS.</p>
          <div className="hero-actions">
            <a href={bookingUrl} className="button button-primary"><CalendarDays size={18} strokeWidth={1.7} /> Записаться онлайн</a>
            <a href="#gallery" className="button button-outline">Смотреть работы</a>
          </div>
          <a className="hero-address" href={mapUrl}><MapPin size={16} strokeWidth={1.7} /> Путилково, ул. Тамаровича, 1</a>
        </div>
        <figure className="hero-visual">
          <img src="/media/hero.jpg" alt="Молочно-розовый маникюр на фоне мягкого шёлка" fetchPriority="high" width="1536" height="1024" />
        </figure>
      </section>

      <section className="section services-section" id="services" aria-labelledby="services-title">
        <div className="shell">
          <div className="section-heading centered">
            <p className="eyebrow">Услуги студии</p>
            <h2 id="services-title">От маникюра <em>до педикюра</em></h2>
            <p>Выберите процедуру и мастера. Стоимость и свободные часы есть в DIKIDI.</p>
          </div>
          <div className="service-grid">
            {services.map((item, index) => {
              const Icon = serviceIcons[index];
              return <article className="service-card" key={item.id}>
                <div className="service-icon"><Icon size={23} strokeWidth={1.45} aria-hidden="true" /></div>
                <h3>{item.name}</h3>
                <p>{item.text}</p>
                <div className="service-card-end"><span>{item.detail}</span><a href={"/?service=" + item.id + "#contact"} className="text-link">Выбрать<span className="visually-hidden"> услугу {item.name}</span></a></div>
              </article>;
            })}
          </div>
        </div>
      </section>

      <section className="shell section gallery-section" id="gallery" aria-labelledby="gallery-title">
        <div className="section-heading">
          <p className="eyebrow">Галерея</p>
          <h2 id="gallery-title">Работы <em>студии</em></h2>
          <p>Посмотрите работы Веры и выберите идею для следующего визита.</p>
        </div>
        <GalleryView works={works} film={film} />
      </section>

      <section className="team-band" aria-labelledby="team-title">
        <div className="shell team-layout">
          <div className="section-heading">
            <p className="eyebrow">Команда</p>
            <h2 id="team-title">Знакомьтесь, <em>это мы</em></h2>
          </div>
          <article><h3>Любовь</h3><strong>Основатель студии</strong><p>Маникюр, SMART-педикюр и фруктовый педикюр.</p></article>
          <article><h3>Вера</h3><strong>Мастер студии</strong><p>Маникюр, наращивание, необычные дизайны и 3D-детали.</p></article>
        </div>
      </section>

      <section className="shell section reviews-section" id="reviews" aria-labelledby="reviews-title">
        <div className="section-heading">
          <p className="eyebrow">Отзывы</p>
          <h2 id="reviews-title">После <em>визита</em></h2>
          <p>Расскажите, как прошёл ваш визит в SHUUGA NAILS.</p>
        </div>
        {publicReviews.length ? <div className="review-grid">{publicReviews.map((review) => <article className="review-card" key={review.id}>
          <div className="review-stars" aria-label={"Оценка " + review.rating + " из 5"}>{Array.from({ length: review.rating }, (_, i) => <Star key={i} size={17} fill="currentColor" aria-hidden="true" />)}</div>
          <p>{review.message}</p><b>{review.name}</b>
        </article>)}</div> : <p className="empty-state">Здесь появятся отзывы клиентов. Вы можете оставить первый.</p>}
        {user ? <details className="review-details"><summary className="button button-outline">Оставить отзыв</summary><div className="review-form"><ClientForm kind="review" name={clientName} /></div></details> : <a className="button button-outline" target="_top" href={chatGPTSignInPath("/#reviews")}>Войти и оставить отзыв</a>}
      </section>

      <section className="section contact-section" id="contact" aria-labelledby="contact-title">
        <div className="shell contact-grid">
          <div className="section-heading">
            <p className="eyebrow">Связаться со студией</p>
            <h2 id="contact-title">До встречи <em>в SHUUGA</em></h2>
            <p>Оставьте заявку или задайте вопрос. Для выбора свободного времени открыта онлайн-запись в DIKIDI.</p>
            <div className="contact-links">
              <a href={mapUrl}><MapPin size={20} /> Путилково, ул. Тамаровича, 1</a>
              <a href={bookingUrl}><CalendarDays size={20} /> Онлайн-запись в DIKIDI</a>
              {telegram && <a href={telegram}><Send size={20} /> Написать в Telegram</a>}
            </div>
          </div>
          <div className="contact-panel">
            {user ? <ContactForm key={service ?? ""} name={clientName} service={service} today={moscowToday()} /> : <>
              <h3>Заявка или вопрос</h3>
              <p>Войдите, чтобы написать студии и увидеть ответ в личном кабинете.</p>
              <a target="_top" className="button button-primary" href={chatGPTSignInPath(service ? "/?service=" + service + "#contact" : "/#contact")}>Войти через ChatGPT</a>
            </>}
          </div>
        </div>
      </section>
    </main>
    <footer className="site-footer">
      <div className="shell footer-row">
        <Brand footer />
        <p>Студия маникюра и педикюра · Путилково</p>
        <a href={isStudioAdmin(user) ? "/studio" : "/account"}>{isStudioAdmin(user) ? "Панель студии" : "Личный кабинет"}</a>
      </div>
    </footer>
  </>;
}

