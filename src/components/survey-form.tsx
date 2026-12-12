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
      <div className="sticky top-0 z-10 -mx-5 px-5 py-3 bg-sand/95 backdrop-blur">
        <div className="h-1.5 rounded-full bg-sand-dark overflow-hidden">
          <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-1 text-xs text-brand-soft">{tr.progress(answered, answerable.length)}</p>
      </div>

      <div className="grid gap-4 mt-2">
        {questions.map((q) => {
          const isMissing = missing.has(q.key);
          return (
            <fieldset
              key={q.key}
              id={`q-${q.key}`}
              className={`rounded-xl bg-white p-4 border shadow-sm ${isMissing ? "border-red-500 ring-2 ring-red-100" : "border-sand-dark"}`}
            >
              <legend className="sr-only">{q.text}</legend>
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium text-brand">{q.text}</p>
                {!q.required && <span className="text-xs text-brand-soft shrink-0 mt-0.5">{tr.optional}</span>}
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
                          className="w-12 h-12 grid place-items-center rounded-lg active:scale-95 transition"
                        >
                          <svg viewBox="0 0 24 24" className={`w-9 h-9 ${on ? "text-gold" : "text-sand-dark"}`} fill="currentColor">
                            <path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9L12 2.8z" />
                          </svg>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-sm text-brand-soft h-5 mt-1">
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
                          className={`h-11 rounded-md text-sm font-medium border transition ${
                            sel ? "bg-brand text-white border-brand" : "bg-sand border-sand-dark text-brand hover:border-brand"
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
                        className={`px-4 h-11 rounded-full border text-sm transition ${
                          sel ? "bg-brand text-white border-brand" : "bg-white border-sand-dark text-brand hover:border-brand"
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
                  className="mt-3 w-full rounded-lg border border-sand-dark p-3 focus:outline-none focus:border-brand"
                />
              )}

              {isMissing && <p className="mt-2 text-sm text-red-600">{tr.missing}</p>}
            </fieldset>
          );
        })}

        <div className="rounded-xl bg-white p-4 border border-sand-dark shadow-sm">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={wantContact} onChange={(e) => setWantContact(e.target.checked)} className="w-5 h-5 accent-[#3e3934]" />
            <span className="font-medium text-brand">{tr.wantContact}</span>
          </label>
          {wantContact && (
            <div className="mt-3 grid gap-2">
              <input placeholder={tr.name} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} className="rounded-lg border border-sand-dark p-3" />
              <input type="email" placeholder={tr.email} value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="rounded-lg border border-sand-dark p-3" />
              <input placeholder={tr.room} value={contact.room} onChange={(e) => setContact({ ...contact, room: e.target.value })} className="rounded-lg border border-sand-dark p-3" />
              <p className="text-xs text-brand-soft">{tr.consentNote}</p>
            </div>
          )}
        </div>

        <input type="text" name="website" value={hp} onChange={(e) => setHp(e.target.value)} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

        {status === "error" && <p className="text-red-600 text-sm">{tr.error}</p>}
        {status === "limit" && <p className="rounded-lg bg-gold-soft text-brand p-3 text-sm">{tr.limit}</p>}

        <button
          type="submit"
          disabled={status === "sending" || status === "limit"}
          className="rounded-xl bg-brand text-white py-4 text-lg font-medium shadow-sm hover:bg-brand-dark disabled:opacity-60"
        >
          {status === "sending" ? tr.sending : tr.send}
        </button>
      </div>
    </form>
  );
}
