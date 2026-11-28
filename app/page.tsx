import { CalendarDays, Heart, MapPin, Paintbrush, Send, Sparkles, Star } from "lucide-react";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { gallery, reviews } from "@/db/schema";
import { Brand, SiteHeader } from "./site-header";
import { clientAccountPath, getStudioClient, telegramLoginConfiguration } from "./client-auth";
import { ClientForm, ContactForm } from "./client-form";
import { GalleryView, type MediaCard } from "./gallery-view";
import { getStudioAdmin, moscowToday, telegramLink } from "./server-studio";
import { bookingUrl, galleryExamples, mapUrl, services, studioAddress } from "./studio";

export const dynamic = "force-dynamic";

const serviceIcons = [Sparkles, Heart, Paintbrush];

export default async function Home({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const db = getDb();
  const [user, admin, publicReviews, uploads, params] = await Promise.all([
    getStudioClient(),
    getStudioAdmin(),
    db.select({ id: reviews.id, name: reviews.name, rating: reviews.rating, message: reviews.message }).from(reviews).where(eq(reviews.status, "published")).orderBy(desc(reviews.createdAt)).limit(12),
    db.select().from(gallery).orderBy(desc(gallery.createdAt)).limit(60),
    searchParams,
  ]);
  const service = services.find((item) => item.id === params.service)?.id;
  const clientName = user?.name.split(" ")[0] ?? "";
  const telegram = telegramLink();
  const loginReady = Boolean(telegramLoginConfiguration());
  const works: MediaCard[] = [
    ...uploads.map((entry) => ({
      id: entry.id, title: entry.title, src: "/media/" + entry.id,
      category: entry.mime.startsWith("video/") ? "Видео" : "Фото", video: entry.mime.startsWith("video/"),
    })),
    ...galleryExamples.map((entry) => ({ ...entry, src: "/media/vera-" + entry.id + ".jpg" })),
  ];
  const film = { id: "showreel", title: "Работы Веры в видео", src: "/media/vera-showreel.mp4", category: "Видео", video: true, poster: "/media/vera-5827.jpg" };

  return <>
    <SiteHeader signedIn={Boolean(user)} admin={Boolean(admin)} />
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-image"><img src="/media/cherry-editorial.jpg" alt="Вишнёвый маникюр на розовом атласе" fetchPriority="high" width="1536" height="1024" /></div>
        <div className="shell hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Неил-студия в Путилково</p>
            <h1 id="hero-title">Маникюр<br /><em>под настроение.</em></h1>
            <p className="hero-intro">От молочного нюда до глубокого вишнёвого. Маникюр, педикюр и дизайн в SHUUGA NAILS.</p>
            <div className="hero-actions">
              <a href={bookingUrl} className="button button-primary"><CalendarDays size={19} strokeWidth={1.65} /> Выбрать время</a>
              <a href="#gallery" className="text-link hero-secondary">Смотреть работы</a>
            </div>
          </div>
        </div>
      </section>

      <section className="shell section gallery-section" id="gallery" aria-labelledby="gallery-title">
        <div className="section-heading split-heading">
          <div><p className="eyebrow">Галерея</p><h2 id="gallery-title">Идеи для <em>маникюра</em></h2></div>
          <p>Работы Веры крупным планом. Откройте фото или видео и сохраните понравившийся дизайн.</p>
        </div>
        <GalleryView works={works} film={film} />
      </section>

      <section className="section services-section" id="services" aria-labelledby="services-title">
        <div className="shell services-layout">
          <div className="section-heading">
            <p className="eyebrow">Услуги студии</p>
            <h2 id="services-title">Руки <em>и ноги</em></h2>
            <p>Стоимость и свободное время смотрите при записи в DIKIDI.</p>
            <a href={bookingUrl} className="text-link">Открыть онлайн-запись</a>
          </div>
          <div className="service-grid">
            {services.map((item, index) => {
              const Icon = serviceIcons[index];
              return <article className="service-card" key={item.id}>
                <div className="service-icon"><Icon size={24} strokeWidth={1.5} aria-hidden="true" /></div>
                <div className="service-description"><h3>{item.name}</h3><p>{item.text}</p><span>{item.detail}</span></div>
                <a href={"/?service=" + item.id + "#contact"} className="button button-outline">Оставить заявку<span className="visually-hidden"> на услугу {item.name}</span></a>
              </article>;
            })}
          </div>
        </div>
      </section>

      <section className="team-band" aria-labelledby="team-title">
        <div className="shell team-layout">
          <div className="section-heading"><p className="eyebrow">Команда</p><h2 id="team-title">Ваши <em>мастера</em></h2></div>
          <article><h3>Любовь</h3><strong>Основатель студии</strong><p>Маникюр, SMART-педикюр и фруктовый уход.</p></article>
          <article><h3>Вера</h3><strong>Мастер студии</strong><p>Маникюр, наращивание и дизайн, в том числе объёмный.</p></article>
        </div>
      </section>

      <section className="shell section reviews-section" id="reviews" aria-labelledby="reviews-title">
        <div className="section-heading">
          <p className="eyebrow">Отзывы</p>
          <h2 id="reviews-title">После <em>визита</em></h2>
          <p>Поделитесь впечатлениями о визите в студию.</p>
        </div>
        {publicReviews.length ? <div className="review-grid">{publicReviews.map((review) => <article className="review-card" key={review.id}>
          <div className="review-stars" aria-label={"Оценка " + review.rating + " из 5"}>{Array.from({ length: review.rating }, (_, i) => <Star key={i} size={17} fill="currentColor" aria-hidden="true" />)}</div>
          <p>{review.message}</p><b>{review.name}</b>
        </article>)}</div> : <p className="empty-state">Здесь появятся отзывы клиентов.</p>}
        {user ? <details className="review-details"><summary className="button button-outline">Оставить отзыв</summary><div className="review-form"><ClientForm kind="review" name={clientName} /></div></details> :
          loginReady ? <a className="button button-outline" href={clientAccountPath("/#reviews")}>Войти через Telegram и оставить отзыв</a> : null}
      </section>

      <section className="section contact-section" id="contact" aria-labelledby="contact-title">
        <div className="shell contact-grid">
          <div className="section-heading">
            <p className="eyebrow">Контакты</p>
            <h2 id="contact-title">Увидимся <em>в студии.</em></h2>
            <p>Запишитесь онлайн или напишите нам, если хотите уточнить детали.</p>
            <div className="contact-links">
              <a href={mapUrl}><MapPin size={21} /> {studioAddress}</a>
              <a href={bookingUrl}><CalendarDays size={21} /> Онлайн-запись в DIKIDI</a>
              {telegram && <a href={telegram}><Send size={21} /> Написать в Telegram</a>}
            </div>
          </div>
          <div className="contact-panel">
            <h3>Напишите нам</h3>
            <ContactForm key={service ?? ""} name={clientName} signedIn={Boolean(user)} service={service} today={moscowToday()} />
          </div>
        </div>
      </section>
    </main>
    <footer className="site-footer">
      <div className="shell footer-row">
        <Brand footer />
        <p>Студия маникюра и педикюра · Путилково</p>
        <a href={admin ? "/studio" : "/account"}>{admin ? "Панель студии" : "Личный кабинет"}</a>
      </div>
    </footer>
  </>;
}

