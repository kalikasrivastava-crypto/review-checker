"use client";

import { useEffect, useRef, useState } from "react";
import { CHAT_LIMITS, GREETING, SUGGESTIONS, type ChatTurn } from "@/lib/chat";

/** A small help bubble for the public pages. It posts the last few turns to /api/chat. */
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns, busy, open]);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  async function send(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const next: ChatTurn[] = [...turns, { role: "user", text: q }];
    setTurns(next);
    setText("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
        signal: AbortSignal.timeout(20_000),
      });
      const j = (await res.json().catch(() => null)) as { ok?: boolean; answer?: string; error?: string } | null;
      const answer = j?.ok && j.answer ? j.answer : (j?.error ?? "Something went wrong. Please try again.");
      setTurns([...next, { role: "bot", text: answer }]);
    } catch {
      setTurns([...next, { role: "bot", text: "We couldn't reach the server. Check your connection and try again." }]);
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }

  return (
    <div className="chat" onKeyDown={(e) => e.key === "Escape" && open && setOpen(false)}>
      {open && (
        <section className="chat__panel card" aria-label="Ask DineTrust">
          <header className="chat__head">
            <strong>Ask DineTrust</strong>
            <button type="button" className="chat__close" onClick={() => setOpen(false)} aria-label="Close chat">
              ×
            </button>
          </header>
          <div className="chat__log" ref={log} role="log" aria-live="polite">
            <p className="chat__msg chat__msg--bot">{GREETING}</p>
            {turns.map((t, i) => (
              <p key={i} className={`chat__msg chat__msg--${t.role}`}>
                {t.text}
              </p>
            ))}
            {busy && (
              <p className="chat__msg chat__msg--bot chat__typing" aria-label="Typing">
                <span />
                <span />
                <span />
              </p>
            )}
            {turns.length === 0 && (
              <div className="chat__chips">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="button button--secondary button--sm" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          <form
            className="chat__form"
            onSubmit={(e) => {
              e.preventDefault();
              send(text);
            }}
          >
            <input
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={CHAT_LIMITS.message}
              placeholder="Type your question"
              aria-label="Your question"
              autoComplete="off"
            />
            <button type="submit" className="button button--primary button--sm" disabled={busy || !text.trim()}>
              Send
            </button>
          </form>
        </section>
      )}
      <button type="button" className="chat__toggle button button--primary" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
        </svg>
        {open ? "Close" : "Ask a question"}
      </button>
    </div>
  );
}
