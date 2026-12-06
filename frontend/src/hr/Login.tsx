import { useState } from "react";
import { BrandMark, Icon } from "../components/icons";
import { Badge, Button } from "../components/ui";
import { http, V1, type Me } from "./api";
import { Avatar, Field, Input, useApi } from "./kit";

type Demo = { enabled: boolean; password: string | null; password_note: string; accounts: { email: string; role: string; who: string }[] };
type Bench = { available: boolean; meta: { simulated: boolean; n_items: number }; comparison: { cost_change_pct: number; p50_latency_change_pct: number; task_success_change_pts: number } };

const Logo = BrandMark;

export default function Login({ onSignedIn }: { onSignedIn: (m: Me) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const demo = useApi<Demo>(`${V1}/auth/demo-accounts`);
  const submit = async (e?: React.FormEvent, creds?: { email: string; password: string }) => {
    e?.preventDefault();
    setBusy(true); setError(null);
    try { onSignedIn(await http.post<Me>(`${V1}/auth/login`, creds ?? { email, password })); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  const d = demo.data;
  return (
    <div className="flex min-h-screen flex-col bg-page lg:h-screen lg:flex-row lg:overflow-hidden">
      <Pitch />
      <div className="flex flex-1 items-center justify-center px-5 py-10 lg:overflow-y-auto">
        <div className="w-full max-w-md">
          <form onSubmit={submit} aria-labelledby="signin-title">
            <h1 id="signin-title" className="text-[22px] font-semibold tracking-[-0.02em] text-ink">Sign in to SpectoV HR</h1>
            <p className="mt-1 text-[13px] text-ink2">Use your work email, or pick a demo role below.</p>
            <div className="mt-6 space-y-3.5">
              <Field label="Work email"><Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" /></Field>
              <Field label="Password"><Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
              {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-crit/35 bg-crit/[0.06] px-3 py-2 text-[13px] text-crit-ink2"><Icon name="alert" size={14} className="mt-0.5 shrink-0 text-crit" />{error}</div>}
              <Button type="submit" kind="primary" disabled={busy} className="h-10 w-full text-[13px]">{busy ? "Signing in…" : "Sign in"}</Button>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-ink3">You are signed out after a period without activity. Five wrong passwords lock the account for 15 minutes.</p>
          </form>

          {d?.enabled && (
            <section className="mt-8 border-t border-line pt-6" aria-labelledby="demo-title">
              <div className="flex items-center gap-2"><h2 id="demo-title" className="text-[13px] font-semibold text-ink">Try a demo role</h2><Badge tone="warn">Sample data</Badge></div>
              <p className="mt-1 text-xs text-ink2">Fictional sample companies. One click signs in, so you can see what each role can and can't do.
                {d.password ? <> Password for all: <code className="mono rounded bg-raised px-1 text-ink">{d.password}</code></> : <> {d.password_note}.</>}</p>
              <ul className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {d.accounts.map((a) => (
                  <li key={a.email}>
                    <button type="button" disabled={busy} title={`${a.who} · ${a.email}`}
                      onClick={() => { setEmail(a.email); if (d.password) { setPassword(d.password); submit(undefined, { email: a.email, password: d.password }); } }}
                      className="nr-press group flex w-full items-center gap-2 rounded-md border border-line bg-panel px-2.5 py-2 text-left hover:border-s1/50 hover:bg-s1/[0.04] disabled:opacity-60">
                      <Avatar name={a.role} size={26} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-medium text-ink">{a.role}</span>
                        <span className="block truncate text-xs text-ink2">{a.who.split(",")[0]}</span>
                      </span>
                      <Icon name="chevron" size={12} className="shrink-0 text-ink3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

// a monochrome dotted wave on black, a free background from motionsites.ai/backgrounds
const WAVE = "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260702_135039_b04d00db-6ee2-4e2a-a7f5-b2dfd3d24fd2.mp4";
const reduced = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const d = (s: number) => ({ "--d": `${s}s` }) as React.CSSProperties;

/** What the product is, before anyone signs in: one dark frame, the claim, the measured result. */
function Pitch() {
  const h = useApi<Bench>("/api/headline").data;
  const b = h?.available ? h : null;
  const pct = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(Math.round(x))}%`;
  const still = reduced();
  return (
    <section aria-label="About NeuroRoute" className="ms-hero relative isolate flex min-h-[640px] flex-col overflow-hidden lg:h-screen lg:min-h-0 lg:w-[58%] lg:shrink-0">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[400px] lg:h-[74%]">
        <video className="ms-video h-full w-full object-cover opacity-90" src={WAVE} autoPlay={!still} muted loop playsInline preload="auto" tabIndex={-1} />
        {/* the wave fades to black before the copy starts, so text never lands on bright dots */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.55)_0%,transparent_24%,transparent_50%,#000_100%)]" />
      </div>
      <div aria-hidden className="ms-grain pointer-events-none absolute inset-0 z-10" />

      <header className="flex items-center justify-between gap-3 px-6 pt-6 lg:px-10 lg:pt-7">
        <a href="#/" className="ms-appear ms-a-scale inline-flex items-center gap-2.5 text-[15.5px] font-semibold tracking-[-0.03em]" style={d(.08)}>
          <Logo size={24} />SpectoV<span className="font-normal text-[#a7b4c8]">HR</span>
        </a>
        <a href="#/mission" className="ms-btn ms-btn-ghost ms-appear ms-a-scale !h-9 !px-3.5 !text-[13px]" style={d(.34)}>
          <Icon name="play" size={12} />Mission Control
        </a>
      </header>

      <div className="flex flex-1 items-end justify-center px-6 pb-10 pt-[340px] lg:px-10 lg:pb-14 lg:pt-0">
        <div className="flex max-w-[860px] flex-col items-center text-center">
          <span className="ms-badge ms-appear ms-a-pop mb-6" style={d(.22)}>
            <svg width="16" height="18" viewBox="0 0 24 24" fill="#fff" className="ms-star" aria-hidden><path d="M12 2.6C12.55 2.6 12.88 3.15 13.08 4.7c.62 4.7 1.52 5.6 6.22 6.22 1.55.2 2.1.53 2.1 1.08s-.55.88-2.1 1.08c-4.7.62-5.6 1.52-6.22 6.22-.2 1.55-.53 2.1-1.08 2.1s-.88-.55-1.08-2.1c-.62-4.7-1.52-5.6-6.22-6.22C3.15 12.88 2.6 12.55 2.6 12s.55-.88 2.1-1.08c4.7-.62 5.6-1.52 6.22-6.22C11.12 3.15 11.45 2.6 12 2.6Z" /></svg>
            NeuroRoute · self-optimising AI inference
          </span>
          <h2 className="text-[clamp(34px,4.2vw,64px)] font-medium [text-shadow:0_2px_28px_rgba(0,0,0,.7)] leading-[1.1] tracking-[-0.045em]">
            <span className="ms-line"><span className="ms-appear ms-a-mask" style={d(.42)}>Every answer takes</span></span>
            <span className="ms-line"><span className="ms-appear ms-a-mask" style={d(.54)}>the <em className="ms-serif">cheapest route</em></span></span>
            <span className="ms-line"><span className="ms-appear ms-a-mask" style={d(.66)}>that still checks out.</span></span>
          </h2>
          <p className="ms-appear ms-a-soft mt-5 max-w-[500px] text-[15.5px] leading-[1.55] tracking-[-0.015em] text-[#9aa3ae]" style={{ ...d(.82), animationDuration: "1.25s" }}>
            Each question starts on the smallest model that should cope. A calibrated check scores the answer, and only a weak score
            escalates to a larger model. Every step is recorded and can be replayed.
          </p>
          <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <a href="#/mission" className="ms-btn ms-btn-solid ms-appear ms-a-btn" style={d(.96)}>
              <Icon name="play" size={13} />{b ? `Watch ${b.meta.n_items} questions get routed` : "Watch the routes replay"}
            </a>
            <a href="#how" className="ms-btn ms-btn-ghost ms-appear ms-a-side" style={d(1.1)}>How it works</a>
          </div>
        </div>
      </div>

      <footer className="border-t border-white/10 px-6 pb-6 pt-5 lg:px-10 lg:pb-7">
        {b ? (
          <>
            <ul className="grid grid-cols-1 gap-4 text-[#d8d8d8] sm:grid-cols-3">
              <Stat i={0} value={pct(b.comparison.cost_change_pct)} label="cost per question" />
              <Stat i={1} value={pct(b.comparison.p50_latency_change_pct)} label="typical response time" />
              <Stat i={2} value={`${b.comparison.task_success_change_pts < 0 ? "−" : "+"}${Math.abs(b.comparison.task_success_change_pts).toFixed(1)} pts`} label="task success, not significant" muted />
            </ul>
            <p className="ms-appear ms-a-soft mt-3 text-xs text-[#8a929c]" style={d(1.56)}>
              Measured against a fixed pipeline (largest model and checker every time) on {b.meta.n_items} held-out questions,
              {b.meta.simulated ? " simulated models" : " real models on Nebius"}. The quality gap is reported, not hidden.
            </p>
          </>
        ) : <div className="h-12" />}
      </footer>
    </section>
  );
}

const STAT_ICON = [
  /* cost: a coin with a downward arrow */
  <svg key="c" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden><circle cx="12" cy="12" r="9.2" fill="url(#msg)" /><path d="M12 7.4v8.4m-3.4-3.3L12 15.9l3.4-3.4" stroke="#111" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /><defs><linearGradient id="msg" x1="3" y1="3" x2="21" y2="21"><stop stopColor="#fff" /><stop offset="1" stopColor="#bfc6d1" /></linearGradient></defs></svg>,
  /* time: a stopwatch */
  <svg key="t" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden><circle cx="12" cy="13" r="8" stroke="#e8e8e8" strokeWidth="1.7" /><path d="M12 13V9.2M9.5 2.8h5" stroke="#e8e8e8" strokeWidth="1.7" strokeLinecap="round" /></svg>,
  /* quality: a check inside a shield */
  <svg key="q" width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M12 2.8 19.4 5.6v5.6c0 4.6-3.1 8.4-7.4 10-4.3-1.6-7.4-5.4-7.4-10V5.6Z" fill="rgba(255,255,255,.12)" stroke="#e8e8e8" strokeWidth="1.5" /><path d="m8.8 12 2.2 2.2 4.2-4.4" stroke="#e8e8e8" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>,
];

function Stat({ i, value, label, muted }: { i: number; value: string; label: string; muted?: boolean }) {
  return (
    <li className="ms-appear ms-a-stat flex items-center gap-3.5" style={d(1.12 + i * 0.16)}>
      {STAT_ICON[i]}
      <span className="leading-tight">
        <span className={`num block text-[22px] font-semibold tracking-[-0.03em] ${muted ? "text-white" : "text-[#7fe0b0]"}`}>{value}</span>
        <span className="block text-[12.5px] tracking-[-0.01em] text-[#a2aab4]">{label}</span>
      </span>
    </li>
  );
}
