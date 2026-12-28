"use client";
import { useState } from "react";
import MarkdownBody from "./MarkdownBody";

const versions = [["basic-v1", "Básico"], ["intermediate-v1", "Intermediário"], ["advanced-v1", "Avançado"]];
type Lesson = { title: string; teacher: string };
export default function CatechesisTeacherLibrary() {
  const [version, setVersion] = useState("basic-v1"), [number, setNumber] = useState(1);
  const [lesson, setLesson] = useState<Lesson | null>(null), [message, setMessage] = useState("");
  async function load() {
    setLesson(null);
    try {
      const r = await fetch(`/api/admin/catechesis-platform/lessons/${version}/${number}`, { credentials: "include" });
      if (!r.ok) { setMessage("Acesso à equipe necessário ou aula indisponível."); return; }
      setLesson((await r.json()).lesson); setMessage("");
    } catch { setMessage("Não foi possível carregar a aula."); }
  }
  return <section className="mt-8 rounded-lg border border-stone-700 p-5">
    <h2 className="text-2xl font-display text-lit-gold">Manual do catequista</h2>
    <div className="mt-4 flex flex-wrap gap-3">
      <select aria-label="Módulo" className="rounded bg-stone-800 p-3" value={version} onChange={e=>{setVersion(e.target.value);setLesson(null);}}>
        {versions.map(([id,label])=><option key={id} value={id}>{label}</option>)}
      </select>
      <select aria-label="Encontro" className="rounded bg-stone-800 p-3" value={number} onChange={e=>{setNumber(Number(e.target.value));setLesson(null);}}>
        {Array.from({length:8}, (_,i)=><option key={i} value={i+1}>Encontro {i+1}</option>)}
      </select>
      <button onClick={load} className="rounded bg-lit-gold px-4 text-lit-bg">Abrir roteiro completo</button>
    </div>
    {message && <p role="status">{message}</p>}
    {lesson && <article className="mt-6"><h3 className="text-2xl text-lit-gold">{lesson.title}</h3><MarkdownBody body={lesson.teacher}/></article>}
  </section>;
}
