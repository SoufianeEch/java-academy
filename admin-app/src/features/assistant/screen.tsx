"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Send, Square } from "lucide-react";
import { toast } from "sonner";
import { ConfirmAction } from "@/components/console/confirm-action";
import { StatusBadge } from "@/components/console/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { act } from "@/core/notify";
import { invalidateQueries } from "@/core/query";
import { extractActions } from "./actions";
import { readEvents } from "./stream";

type Message = { id: number; role: "user" | "assistant"; text: string; tools: string[]; streaming?: boolean; error?: string };

const SUGGESTIONS = [
  "Résume l'état de la plateforme en 5 lignes",
  "Y a-t-il des comptes ou des IP suspects ?",
  "Quelles fonctionnalités échouent le plus ?",
  "Quels sujets de cours sont les moins terminés ?",
];
const KEY_STORAGE = "admin-ai-key";

export default function AssistantScreen() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  // Read once on the client; the key field is hidden on first render, so there is no hydration mismatch.
  const [apiKey, setApiKey] = useState(() => {
    try { return typeof window === "undefined" ? "" : sessionStorage.getItem(KEY_STORAGE) ?? ""; } catch { return ""; }
  });
  const [showKey, setShowKey] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [messages]);

  const patch = (id: number, fn: (m: Message) => Message) => setMessages((all) => all.map((m) => (m.id === id ? fn(m) : m)));

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const userMsg: Message = { id: nextId.current++, role: "user", text: q, tools: [] };
    const botId = nextId.current++;
    const history = messages.filter((m) => !m.error && m.text).slice(-8).map((m) => ({ role: m.role, content: m.text }));
    setMessages((all) => [...all, userMsg, { id: botId, role: "assistant", text: "", tools: [], streaming: true }]);
    setInput("");
    setBusy(true);
    const ctl = new AbortController();
    abort.current = ctl;
    try {
      const res = await fetch("/api/proxy/admin/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q, history, apiKey: apiKey || undefined }),
        signal: ctl.signal,
      });
      if (res.status === 401 && !res.headers.get("content-type")?.includes("json")) { router.replace("/login"); return; }
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        patch(botId, (m) => ({ ...m, streaming: false, error: err.error ?? `Erreur ${res.status}` }));
        return;
      }
      for await (const ev of readEvents(res)) {
        if ("delta" in ev) patch(botId, (m) => ({ ...m, text: m.text + ev.delta }));
        else if ("tool" in ev) patch(botId, (m) => ({ ...m, tools: [...m.tools, ev.tool.label] }));
        else if ("error" in ev) patch(botId, (m) => ({ ...m, error: ev.error }));
      }
      patch(botId, (m) => ({ ...m, streaming: false }));
    } catch (e) {
      const aborted = e instanceof DOMException && e.name === "AbortError";
      patch(botId, (m) => ({ ...m, streaming: false, error: aborted ? undefined : "Connexion interrompue." }));
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  function saveKey(v: string) {
    setApiKey(v);
    try {
      if (v) sessionStorage.setItem(KEY_STORAGE, v);
      else sessionStorage.removeItem(KEY_STORAGE);
    } catch { /* storage unavailable */ }
  }

  return (
    <div className="mx-auto flex h-[calc(100dvh-7rem)] min-h-96 w-full max-w-4xl flex-col gap-3">
      <div className="flex-1 space-y-4 overflow-y-auto rounded-lg border bg-card p-4" aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <p className="max-w-md text-sm text-muted-foreground">Posez une question sur le trafic, les utilisateurs, la sécurité ou les erreurs. L&apos;assistant lit les données en direct ; il ne modifie rien sans votre confirmation.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => <Button key={s} variant="outline" size="sm" onClick={() => void send(s)}>{s}</Button>)}
            </div>
          </div>
        ) : messages.map((m) => <Bubble key={m.id} m={m} />)}
        <div ref={end} />
      </div>

      {showKey ? (
        <div className="flex items-center gap-2">
          <Input type="password" autoComplete="off" placeholder="Clé Groq personnelle (facultative, gardée le temps de la session)" aria-label="Clé Groq" value={apiKey} onChange={(e) => saveKey(e.target.value)} className="font-mono text-xs" />
        </div>
      ) : null}
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(input); } }}
          placeholder="Votre question…"
          aria-label="Votre question"
          rows={2}
          className="min-h-0 resize-none"
        />
        <Button type="button" variant="ghost" size="icon" aria-label="Clé Groq personnelle" aria-pressed={showKey} onClick={() => setShowKey((v) => !v)}><KeyRound /></Button>
        {busy ? (
          <Button type="button" variant="outline" onClick={() => abort.current?.abort()}><Square data-icon="inline-start" /> Arrêter</Button>
        ) : (
          <Button type="submit" disabled={!input.trim()}><Send data-icon="inline-start" /> Envoyer</Button>
        )}
      </form>
    </div>
  );
}

function Bubble({ m }: { m: Message }) {
  if (m.role === "user") {
    return <div className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">{m.text}</div>;
  }
  const { clean, actions } = extractActions(m.text);
  return (
    <div className="max-w-[92%] space-y-2 text-sm">
      {m.tools.length ? <div className="flex flex-wrap gap-1">{m.tools.map((t, i) => <StatusBadge key={i} tone="info">{t}</StatusBadge>)}</div> : null}
      {clean ? <RichText text={clean} /> : m.streaming ? <p className="text-muted-foreground">Analyse en cours…</p> : null}
      {m.error ? <p role="alert" className="text-destructive">{m.error}</p> : null}
      {!m.streaming && actions.length ? (
        <div className="space-y-1.5 border-t pt-2">
          <div className="text-xs text-muted-foreground">Actions proposées (à confirmer)</div>
          <div className="flex flex-wrap gap-2">
            {actions.map((a) => (
              <ConfirmAction
                key={a.tag}
                destructive={a.destructive}
                trigger={<Button variant={a.destructive ? "destructive" : "outline"} size="sm">{a.label}</Button>}
                title="Exécuter cette action ?"
                description={`${a.label}. Proposée par l'assistant, enregistrée dans le journal d'audit.`}
                confirmLabel="Exécuter"
                onConfirm={async () => { if (await act(a.run, "Action exécutée")) invalidateQueries(""); else toast.message("L'action n'a pas été appliquée."); }}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Minimal, safe rendering: paragraphs, bullet lists, **bold** and `code`. Never uses innerHTML. */
function RichText({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
          return <ul key={i} className="list-disc space-y-0.5 pl-5">{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*]\s+/, ""))}</li>)}</ul>;
        }
        return <p key={i} className="whitespace-pre-wrap">{inline(block)}</p>;
      })}
    </div>
  );
}

function inline(s: string): React.ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="rounded bg-muted px-1 font-mono text-xs">{part.slice(1, -1)}</code>;
    return part;
  });
}
