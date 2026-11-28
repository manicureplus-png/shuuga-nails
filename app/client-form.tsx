"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Star } from "lucide-react";
import { services } from "./studio";

type Kind = "booking" | "message" | "review";

const submitText: Record<Kind, string> = { booking: "Отправить заявку", message: "Отправить сообщение", review: "Отправить отзыв" };
const successText: Record<Kind, string> = {
  booking: "Заявка отправлена. Ответ студии появится в личном кабинете.",
  message: "Сообщение отправлено. Ответ студии появится в личном кабинете.",
  review: "Ваш отзыв отправлен на модерацию. Спасибо!",
};

export function ContactForm({ name, service, today, signedIn }: { name: string; service?: string; today: string; signedIn: boolean }) {
  const [kind, setKind] = useState<"booking" | "message">("booking");
  return <>
    <div className="form-tabs" role="group" aria-label="Цель обращения">
      <button type="button" aria-pressed={kind === "booking"} onClick={() => setKind("booking")}>Записаться</button>
      <button type="button" aria-pressed={kind === "message"} onClick={() => setKind("message")}>Задать вопрос</button>
    </div>
    <ClientForm key={kind} kind={kind} name={name} service={service} today={today} guest={!signedIn} />
  </>;
}

export function ClientForm({ kind, name, service, today, guest = false }: { kind: Kind; name: string; service?: string; today?: string; guest?: boolean }) {
  const [rating, setRating] = useState(0);
  const [status, setStatus] = useState<{ text: string; error?: boolean }>();
  const [busy, setBusy] = useState(false);
  const id = useRef<string | null>(null);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (kind === "review" && !rating) { setStatus({ text: "Выберите оценку.", error: true }); return; }
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    id.current ??= crypto.randomUUID();
    setBusy(true);
    setStatus(undefined);
    try {
      const response = await fetch("/api/clients", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, id: id.current, kind, rating }),
      });
      const result = await response.json<{ error?: string }>();
      if (!response.ok) throw new Error(result.error || "Не удалось отправить. Попробуйте ещё раз.");
      id.current = null;
      form.reset();
      setRating(0);
      setStatus({ text: guest ? "Отправлено. Студия ответит по указанному контакту." : successText[kind] });
      router.refresh();
    } catch (error) {
      setStatus({ text: error instanceof Error && error.message && !(error instanceof SyntaxError) ? error.message : "Не удалось отправить. Попробуйте ещё раз.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return <form className="studio-form" onSubmit={submit}>
    <fieldset disabled={busy}>
      <div hidden aria-hidden="true"><label>Ваш сайт<input name="website" autoComplete="off" tabIndex={-1} /></label></div>
      <div className={kind !== "review" ? "field-grid" : undefined}>
        <label>{kind === "review" ? "Имя для публикации" : "Ваше имя"}<input name="name" autoComplete="given-name" required minLength={2} maxLength={60} placeholder="Ваше имя" defaultValue={name} /></label>
        {kind !== "review" && <label>Телефон или Telegram<input name="contact" required minLength={5} maxLength={100} placeholder="+7 или @username" /></label>}
      </div>
      {kind === "booking" && <div className="field-grid">
        <label>Услуга<select name="service" required defaultValue={service ?? ""}><option value="" disabled>Выберите услугу</option>{services.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label>Желаемая дата<input name="preferredDate" type="date" min={today} /></label>
      </div>}
      {kind === "review" && <fieldset className="rating"><legend>Ваша оценка</legend><div className="star-options">{[1, 2, 3, 4, 5].map((value) => <label key={value} className={value <= rating ? "star active" : "star"}><input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} aria-label={value + " из 5"} /><Star size={25} aria-hidden="true" /></label>)}</div></fieldset>}
      <label>{kind === "booking" ? "Пожелания" : kind === "review" ? "Ваш отзыв" : "Ваш вопрос"}<textarea name="message" rows={4} minLength={kind === "review" ? 10 : kind === "message" ? 5 : undefined} maxLength={kind === "booking" ? 1000 : kind === "review" ? 1200 : 1500} required={kind !== "booking"} placeholder={kind === "booking" ? "Предпочтения по времени, мастеру или дизайну" : kind === "review" ? "Расскажите, как прошёл визит" : "Чем можем помочь?"} /></label>
      <p className="form-note">{kind === "review" ? "После проверки опубликуем имя, оценку и текст отзыва." : guest ? "Студия ответит по указанному контакту." : kind === "booking" ? "Запись подтверждает администратор." : "Ответ появится в вашем кабинете."}</p>
      <button className="button button-primary" type="submit">{busy ? "Отправляем…" : submitText[kind]}</button>
    </fieldset>
    {status && <p className={status.error ? "form-error" : "form-success"} role={status.error ? "alert" : "status"}>{!status.error && <Check size={18} aria-hidden="true" />}{status.text}</p>}
  </form>;
}
