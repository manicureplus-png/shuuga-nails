"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { requestStates } from "../studio";

type Mode = "review" | "reply" | "upload";

export function AdminForm({ mode, id, status, reply }: { mode: Mode; id?: string; status?: string; reply?: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ text: string; error?: boolean }>();
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (button instanceof HTMLButtonElement && button.name) data.set(button.name, button.value);
    setBusy(true);
    setResult(undefined);
    try {
      const response = await fetch("/api/studio", mode === "upload" ?
        { method: "POST", body: data } :
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(data), action: mode, id }) }
      );
      const payload = await response.json<{ error?: string }>();
      if (!response.ok) throw new Error(payload.error || "Не удалось сохранить. Попробуйте ещё раз.");
      if (mode === "upload") form.reset();
      setResult({ text: mode === "upload" ? "Файл добавлен в галерею." : "Изменения сохранены." });
      router.refresh();
    } catch (error) {
      setResult({ text: error instanceof Error && !(error instanceof SyntaxError) ? error.message : "Не удалось сохранить. Попробуйте ещё раз.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return <form className="studio-form" onSubmit={submit}>
    <fieldset disabled={busy}>
      {mode === "upload" && <>
        <label>Название работы<input name="title" required minLength={2} maxLength={90} /></label>
        <label>Фото или видео<input type="file" name="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required /></label>
        <p className="form-note">JPG, PNG, WebP, MP4 или WebM до 18 МБ.</p>
        <button className="button button-primary" type="submit">{busy ? "Загружаем…" : "Добавить в галерею"}</button>
      </>}
      {mode === "reply" && <>
        <label>Ответ клиенту<textarea name="reply" rows={3} maxLength={1500} defaultValue={reply} /></label>
        <label>Статус<select name="status" defaultValue={status}>{Object.entries(requestStates).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <button className="button button-outline" type="submit">{busy ? "Сохраняем…" : "Сохранить ответ"}</button>
      </>}
      {mode === "review" && <div className="actions-row">
        {status !== "published" && <button className="button button-primary" type="submit" name="status" value="published">Опубликовать</button>}
        {status !== "hidden" && <button className="button button-outline" type="submit" name="status" value="hidden">Скрыть</button>}
      </div>}
    </fieldset>
    {result && <p className={result.error ? "form-error" : "form-success"} role={result.error ? "alert" : "status"}>{result.text}</p>}
  </form>;
}
