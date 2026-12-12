"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { t, type Locale } from "@/lib/i18n";

type Question = {
  key: string;
  type: "RATING" | "NPS" | "TEXT" | "CHOICE";
  text: string;
  required: boolean;
  options: { value: string; label: string }[];
};

type Val = { rating?: number; nps?: number; choice?: string };

function getDeviceId() {
  try {
    let id = localStorage.getItem("mb_device");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("mb_device", id);
    }
    return id;
  } catch {
    return `nostore-${Math.random().toString(36).slice(2)}-${Date.now()}`;
  }
}

export function SurveyForm({
  lang,
  areaSlug,
  touchpoint,
  questions,
}: {
  lang: Locale;
  areaSlug: string;
  touchpoint: string | null;
  questions: Question[];
}) {
  const tr = t[lang];
  const router = useRouter();
  const started = useRef<number>(Date.now());
  const [vals, setVals] = useState<Record<string, Val>>({});
  const [comment, setComment] = useState("");
  const [wantContact, setWantContact] = useState(false);
  const [contact, setContact] = useState({ name: "", email: "", room: "" });
  const [missing, setMissing] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "limit">("idle");
  const [hp, setHp] = useState("");

  useEffect(() => {
    started.current = Date.now();
  }, []);

  const answerable = questions.filter((q) => q.type !== "TEXT");
  const answered = answerable.filter((q) => {
    const v = vals[q.key];
    return v && (v.rating != null || v.nps != null || v.choice != null);
  }).length;
  const progress = useMemo(() => Math.round((answered / Math.max(1, answerable.length)) * 100), [answered, answerable.length]);

  const set = (key: string, v: Val) => {
    setVals((s) => ({ ...s, [key]: { ...s[key], ...v } }));
    setMissing((m) => {
      if (!m.has(key)) return m;
      const n = new Set(m);
      n.delete(key);
      return n;
    });
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const miss = new Set(
      questions
        .filter((q) => q.required && q.type !== "TEXT")
        .filter((q) => {
          const v = vals[q.key];
          return !v || (v.rating == null && v.nps == null && v.choice == null);
        })
        .map((q) => q.key),
    );
    setMissing(miss);
    if (miss.size) {
      document.getElementById(`q-${[...miss][0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          areaSlug,
          locale: lang,
          touchpointCode: touchpoint,
          deviceId: getDeviceId(),
          startedAt: started.current,
          answers: Object.entries(vals).map(([questionKey, v]) => ({ questionKey, ...v })),
          comment: comment || undefined,
          contact: wantContact ? { consent: true, ...contact } : { consent: false },
          website: hp,
        }),
      });
      if (res.status === 429) return setStatus("limit");
      if (!res.ok) return setStatus("error");
      const data = await res.json();
      const p = touchpoint ? `&p=${encodeURIComponent(touchpoint)}` : "";
      router.push(`/${lang}/obrigado?r=${data.showReviewLinks ? 1 : 0}${p}`);
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={submit} className="mt-4" noValidate>
      <div className="sticky top-0 z-10 -mx-5 px-5 py-3 bg-cream-2/95 backdrop-blur">
        <div className="h-2 rounded-full bg-pill overflow-hidden">
          <div className="h-full rounded-full bg-gold transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-1.5 text-xs font-medium text-brand-soft">{tr.progress(answered, answerable.length)}</p>
      </div>

      <div className="grid gap-4 mt-2">
        {questions.map((q) => {
          const isMissing = missing.has(q.key);
          return (
            <fieldset
              key={q.key}
              id={`q-${q.key}`}
              className={`rounded-3xl bg-white p-5 border shadow-sm transition ${isMissing ? "border-red-400 ring-4 ring-red-50" : "border-line"}`}
            >
              <legend className="sr-only">{q.text}</legend>
              <div className="flex items-start justify-between gap-3">
                <p className="text-[17px] font-semibold text-brand leading-snug">{q.text}</p>
                {!q.required && <span className="rounded-full bg-pill px-2.5 py-0.5 text-xs font-medium text-brand-soft shrink-0">{tr.optional}</span>}
              </div>

              {q.type === "RATING" && (
                <div className="mt-3">
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => {
                      const on = (vals[q.key]?.rating ?? 0) >= n;
                      return (
                        <button
                          type="button"
                          key={n}
                          aria-label={`${n} – ${tr.stars[n - 1]}`}
                          aria-pressed={vals[q.key]?.rating === n}
                          onClick={() => set(q.key, { rating: n })}
                          className="w-12 h-12 grid place-items-center rounded-xl active:scale-90 transition hover:bg-cream"
                        >
                          <svg viewBox="0 0 24 24" className={`w-10 h-10 transition ${on ? "text-gold drop-shadow-sm" : "text-[#e8dfd0]"}`} fill="currentColor">
                            <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8z" />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm font-medium text-gold-deep h-5 mt-1">
                    {vals[q.key]?.rating ? tr.stars[(vals[q.key]!.rating as number) - 1] : ""}
                  </p>
                </div>
              )}

              {q.type === "NPS" && (
                <div className="mt-3">
                  <div className="grid grid-cols-11 gap-1">
                    {Array.from({ length: 11 }, (_, n) => {
                      const sel = vals[q.key]?.nps === n;
                      return (
                        <button
                          type="button"
                          key={n}
                          aria-pressed={sel}
                          onClick={() => set(q.key, { nps: n })}
                          className={`h-12 rounded-xl text-[15px] font-semibold border transition ${
                            sel ? "bg-brand text-white border-brand" : n <= 6 ? "bg-white border-line text-brand hover:border-brand/40" : n <= 8 ? "bg-cream-2 border-line text-brand hover:border-brand/40" : "bg-cream border-gold-soft text-brand hover:border-gold"
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-xs text-brand-soft mt-1.5">
                    <span>{tr.npsLow}</span>
                    <span>{tr.npsHigh}</span>
                  </div>
                </div>
              )}

              {q.type === "CHOICE" && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {q.options.map((o) => {
                    const sel = vals[q.key]?.choice === o.value;
                    return (
                      <button
                        type="button"
                        key={o.value}
                        aria-pressed={sel}
                        onClick={() => set(q.key, { choice: o.value })}
                        className={`px-5 h-12 rounded-full border text-[15px] font-medium transition ${
                          sel ? "bg-brand text-white border-brand" : "bg-white border-line text-brand hover:border-brand/40"
                        }`}
                      >
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.type === "TEXT" && (
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={3000}
                  rows={4}
                  placeholder={tr.commentPh}
                  className="mt-3 w-full rounded-2xl border border-line bg-cream-2 p-4 text-[15px] focus:outline-none focus:border-brand/40 focus:bg-white"
                />
              )}

              {isMissing && <p className="mt-2 text-sm text-red-600">{tr.missing}</p>}
            </fieldset>
          );
        })}

        <div className="rounded-3xl bg-white p-5 border border-line">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={wantContact} onChange={(e) => setWantContact(e.target.checked)} className="w-6 h-6 accent-[#3e3934]" />
            <span className="text-[15px] font-semibold text-brand">{tr.wantContact}</span>
          </label>
          {wantContact && (
            <div className="mt-3 grid gap-2">
              <input placeholder={tr.name} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} className="h-12 rounded-2xl border border-line bg-cream-2 px-4 text-[15px] focus:outline-none focus:border-brand/40 focus:bg-white" />
              <input type="email" placeholder={tr.email} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="h-12 rounded-2xl border border-line bg-cream-2 px-4 text-[15px] focus:outline-none focus:border-brand/40 focus:bg-white" />
              <input placeholder={tr.room} value={contact.room} onChange={(e) => setContact({ ...contact, room: e.target.value })} className="h-12 rounded-2xl border border-line bg-cream-2 px-4 text-[15px] focus:outline-none focus:border-brand/40 focus:bg-white" />
              <p className="text-xs text-brand-soft">{tr.consentNote}</p>
            </div>
          )}
        </div>

        <input type="text" name="website" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        {status === "error" && <p className="text-red-600 text-sm">{tr.error}</p>}
        {status === "limit" && <p className="rounded-2xl bg-cream text-brand p-4 text-sm font-medium">{tr.limit}</p>}

        <button
          type="submit"
          disabled={status === "sending" || status === "limit"}
          className="h-16 rounded-full bg-brand text-white text-lg font-semibold hover:bg-brand-dark transition disabled:opacity-60"
        >
          {status === "sending" ? tr.sending : tr.send}
        </button>
      </div>
    </form>
  );
}
