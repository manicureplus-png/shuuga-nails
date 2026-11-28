import { Sparkle, UserRound } from "lucide-react";

export function Brand({ footer = false }: { footer?: boolean }) {
  return <a href="/" className={"wordmark" + (footer ? " wordmark-footer" : "")} aria-label="SHUUGA NAILS, главная">
    <Sparkle size={18} strokeWidth={1.45} aria-hidden="true" />
    <span>SHUUGA <b>NAILS</b></span>
  </a>;
}

export function SiteHeader({ signedIn, admin }: { signedIn: boolean; admin?: boolean }) {
  return <header className="site-header">
    <div className="shell header-row">
      <Brand />
      <nav aria-label="Основная навигация">
        <a href="/#services">Услуги</a>
        <a href="/#gallery">Галерея</a>
        <a href="/#reviews">Отзывы</a>
        <a href="/#contact">Контакты</a>
      </nav>
      <a className="account-link" href={admin ? "/studio" : "/account"}>
        <UserRound size={17} strokeWidth={1.65} aria-hidden="true" />
        <span>{admin ? "Панель студии" : signedIn ? "Мой кабинет" : "Личный кабинет"}</span>
      </a>
    </div>
  </header>;
}
