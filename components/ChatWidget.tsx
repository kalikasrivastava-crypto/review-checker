"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ChatTurn } from "@/lib/chat";

const HELLO: ChatTurn = { role: "bot", text: "Hi! Ask me anything about this page." };
const HELLO_GUEST: ChatTurn = { role: "bot", text: "Hi! Ask me about opening hours, contact details or how to leave feedback." };

/** A chat bubble in the corner of every page. On a guest page (/r/<slug>) it knows that restaurant's hours and contact details. */
export default function ChatWidget() {
  const pathname = usePathname();
  const slug = pathname.match(/^\/r\/([^/]+)/)?.[1] ?? "";
  const [open, setOpen] = useState(false);
  // The conversation belongs to the page it started on: a different restaurant page starts fresh.
  const [chat, setChat] = useState<{ slug: string; turns: ChatTurn[] }>({ slug: "", turns: [] });
  const turns = chat.slug === slug ? chat.turns : [];
  const setTurns = (t: ChatTurn[]) => setChat({ slug, turns: t });
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [chat, busy, open]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    const next: ChatTurn[] = [...turns, { role: "user", text: q }];
    setTurns(next);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, messages: next }),
      });
      const data = await res.json().catch(() => null);
      const reply = data?.ok ? String(data.reply) : String(data?.error ?? "Something went wrong. Try again.");
      setTurns([...next, { role: "bot", text: reply }]);
    } catch {
      setTurns([...next, { role: "bot", text: "I couldn't connect. Check your internet and try again." }]);
    } finally {
      setBusy(false);
    }
  }

  const shown = [slug ? HELLO_GUEST : HELLO, ...turns];

  return (
    <div className="chat">
      {open && (
        <section className="chat__panel" role="dialog" aria-label="Chat">
          <header className="chat__head">
            <strong>Ask DineTrust</strong>
            <button type="button" className="chat__close" onClick={() => setOpen(false)} aria-label="Close chat">
              ×
            </button>
          </header>
          <div className="chat__log" role="log" aria-live="polite">
            {shown.map((t, i) => (
              <p key={i} className={`chat__msg chat__msg--${t.role}`}>
                {t.text}
              </p>
            ))}
            {busy && <p className="chat__msg chat__msg--bot chat__msg--wait">Typing…</p>}
            <div ref={endRef} />
          </div>
          <form className="chat__form" onSubmit={send}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={500}
              placeholder="Type your question"
              aria-label="Your question"
              autoComplete="off"
            />
            <button type="submit" disabled={busy || !text.trim()}>
              Send
            </button>
          </form>
        </section>
      )}
      <button type="button" className="chat__fab" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Close chat" : "Open chat"}>
        {open ? "×" : "Chat"}
      </button>
    </div>
  );
}
