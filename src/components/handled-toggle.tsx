"use client";

import { useOptimistic, useTransition } from "react";
import { setHandled } from "@/app/painel/actions";

/** Interruptor "tratado" (como o interruptor verde das listas do vídeo). */
export function HandledToggle({ id, handled, label = true }: { id: number; handled: boolean; label?: boolean }) {
  const [on, setOn] = useOptimistic(handled);
  const [pending, start] = useTransition();
  const flip = () =>
    start(async () => {
      setOn(!on);
      const fd = new FormData();
      fd.set("id", String(id));
      fd.set("handled", on ? "0" : "1");
      await setHandled(fd);
    });
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={flip}
      disabled={pending}
      className="inline-flex items-center gap-2 text-sm text-brand-soft disabled:opacity-60"
    >
      {label && <span className={on ? "text-emerald-700 font-medium" : ""}>{on ? "Tratado" : "Por tratar"}</span>}
      <span className={`relative inline-block w-11 h-6 rounded-full transition ${on ? "bg-emerald-500" : "bg-sand-dark"}`}>
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition ${on ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}
