"use client";

import { useMemo, useState } from "react";
import EmptyState from "./EmptyState";
import SampleBar from "./SampleBar";
import Stars from "../Stars";
import { KIND_LABEL, draftReply, needsContact, reviewConcern, suggestKind, type ReplyKind } from "@/lib/review-reply";
import type { ParsedReview } from "@/lib/review-csv";
import type { ReplyLanguage, ReplyStyle } from "@/lib/types";
import { niceDate, plural } from "@/lib/format";

interface Props {
  reviews: ParsedReview[] | null;
  isSample: boolean;
  onGo: (view: "upload") => void;
  onSample: () => void;
  onUseOwn: () => void;
}

type Filter = "all" | "complaints" | "praise";
const PAGE = 15;

const LANGUAGES: { id: ReplyLanguage; label: string }[] = [
  { id: "en", label: "English" },
  { id: "hi", label: "हिन्दी" },
  { id: "hinglish", label: "Hinglish" },
];
const STYLES: { id: ReplyStyle; label: string }[] = [
  { id: "warm", label: "Warm" },
  { id: "professional", label: "Professional" },
  { id: "short", label: "Short" },
];

interface Item {
  review: ParsedReview;
  kind: ReplyKind;
}

/** Every review with a ready-to-edit reply: an apology for complaints, a thank-you for praise, in English, Hindi or Hinglish. */
export default function RepliesView({ reviews, isSample, onGo, onSample, onUseOwn }: Props) {
  const [language, setLanguage] = useState<ReplyLanguage>("en");
  const [style, setStyle] = useState<ReplyStyle>("warm");
  const [contact, setContact] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<number | null>(null);

  // Complaints first (lowest stars first), then the rest. Each review's wording is read once.
  const items = useMemo<Item[]>(() => {
    if (!reviews) return [];
    const all = reviews.map((review) => ({ review, kind: suggestKind(review.rating, reviewConcern(review.text)) }));
    const urgency = (i: Item) => (i.kind === "apology" ? 0 : i.kind === "contact" ? 1 : i.kind === "thanks_note" ? 2 : 3);
    return all.sort((a, b) => urgency(a) - urgency(b) || (a.review.rating ?? 6) - (b.review.rating ?? 6));
  }, [reviews]);

  const head = (
    <header className="page-head">
      <div>
        <h1>Reply drafts</h1>
        <p>A calm, ready-to-edit reply for any review, in English, Hindi or Hinglish. Complaints come first.</p>
      </div>
      <div className="page-head__actions">{isSample && <span className="badge badge--sample">Sample data</span>}</div>
    </header>
  );

  if (!reviews || reviews.length === 0) {
    return (
      <div className="stack-16">
        {head}
        <EmptyState title="No reviews to reply to yet" text="Load some reviews and each one will get a draft reply you can edit and copy." onUpload={() => onGo("upload")} onSample={onSample} />
      </div>
    );
  }

  const list = items.filter((i) => (filter === "all" ? true : filter === "complaints" ? i.kind === "apology" || i.kind === "contact" : i.kind === "thanks" || i.kind === "thanks_note"));

  return (
    <div className="stack-16">
      {head}
      {isSample && <SampleBar count={reviews.length} onUseOwn={onUseOwn} />}

      <section className="card card--pad replies-setup" aria-label="Reply settings">
        <div className="segmented" role="group" aria-label="Language">
          {LANGUAGES.map((l) => (
            <button key={l.id} type="button" aria-pressed={language === l.id} onClick={() => setLanguage(l.id)}>
              {l.label}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Style">
          {STYLES.map((s) => (
            <button key={s.id} type="button" aria-pressed={style === s.id} onClick={() => setStyle(s.id)}>
              {s.label}
            </button>
          ))}
        </div>
        <label className="replies-setup__contact">
          Your phone or email, for replies that invite the guest to get in touch
          <input value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} placeholder="e.g. 98765 43210 or hello@yourcafe.in" autoComplete="off" />
        </label>
      </section>

      <div className="segmented" role="group" aria-label="Which reviews">
        {(["all", "complaints", "praise"] as Filter[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => {
              setFilter(f);
              setShown(PAGE);
              setOpen(null);
            }}
          >
            {f === "all" ? "All reviews" : f === "complaints" ? "Complaints" : "Praise"}
          </button>
        ))}
      </div>

      <ul className="replies">
        {list.slice(0, shown).map((item) => {
          const idx = items.indexOf(item);
          const isOpen = open === idx;
          return (
            <li key={idx} className="card card--pad reply-item">
              <div className="reply-item__meta">
                {item.review.rating !== null ? <Stars rating={Math.round(item.review.rating)} /> : <span className="badge">No rating</span>}
                {item.review.date && <span className="card__sub">{niceDate(item.review.date)}</span>}
              </div>
              <p className="reply-item__text">{item.review.text}</p>
              <button type="button" className="button button--secondary button--sm" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : idx)}>
                {isOpen ? "Hide reply" : "Draft a reply"}
              </button>
              {isOpen && <ReplyBox suggested={item.kind} language={language} style={style} contact={contact} />}
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="card card--pad card__sub">No reviews in this group.</p>}
      {list.length > shown && (
        <button type="button" className="button button--secondary" onClick={() => setShown((n) => n + PAGE)}>
          Show more ({plural(list.length - shown, "review")} left)
        </button>
      )}
    </div>
  );
}

function ReplyBox({ suggested, language, style, contact }: { suggested: ReplyKind; language: ReplyLanguage; style: ReplyStyle; contact: string }) {
  const [kind, setKind] = useState<ReplyKind>(suggested);
  const generated = draftReply({ kind, language, style, contact });
  // A hand edit is kept until the language, style, kind or contact changes, and then the new draft replaces it.
  const [edit, setEdit] = useState<{ base: string; text: string } | null>(null);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const value = edit && edit.base === generated ? edit.text : generated;

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
    setTimeout(() => setCopied(null), 2500);
  }

  return (
    <div className="reply-box">
      <label>
        Kind of reply
        <select value={kind} onChange={(e) => setKind(e.target.value as ReplyKind)}>
          {(Object.keys(KIND_LABEL) as ReplyKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
              {k === suggested ? " (suggested)" : ""}
            </option>
          ))}
        </select>
      </label>
      <textarea value={value} onChange={(e) => setEdit({ base: generated, text: e.target.value })} rows={5} aria-label="Draft reply" lang={language === "hi" ? "hi" : "en"} />
      {needsContact(value) && <p className="reply-box__warn">Add your phone or email above, or replace &quot;[phone or email]&quot; yourself, before you post this.</p>}
      <div className="actions-row">
        <button type="button" className="button button--primary button--sm" onClick={copy}>
          {copied === "yes" ? "Copied" : "Copy reply"}
        </button>
        <span className="card__sub" role="status">
          {copied === "no" ? "Couldn't copy. Select the text and copy it yourself." : "Read it through and make it yours before posting."}
        </span>
      </div>
    </div>
  );
}
