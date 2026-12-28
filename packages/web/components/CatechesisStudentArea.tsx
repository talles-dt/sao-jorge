"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import MarkdownBody from "./MarkdownBody";

type Meeting = { id: string; module_version_id: string; meeting_number: number; starts_at: string; title: string;
  live_available: number; recording_available: number; recording_published_at: string | null; recording_expires_at: string | null };
type Lesson = { title: string; summary: string; homily: string };
export default function CatechesisStudentArea() {
  const params = useSearchParams();
  const token = params.get("token");
  const verification = useRef<{ token: string; result: Promise<{ ok: boolean; error?: string }> } | null>(null);
  const [email, setEmail] = useState(""), [message, setMessage] = useState("");
  const [meetings, setMeetings] = useState<Meeting[]>([]), [video, setVideo] = useState("");
  const [lesson, setLesson] = useState<Lesson | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (token) {
          if (verification.current?.token !== token) {
            const result = fetch("/api/catechesis-platform/auth/verify", { method: "POST", credentials: "include",
              headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) })
              .then(async r => ({ ok: r.ok, ...(await r.json()) }));
            verification.current = { token, result };
          }
          const result = await verification.current.result;
          if (!result.ok) { if (active) setMessage(result.error ?? "Link inválido."); return; }
          history.replaceState(null, "", "/catequeses/area/");
        }
        const response = await fetch("/api/catechesis-platform/me", { credentials: "include" });
        if (response.ok && active) { const data = await response.json(); setMeetings(data.meetings ?? []); setMessage(""); }
      } catch { if (active) setMessage("Não foi possível carregar a área agora."); }
    }
    void load();
    return () => { active = false; };
  }, [token]);
  async function requestLink(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await fetch("/api/catechesis-platform/auth/request", { method: "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const d = await r.json(); setMessage(d.message ?? d.error ?? "Verifique seu e-mail.");
    } catch { setMessage("Não foi possível solicitar o link."); }
  }
  async function openResource(path: string, kind: "lesson" | "live" | "recording") {
    try {
      const r = await fetch("/api/catechesis-platform/" + path, { credentials: "include" });
      const d = await r.json();
      if (!r.ok) { setMessage(d.error ?? "Acesso indisponível."); return; }
      setMessage("");
      if (kind === "lesson") { setLesson(d.lesson); setVideo(""); }
      else if (kind === "live") window.location.assign(d.url);
      else { setVideo(d.iframe_url); setLesson(null); }
    } catch { setMessage("Não foi possível carregar o recurso."); }
  }
  return <>
    <h1 className="text-3xl font-display text-lit-gold">Área da Catequese</h1>
    {meetings.length === 0 ? <form onSubmit={requestLink} className="card-liturgical mt-6">
      <p>Receba um link no e-mail aprovado pela equipe.</p>
      <input aria-label="E-mail" required type="email" className="mt-4 w-full rounded bg-stone-700 p-3" value={email} onChange={e=>setEmail(e.target.value)}/>
      <button className="mt-3 rounded bg-lit-gold px-5 py-3 font-semibold text-lit-bg">Enviar link</button>
    </form> : <div className="mt-6 space-y-4">{meetings.map(m=><article key={m.id} className="card-liturgical">
      <h2 className="font-display text-xl">{m.meeting_number}. {m.title}</h2>
      <p className="mt-2 text-sm text-stone-400">{new Date(m.starts_at).toLocaleString("pt-BR")}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button onClick={()=>openResource(`lessons/${m.module_version_id}/${m.meeting_number}`, "lesson")} className="rounded border border-lit-gold px-4 py-2">Ler síntese e homilia</button>
        {m.live_available ? <button onClick={()=>openResource(`meetings/${m.id}/live`, "live")} className="rounded bg-lit-gold px-4 py-2 text-lit-bg">Entrar ao vivo</button> : null}
        {m.recording_available ? <button onClick={()=>openResource(`meetings/${m.id}/recording`, "recording")} className="rounded border border-lit-gold px-4 py-2">Assistir gravação</button> : null}
      </div>
      {m.recording_published_at && m.recording_expires_at && <p className="mt-3 text-xs text-stone-400">Prazo da gravação: {new Date(m.recording_expires_at).toLocaleString("pt-BR")}.</p>}
    </article>)}</div>}
    {message && <p role="status" className="mt-4">{message}</p>}
    {lesson && <section className="card-liturgical mt-6"><h2 className="text-2xl text-lit-gold">{lesson.title}</h2>
      <MarkdownBody body={lesson.summary}/><h3 className="text-xl text-lit-gold">Homilia vinculada</h3><MarkdownBody body={lesson.homily}/></section>}
    {video && <div className="mt-8 aspect-video"><iframe title="Gravação" src={video} className="h-full w-full" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen/></div>}
  </>;
}
