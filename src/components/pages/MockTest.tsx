"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Mcq } from "@/data/mocktest";
import { ui } from "./ui";

type Stage = "intro" | "run" | "done";
type Answers = Record<number, number>;

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** Demo mock test: timer, question palette, mark for review, submit, score screen. UI only; best score kept in localStorage. */
export default function MockTest({ siteKey, questions, minutes, testName }: { siteKey: string; questions: Mcq[]; minutes: number; testName: string }) {
  const [stage, setStage] = useState<Stage>("intro");
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<Answers>({});
  const [marked, setMarked] = useState<Record<number, boolean>>({});
  const [seen, setSeen] = useState<Record<number, boolean>>({});
  const [left, setLeft] = useState(minutes * 60);
  const [best, setBest] = useState<number | null>(null);
  const [confirm, setConfirm] = useState(false);
  const submitted = useRef(false);
  const key = `${siteKey}_mock_best`;

  useEffect(() => {
    try { const b = localStorage.getItem(key); if (b != null) setBest(Number(b)); } catch { /* ignore */ }
  }, [key]);

  const score = questions.reduce((n, q) => n + (ans[q.id] === q.answer ? 1 : 0), 0);

  const finish = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    setConfirm(false);
    setStage("done");
  }, []);

  useEffect(() => {
    if (stage !== "done") return;
    try {
      const prev = Number(localStorage.getItem(key) ?? "-1");
      if (score > prev) { localStorage.setItem(key, String(score)); setBest(score); }
    } catch { /* ignore */ }
  }, [stage, score, key]);

  useEffect(() => {
    if (stage !== "run") return;
    const t = setInterval(() => setLeft((l) => (l <= 1 ? 0 : l - 1)), 1000);
    return () => clearInterval(t);
  }, [stage]);

  useEffect(() => { if (stage === "run" && left === 0) finish(); }, [left, stage, finish]);

  const start = () => { submitted.current = false; setAns({}); setMarked({}); setSeen({ [questions[0].id]: true }); setI(0); setLeft(minutes * 60); setConfirm(false); setStage("run"); };
  const go = (n: number) => { setI(n); setSeen((s) => ({ ...s, [questions[n].id]: true })); };

  if (stage === "intro") {
    return (
      <div className={ui.card}>
        <h2 className={ui.h2}>Demo mock test</h2>
        <p className="mt-2 text-sm text-slate-600">A short practice test for {testName}. This is a demo of the test interface with {questions.length} sample questions; it is not an official paper.</p>
        <ul className="mt-4 space-y-2 text-sm text-slate-700">
          <li>Duration: {minutes} minutes (the real test is 3 hours).</li>
          <li>{questions.length} multiple-choice questions, one correct answer each.</li>
          <li>Demo scoring: 1 mark per correct answer, no negative marking. The real marking scheme is To be announced.</li>
          <li>You can mark questions for review and use the palette to jump between questions.</li>
          <li>The test submits automatically when the timer ends.</li>
        </ul>
        {best != null && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Your best demo score on this device: {best} / {questions.length}</p>}
        <button type="button" onClick={start} className={`${ui.btn} mt-5 w-full sm:w-auto`}>Start demo test</button>
      </div>
    );
  }

  if (stage === "done") {
    const attempted = Object.keys(ans).length;
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="space-y-5">
        <div className={`${ui.card} text-center`}>
          <p className="text-sm text-slate-500">Your score</p>
          <p className="mt-1 text-4xl font-bold text-[var(--navy,#0B2559)]">{score} / {questions.length}</p>
          <p className="mt-1 text-sm text-slate-600">{pct}% - attempted {attempted}, correct {score}, wrong {attempted - score}, skipped {questions.length - attempted}</p>
          <p className="mt-2 text-xs text-slate-500">Demo result only. It does not reflect your performance in the real test.</p>
          <div className="mt-4 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={start} className={ui.btn}>Try again</button>
            <button type="button" onClick={() => setStage("intro")} className={ui.btnAlt}>Back to instructions</button>
          </div>
        </div>
        <ol className="space-y-3">
          {questions.map((q, n) => {
            const a = ans[q.id];
            const ok = a === q.answer;
            return (
              <li key={q.id} className={ui.card}>
                <p className="text-xs font-semibold text-slate-500">Q{n + 1} - {q.section}</p>
                <p className="mt-1 text-[15px] font-medium text-slate-800">{q.q}</p>
                <p className={`mt-2 text-sm font-semibold ${a == null ? "text-slate-500" : ok ? "text-emerald-700" : "text-red-700"}`}>
                  {a == null ? "Not attempted" : ok ? "Correct" : `Your answer: ${q.options[a]}`}
                </p>
                {!ok && <p className="text-sm text-slate-700">Correct answer: {q.options[q.answer]}{q.explain ? `. ${q.explain}` : ""}</p>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const q = questions[i];
  const state = (id: number) => (ans[id] != null ? (marked[id] ? "bg-violet-600 text-white" : "bg-emerald-600 text-white") : marked[id] ? "bg-violet-200 text-violet-900" : seen[id] ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700");

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_16rem]">
      <div className={`${ui.card} min-w-0`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{q.section}</p>
          <p className={`rounded-md px-3 py-1 text-sm font-bold ${left < 60 ? "bg-red-100 text-red-700" : "bg-slate-100 text-[var(--navy,#0B2559)]"}`} role="timer" aria-label={`Time left ${fmt(left)}`}>{fmt(left)}</p>
        </div>
        <p className="mt-4 text-sm text-slate-500">Question {i + 1} of {questions.length}</p>
        <p className="mt-1 text-[16px] font-medium leading-7 text-slate-900 [overflow-wrap:anywhere]">{q.q}</p>
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Options</legend>
          {q.options.map((o, n) => (
            <label key={o} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-[15px] ${ans[q.id] === n ? "border-[var(--navy,#0B2559)] bg-slate-50" : "border-slate-200 hover:bg-slate-50"}`}>
              <input type="radio" name={`q${q.id}`} checked={ans[q.id] === n} onChange={() => setAns((a) => ({ ...a, [q.id]: n }))} className="h-4 w-4 accent-[var(--navy,#0B2559)]" />
              <span className="min-w-0 [overflow-wrap:anywhere]"><span className="mr-2 font-semibold">{String.fromCharCode(65 + n)}.</span>{o}</span>
            </label>
          ))}
        </fieldset>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" disabled={i === 0} onClick={() => go(i - 1)} className={`${ui.btnAlt} disabled:opacity-40`}>Previous</button>
          <button type="button" disabled={i === questions.length - 1} onClick={() => go(i + 1)} className={`${ui.btnAlt} disabled:opacity-40`}>Next</button>
          <button type="button" onClick={() => setMarked((m) => ({ ...m, [q.id]: !m[q.id] }))} className={ui.btnAlt}>{marked[q.id] ? "Unmark review" : "Mark for review"}</button>
          <button type="button" disabled={ans[q.id] == null} onClick={() => setAns((a) => { const c = { ...a }; delete c[q.id]; return c; })} className={`${ui.btnAlt} disabled:opacity-40`}>Clear</button>
        </div>
      </div>

      <aside className={`${ui.card} h-fit`} aria-label="Question palette">
        <h3 className="text-sm font-semibold text-[var(--navy,#0B2559)]">Question palette</h3>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {questions.map((x, n) => (
            <button key={x.id} type="button" onClick={() => go(n)} aria-label={`Question ${n + 1}${ans[x.id] != null ? ", answered" : ""}${marked[x.id] ? ", marked for review" : ""}`} aria-current={n === i ? "true" : undefined} className={`min-h-10 rounded-md text-sm font-semibold ${state(x.id)} ${n === i ? "ring-2 ring-[var(--navy,#0B2559)] ring-offset-1" : ""}`}>{n + 1}</button>
          ))}
        </div>
        <ul className="mt-3 space-y-1 text-xs text-slate-600">
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-emerald-600 align-middle" />Answered</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-red-100 align-middle" />Not answered</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-violet-200 align-middle" />Marked for review</li>
          <li><span className="mr-1 inline-block h-3 w-3 rounded bg-slate-100 align-middle ring-1 ring-slate-300" />Not visited</li>
        </ul>
        {!confirm ? (
          <button type="button" onClick={() => setConfirm(true)} className={`${ui.btn} mt-4 w-full`}>Submit test</button>
        ) : (
          <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alertdialog" aria-label="Confirm submit">
            <p>You have answered {Object.keys(ans).length} of {questions.length}. Submit now?</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={finish} className={`${ui.btn} !min-h-10 flex-1 !px-3`}>Yes, submit</button>
              <button type="button" onClick={() => setConfirm(false)} className={`${ui.btnAlt} !min-h-10 flex-1 !px-3`}>Continue</button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
