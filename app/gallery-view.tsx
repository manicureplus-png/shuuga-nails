"use client";

import { useRef, useState } from "react";
import { Play, X } from "lucide-react";

export type MediaCard = { id: string; title: string; src: string; category: string; video?: boolean; poster?: string };

export function GalleryView({ works, film }: { works: MediaCard[]; film: MediaCard }) {
  const [filter, setFilter] = useState("Все работы");
  const [expanded, setExpanded] = useState(false);
  const [current, setCurrent] = useState<MediaCard | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const filters = ["Все работы", "Покрытие", "Дизайн", "Длина", "Видео"];
  const filtered = filter === "Все работы" ? works : filter === "Видео" ? [film, ...works.filter((work) => work.video)] : works.filter((work) => work.category === filter);
  const shown = expanded ? filtered : filtered.slice(0, 3);

  function view(item: MediaCard) {
    setCurrent(item);
    dialog.current?.showModal();
  }

  return <>
    <div className="gallery-filters" role="group" aria-label="Фильтр работ">
      {filters.map((name) => <button key={name} type="button" aria-pressed={filter === name} onClick={() => { setFilter(name); setExpanded(false); }}>{name}</button>)}
    </div>
    <div className={filter === "Все работы" && !expanded ? "gallery-grid gallery-featured" : "gallery-grid"}>
      {shown.map((work) => <button className="work-card" type="button" key={work.id} onClick={() => view(work)}>
        <span className="work-image">
          {work.video ? work.poster ? <img src={work.poster} alt="" loading="lazy" /> : <video src={work.src} muted playsInline preload="metadata" aria-hidden="true" /> : <img src={work.src} alt="" loading="lazy" />}
          {work.video && <span className="play"><Play fill="currentColor" size={19} /></span>}
        </span>
        <span className="work-caption"><b>{work.title}</b><small>{work.category}</small></span>
      </button>)}
    </div>
    {filtered.length > 3 && <div className="gallery-more"><button type="button" className="button button-outline" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Свернуть галерею" : "Смотреть все работы"}</button></div>}
    {filter !== "Видео" && <button className="film" type="button" onClick={() => view(film)}>
      <img src={film.poster} alt="" loading="lazy" />
      <span className="film-content"><span className="play"><Play fill="currentColor" size={19} /></span><span><strong>Работы Веры в видео</strong><small>Подборка из фотографий · 10 секунд</small></span></span>
    </button>}
    <dialog ref={dialog} className="media-dialog" aria-label={current?.title ?? "Просмотр работы"} onClose={() => setCurrent(null)} onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      {current && <div className="dialog-panel">
        <button className="close-dialog" type="button" autoFocus aria-label="Закрыть" onClick={() => dialog.current?.close()}><X size={21} /></button>
        {current.video ? <video src={current.src} poster={current.poster} controls autoPlay playsInline aria-label={current.title} /> : <img src={current.src} alt={current.title} />}
        <p>{current.title}</p>
      </div>}
    </dialog>
  </>;
}
