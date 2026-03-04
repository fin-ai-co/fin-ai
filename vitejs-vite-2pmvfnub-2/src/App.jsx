import { useState, useEffect, useRef, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const SUPA_URL = "https://csllawbgkcgbahjjpdmx.supabase.co";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNzbGxhd2Jna2NnYmFoampwZG14Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIzOTExNzYsImV4cCI6MjA4Nzk2NzE3Nn0.sTrFD_WO_eIyUWv1M0_moVDoILgCmu3rZpS-urg60fs";
const H = (t) => ({ "Content-Type": "application/json", apikey: SUPA_KEY, Authorization: `Bearer ${t || SUPA_KEY}` });

const REDIRECT_URL = "https://stackblitz.com/edit/vitejs-vite-2pmvfnub";

const sb = {
  signUp: (e, p) => fetch(`${SUPA_URL}/auth/v1/signup`, { method: "POST", headers: H(), body: JSON.stringify({ email: e, password: p }) }).then(r => r.json()),
  signIn: (e, p) => fetch(`${SUPA_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: H(), body: JSON.stringify({ email: e, password: p }) }).then(r => r.json()),
  signOut: (t) => fetch(`${SUPA_URL}/auth/v1/logout`, { method: "POST", headers: H(t) }),
  googleAuth: () => { window.location.href = `${SUPA_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(REDIRECT_URL)}`; },
  fromHash: async () => {
    const p = new URLSearchParams(window.location.hash.replace("#", ""));
    const token = p.get("access_token"); if (!token) return null;
    const user = await fetch(`${SUPA_URL}/auth/v1/user`, { headers: H(token) }).then(r => r.json());
    window.history.replaceState({}, "", window.location.pathname);
    return { token, user };
  },
  getProfile: async (t, uid) => { try { const d = await fetch(`${SUPA_URL}/rest/v1/profiles?id=eq.${uid}&select=*`, { headers: H(t) }).then(r => r.json()); return Array.isArray(d) ? d[0] || null : null; } catch { return null; } },
  upsertProfile: (t, uid, data) => fetch(`${SUPA_URL}/rest/v1/profiles`, { method: "POST", headers: { ...H(t), Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ id: uid, ...data, updated_at: new Date().toISOString() }) }).catch(() => {}),
  getMsgs: async (t, uid) => { try { const d = await fetch(`${SUPA_URL}/rest/v1/chat_messages?user_id=eq.${uid}&order=created_at.asc&limit=100`, { headers: H(t) }).then(r => r.json()); return Array.isArray(d) ? d : []; } catch { return []; } },
  saveMsg: (t, uid, role, content) => fetch(`${SUPA_URL}/rest/v1/chat_messages`, { method: "POST", headers: { ...H(t), Prefer: "return=minimal" }, body: JSON.stringify({ user_id: uid, role, content }) }).catch(() => {}),
  clearMsgs: (t, uid) => fetch(`${SUPA_URL}/rest/v1/chat_messages?user_id=eq.${uid}`, { method: "DELETE", headers: H(t) }).catch(() => {}),
};

const C = { bg: "#07070d", card: "#0f0f1a", border: "rgba(255,255,255,0.07)", accent: "#7c6dfa", aL: "#a89cf7", green: "#22d3a5", red: "#f87171", yellow: "#fbbf24", text: "#ede9ff", muted: "rgba(237,233,255,0.45)", dim: "rgba(237,233,255,0.10)" };
const RISK = {
  conservative: { l: "Conservative", rate: .05, emoji: "🛡", c: "#60a5fa", mix: "Bonds 70% · Index 30%" },
  moderate:     { l: "Moderate",     rate: .07, emoji: "⚖", c: "#a78bfa", mix: "Index 60% · Bonds 30%" },
  aggressive:   { l: "Aggressive",   rate: .10, emoji: "🚀", c: "#f87171", mix: "Growth 50% · Index 35%" },
};
const TABS = [
  { id: "dashboard",   label: "Home",     e: "🏠", c: "#a78bfa" },
  { id: "expenses",    label: "Expenses", e: "💳", c: "#f472b6" },
  { id: "savings",     label: "Savings",  e: "💰", c: "#22d3a5" },
  { id: "investments", label: "Invest",   e: "📈", c: "#60a5fa" },
  { id: "future",      label: "Future",   e: "🔮", c: "#fbbf24" },
];
const SUBS0 = [
  { id: 1, name: "Netflix",    price: 15.49, color: "#e50914" },
  { id: 2, name: "Verizon",    price: 80.00, color: "#cd040b" },
  { id: 3, name: "Paramount+", price: 7.99,  color: "#0064ff" },
  { id: 4, name: "YouTube TV", price: 72.99, color: "#f00"    },
];

function fv(pmt, rate, months) {
  if (!pmt || !months) return 0;
  const r = rate / 12;
  return r === 0 ? pmt * months : pmt * ((Math.pow(1 + r, months) - 1) / r);
}
function fmt(n) {
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`;
  return `$${Math.round(n).toLocaleString()}`;
}
function useAnim(target) {
  const [v, sv] = useState(target);
  const prev = useRef(target);
  const raf = useRef(null);
  useEffect(() => {
    const from = prev.current;
    if (from === target) return;
    const t0 = performance.now();
    cancelAnimationFrame(raf.current);
    const tick = (now) => {
      const p = Math.min((now - t0) / 400, 1), e = 1 - Math.pow(1 - p, 3);
      sv(Math.round(from + (target - from) * e));
      if (p < 1) raf.current = requestAnimationFrame(tick); else prev.current = target;
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target]);
  return v;
}

const Card = ({ children, style, glow, onClick }) => (
  <div onClick={onClick} style={{ background: C.card, borderRadius: 20, border: `1px solid ${C.border}`, padding: "18px 20px", position: "relative", overflow: "hidden", boxShadow: glow ? `0 0 40px ${glow}` : "0 2px 20px rgba(0,0,0,.5)", marginBottom: 12, cursor: onClick ? "pointer" : "default", ...style }}>
    {glow && <div style={{ position: "absolute", inset: 0, pointerEvents: "none", borderRadius: 20, background: `radial-gradient(ellipse at 50% 0%,${glow},transparent 65%)` }} />}
    <div style={{ position: "relative" }}>{children}</div>
  </div>
);
const Tag = ({ children, color }) => (
  <span style={{ padding: "3px 10px", borderRadius: 99, fontSize: 10, fontWeight: 600, letterSpacing: ".07em", textTransform: "uppercase", background: `${color}18`, color, border: `1px solid ${color}30` }}>{children}</span>
);
const TT = ({ active, payload, label }) => active && payload?.length ? (
  <div style={{ background: "#1c1c2e", border: `1px solid ${C.border}`, borderRadius: 12, padding: "10px 14px", fontSize: 12 }}>
    <div style={{ color: C.muted, marginBottom: 5 }}>{label}</div>
    {payload.map((p, i) => <div key={i} style={{ color: p.color, fontWeight: 600 }}>{p.name}: {fmt(p.value)}</div>)}
  </div>
) : null;

function Sld({ label, emoji, value, min, max, step = 50, onChange, color = C.accent }) {
  const sm = max > min ? max : min + step;
  const pct = sm === min ? 0 : Math.min(((value - min) / (sm - min)) * 100, 100);
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 13, color: C.muted }}>{emoji} {label}</span>
        <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: C.text, background: C.dim, padding: "2px 10px", borderRadius: 99, border: `1px solid ${C.border}` }}>${value.toLocaleString()}</span>
      </div>
      <div style={{ position: "relative", height: 5, borderRadius: 99, background: C.dim }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct}%`, borderRadius: 99, background: `linear-gradient(90deg,${color}80,${color})` }} />
        <div style={{ position: "absolute", top: "50%", left: `${pct}%`, transform: "translate(-50%,-50%)", width: 16, height: 16, borderRadius: "50%", background: color, boxShadow: `0 0 0 3px ${color}28` }} />
        <input type="range" min={min} max={sm} step={step} value={value} onChange={e => onChange(+e.target.value)} style={{ position: "absolute", top: "50%", left: 0, width: "100%", height: 26, transform: "translateY(-50%)", opacity: 0, cursor: "pointer", zIndex: 10, margin: 0, padding: 0 }} />
      </div>
    </div>
  );
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    if (!email || !pass) return setErr("Fill in both fields.");
    setLoading(true); setErr("");
    try {
      const d = mode === "signup" ? await sb.signUp(email, pass) : await sb.signIn(email, pass);
      if (d.error || d.error_description) setErr(d.error_description || d.error || "Something went wrong.");
      else if (d.access_token) onAuth({ token: d.access_token, user: d.user || { id: d.user_id } });
      else if (mode === "signup") { setErr("Check your email to confirm, then sign in."); setMode("signin"); }
    } catch { setErr("Network error."); }
    setLoading(false);
  };

  return (
    <div style={{ background: C.bg, minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24, fontFamily: "'DM Sans',sans-serif" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&display=swap');*{box-sizing:border-box;margin:0;padding:0}`}</style>
      <div style={{ width: "100%", maxWidth: 360 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 14 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: `linear-gradient(135deg,${C.accent},${C.green})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, boxShadow: `0 0 30px ${C.accent}55` }}>💰</div>
            <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, letterSpacing: "-.04em", color: C.text }}>fin<span style={{ color: C.accent }}>ai</span></span>
          </div>
          <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.6 }}>{mode === "signup" ? "Create your account to start tracking." : "Welcome back — sign in to continue."}</p>
        </div>

        <div style={{ background: C.card, borderRadius: 24, border: `1px solid ${C.border}`, padding: 28, boxShadow: `0 0 60px rgba(124,109,250,.15)` }}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 11, color: C.muted, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" placeholder="you@example.com" onKeyDown={e => e.key === "Enter" && submit()}
              style={{ width: "100%", background: C.dim, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", fontFamily: "'DM Sans',sans-serif" }} />
          </div>
          <div style={{ marginBottom: err ? 14 : 20 }}>
            <label style={{ fontSize: 11, color: C.muted, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>Password</label>
            <input value={pass} onChange={e => setPass(e.target.value)} type="password" placeholder="••••••••" onKeyDown={e => e.key === "Enter" && submit()}
              style={{ width: "100%", background: C.dim, border: `1px solid ${C.border}`, borderRadius: 12, padding: "12px 14px", fontSize: 14, color: C.text, outline: "none", fontFamily: "'DM Sans',sans-serif" }} />
          </div>
          {err && <div style={{ fontSize: 12, color: C.red, marginBottom: 14, padding: "10px 14px", background: `${C.red}10`, borderRadius: 10, border: `1px solid ${C.red}22` }}>{err}</div>}
          <button onClick={submit} disabled={loading} style={{ width: "100%", padding: 13, borderRadius: 13, border: "none", cursor: "pointer", background: `linear-gradient(135deg,${C.accent},${C.aL})`, color: "#fff", fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, boxShadow: `0 4px 20px ${C.accent}44`, opacity: loading ? .7 : 1 }}>
            {loading ? "Please wait…" : mode === "signup" ? "Create Account" : "Sign In"}
          </button>

          <button onClick={() => sb.googleAuth()}
            style={{ width: "100%", padding: 13, borderRadius: 13, border: `1px solid ${C.border}`, cursor: "pointer", background: "#fff", fontFamily: "'DM Sans',sans-serif", fontWeight: 600, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 16, boxShadow: "0 2px 12px rgba(0,0,0,.3)" }}>
            <svg width="18" height="18" viewBox="0 0 18 18"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z" fill="#34A853"/><path d="M3.964 10.707c-.18-.54-.282-1.117-.282-1.707s.102-1.167.282-1.707V4.961H.957C.347 6.175 0 7.55 0 9s.348 2.825.957 4.039l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/></svg>
            Continue with Google
          </button>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
            <div style={{ flex: 1, height: 1, background: C.border }} />
            <span style={{ fontSize: 11, color: C.muted }}>or</span>
            <div style={{ flex: 1, height: 1, background: C.border }} />
          </div>

          <button onClick={() => onAuth({ token: "demo", user: { id: "demo", email: "demo@finai.app" } })}
            style={{ width: "100%", padding: 13, borderRadius: 13, border: `1px solid ${C.border}`, cursor: "pointer", background: C.dim, color: C.text, fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            🚀 Try Demo (no account needed)
          </button>
        </div>

        <div style={{ textAlign: "center", marginTop: 20 }}>
          <span style={{ fontSize: 13, color: C.muted }}>{mode === "signup" ? "Already have an account? " : "Don't have an account? "}</span>
          <button onClick={() => { setMode(m => m === "signup" ? "signin" : "signup"); setErr(""); }}
            style={{ fontSize: 13, color: C.aL, background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}>
            {mode === "signup" ? "Sign In" : "Sign Up"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      if (window.location.hash && window.location.hash.includes("access_token")) {
        try { const s = await sb.fromHash(); if (s) { setSession(s); loadProfile(s); } } catch {}
      }
    })();
  }, []);
  const saveTimer = useRef(null);
  const [tab, setTab] = useState("dashboard");
  const [income, setIncome] = useState(6000);
  const [rent, setRent] = useState(1500);
  const [bills, setBills] = useState(300);
  const [food, setFood] = useState(400);
  const [transport, setTrans] = useState(250);
  const [other, setOther] = useState(200);
  const [risk, setRisk] = useState("moderate");
  const [subs, setSubs] = useState(SUBS0);
  const [aiOpen, setAiOpen] = useState(false);
  const [curAge, setCurAge] = useState(28);
  const [tgtAge, setTgtAge] = useState(50);
  const [xSave, setXSave] = useState(0);
  const [xInvest, setXInvest] = useState(0);
  const [cutSubs, setCutSubs] = useState(false);
  const [scRisk, setScRisk] = useState("moderate");
  const [msgs, setMsgs] = useState([{ r: "a", t: "Hey! I'm your finai advisor. Ask me anything." }]);
  const [inp, setInp] = useState("");
  const [aiLd, setAiLd] = useState(false);
  const botRef = useRef(null);
  const inpRef = useRef(null);

  const isDemo = session?.token === "demo";

  useEffect(() => {
    if (rent > income) setRent(income);
    if (bills > income) setBills(income);
    if (food > income) setFood(income);
    if (transport > income) setTrans(income);
    if (other > income) setOther(income);
  }, [income]);

  const loadProfile = async (s) => {
    if (s.token === "demo") return;
    try {
      const p = await sb.getProfile(s.token, s.user.id);
      if (p) {
        if (p.income != null) setIncome(p.income);
        if (p.rent != null) setRent(p.rent);
        if (p.bills != null) setBills(p.bills);
        if (p.food != null) setFood(p.food);
        if (p.transport != null) setTrans(p.transport);
        if (p.other != null) setOther(p.other);
        if (p.risk) setRisk(p.risk);
        if (p.current_age != null) setCurAge(p.current_age);
        if (p.target_age != null) setTgtAge(p.target_age);
      }
    } catch {}
  };

  useEffect(() => {
    if (!session || isDemo) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      setSaving(true);
      await sb.upsertProfile(session.token, session.user.id, { income, rent, bills, food, transport, other, risk, current_age: curAge, target_age: tgtAge });
      setSaving(false);
    }, 1200);
  }, [income, rent, bills, food, transport, other, risk, curAge, tgtAge]);

  const cl = v => Math.min(v, income);
  const subTotal = subs.reduce((a, s) => a + s.price, 0);
  const totalExp = rent + bills + food + transport + other;
  const savings  = Math.max(income - totalExp, 0);
  const deficit  = Math.max(totalExp - income, 0);
  const spentPct = income > 0 ? Math.min((totalExp / income) * 100, 100) : 0;
  const savRate  = income > 0 ? (savings / income) * 100 : 0;
  const invAmt   = savings * 0.5;
  const pr       = RISK[risk];

  const dSav = useAnim(savings); const dInv = useAnim(Math.round(invAmt));
  const dExp = useAnim(totalExp); const dInc = useAnim(income);

  const chartData = useMemo(() =>
    [0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60].map(m => ({
      label: m === 0 ? "Now" : m < 12 ? `${m}m` : `${m / 12}yr`,
      Savings: Math.round(savings * m),
      Portfolio: Math.round(fv(invAmt, pr.rate, m)),
    })), [savings, invAmt, pr.rate]);

  const sB = cutSubs ? subTotal : 0;
  const sPMT = invAmt + xInvest + sB * 0.5;
  const sMS  = savings + xSave + sB;
  const tmR  = RISK[scRisk].rate;
  const tmM  = Math.max((tgtAge - curAge) * 12, 0);
  const bNW  = fv(invAmt, tmR, tmM) + savings * tmM;
  const sNW  = fv(sPMT, tmR, tmM) + sMS * tmM;
  const nwD  = sNW - bNW;
  const dBNW = useAnim(Math.round(bNW));
  const dSNW = useAnim(Math.round(sNW));

  const tmChart = useMemo(() => {
    const yrs = Math.max(tgtAge - curAge, 1);
    return Array.from({ length: yrs + 1 }, (_, y) => ({
      label: `Age ${curAge + y}`,
      "Current Path": Math.round(fv(invAmt, tmR, y * 12) + savings * y * 12),
      "What If": Math.round(fv(sPMT, tmR, y * 12) + sMS * y * 12),
    }));
  }, [curAge, tgtAge, invAmt, sPMT, tmR, savings, sMS]);

  const lifeEvts = [
    { age: 30, l: "Start family",  e: "👨‍👩‍👧", c: "#f472b6" },
    { age: 35, l: "Buy a home",    e: "🏠",     c: "#a78bfa" },
    { age: 45, l: "Peak career",   e: "📈",     c: "#60a5fa" },
    { age: 55, l: "Pre-retire",    e: "🌅",     c: "#fbbf24" },
    { age: 65, l: "Retirement",    e: "🏖",     c: "#22d3a5" },
  ].filter(ev => ev.age > curAge && ev.age <= tgtAge);

  const aiMsg = income === 0 ? "Set your income to get started!"
    : deficit > 0 ? `Over budget by $${deficit.toLocaleString()}. Let's trim.`
    : savRate >= 30 ? `${savRate.toFixed(0)}% savings rate — crushing it!`
    : savRate >= 20 ? `${savRate.toFixed(0)}% savings rate — great work!`
    : "Every dollar saved compounds massively over time.";

  useEffect(() => { botRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, aiLd]);
  useEffect(() => { if (aiOpen) setTimeout(() => inpRef.current?.focus(), 300); }, [aiOpen]);

  const sendAI = async (text) => {
    const q = (text || inp).trim();
    if (!q || aiLd) return;
    setInp("");
    setMsgs(m => [...m, { r: "u", t: q }]);
    setAiLd(true);
    if (session && !isDemo) sb.saveMsg(session.token, session.user.id, "user", q);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 300, system: `Finance AI for finai app. User: income $${income}/mo, expenses $${totalExp}/mo, savings $${savings}/mo (${savRate.toFixed(0)}% rate), investing $${invAmt.toFixed(0)}/mo, risk: ${pr.l}. Be specific, max 80 words.`, messages: [...msgs.map(m => ({ role: m.r === "a" ? "assistant" : "user", content: m.t })), { role: "user", content: q }] })
      });
      const d = await res.json();
      const reply = d.content?.[0]?.text || "Try again!";
      setMsgs(m => [...m, { r: "a", t: reply }]);
      if (session && !isDemo) sb.saveMsg(session.token, session.user.id, "assistant", reply);
    } catch { setMsgs(m => [...m, { r: "a", t: "Connection issue — try again." }]); }
    setAiLd(false);
  };

  if (!session) return <AuthScreen onAuth={s => { setSession(s); loadProfile(s); }} />;

  const ini = (session.user?.email || "D").charAt(0).toUpperCase();

  return (
    <div style={{ background: C.bg, fontFamily: "'DM Sans',sans-serif", color: C.text, maxWidth: 480, margin: "0 auto", minHeight: "100vh" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:wght@400;500;600&display=swap');*{box-sizing:border-box;margin:0;padding:0}::-webkit-scrollbar{width:2px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.08);border-radius:99px}@keyframes blink{0%,80%,100%{opacity:.3}40%{opacity:1}}`}</style>

      {/* Header */}
      <div style={{ position: "fixed", top: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, zIndex: 100, height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", borderBottom: `1px solid ${C.border}`, background: "rgba(7,7,13,.97)", backdropFilter: "blur(20px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: `linear-gradient(135deg,${C.accent},${C.green})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>💰</div>
          <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 16, letterSpacing: "-.03em" }}>fin<span style={{ color: C.accent }}>ai</span></span>
          {isDemo && <Tag color={C.yellow}>Demo</Tag>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {saving ? <span style={{ fontSize: 10, color: C.muted }}>Saving…</span> : <Tag color={C.green}>● {isDemo ? "Demo" : "Synced"}</Tag>}
          <button onClick={() => setSession(null)} style={{ width: 28, height: 28, borderRadius: "50%", background: `linear-gradient(135deg,${C.accent},${C.aL})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 12, border: "none", cursor: "pointer", color: "#fff" }}>{ini}</button>
        </div>
      </div>

      {/* Summary bar */}
      <div style={{ position: "fixed", top: 52, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, zIndex: 99, display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", borderBottom: `1px solid ${C.border}`, background: "rgba(10,10,20,.98)", backdropFilter: "blur(20px)" }}>
        {[
          { l: "Income",   v: `$${dInc.toLocaleString()}`, c: C.green },
          { l: "Expenses", v: `$${dExp.toLocaleString()}`, c: spentPct > 85 ? C.red : spentPct > 70 ? C.yellow : C.muted },
          { l: "Savings",  v: `$${dSav.toLocaleString()}`, c: savings > 0 ? C.green : C.red },
          { l: "Invest",   v: `$${dInv.toLocaleString()}`, c: C.aL },
        ].map((s, i) => (
          <div key={i} style={{ textAlign: "center", padding: "7px 0", borderRight: i < 3 ? `1px solid ${C.border}` : "none" }}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 12, color: s.c }}>{s.v}</div>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: ".06em", textTransform: "uppercase", marginTop: 1 }}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Content */}
      <div style={{ paddingTop: 106, paddingBottom: 130, paddingLeft: 14, paddingRight: 14 }}>

        {/* DASHBOARD */}
        {tab === "dashboard" && <>
          <div style={{ marginBottom: 18 }}>
            <div style={{ fontSize: 10, color: C.muted, letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 6 }}>👋 Welcome back</div>
            <h1 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 24, letterSpacing: "-.04em", lineHeight: 1.1, background: `linear-gradient(130deg,${C.text},${C.aL})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Your Financial<br />Dashboard</h1>
          </div>
          <Card glow="rgba(124,109,250,.15)">
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, flexShrink: 0, background: "rgba(124,109,250,.2)", border: "1px solid rgba(124,109,250,.33)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🤖</div>
              <div><div style={{ fontSize: 9, color: C.accent, fontWeight: 600, letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 4 }}>AI Insight</div><p style={{ fontSize: 13, lineHeight: 1.55, color: C.text }}>{aiMsg}</p></div>
            </div>
          </Card>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
            <Card style={{ marginBottom: 0 }} glow={savings > 0 ? "rgba(34,211,165,.12)" : undefined}>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 4 }}>Monthly Savings</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: savings > 0 ? C.green : C.red }}>${dSav.toLocaleString()}</div>
            </Card>
            <Card style={{ marginBottom: 0 }}>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 4 }}>Savings Rate</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: C.aL }}>{savRate.toFixed(1)}%</div>
              <div style={{ fontSize: 10, marginTop: 2, color: savRate >= 20 ? C.green : C.yellow, fontWeight: 600 }}>{savRate >= 20 ? "✓ Above 20%" : "Target: 20%"}</div>
            </Card>
          </div>
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.text }}>Spending Overview</span>
              <Tag color={spentPct > 85 ? C.red : spentPct > 70 ? C.yellow : C.green}>{spentPct.toFixed(0)}% spent</Tag>
            </div>
            <div style={{ height: 6, background: C.dim, borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${spentPct}%`, borderRadius: 99, background: spentPct > 85 ? C.red : spentPct > 70 ? C.yellow : C.green }} />
            </div>
          </Card>
          <Card glow="rgba(251,191,36,.1)" onClick={() => setTab("future")}>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, background: "rgba(251,191,36,.15)", border: "1px solid rgba(251,191,36,.25)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🔮</div>
              <div style={{ flex: 1 }}><div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: C.yellow, marginBottom: 2 }}>Time Machine</div><div style={{ fontSize: 12, color: C.muted }}>See your net worth at age {tgtAge}</div></div>
              <span style={{ color: C.muted, fontSize: 20 }}>›</span>
            </div>
          </Card>
          <Card>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 10 }}>🎯 Savings Milestones</div>
            <div style={{ display: "flex", gap: 7 }}>
              {[500, 1000, 2000, 5000].map(m => {
                const hit = savings >= m;
                return <div key={m} style={{ flex: 1, textAlign: "center", padding: "8px 4px", borderRadius: 10, background: hit ? `${C.yellow}12` : C.dim, border: `1px solid ${hit ? C.yellow + "44" : C.border}` }}>
                  <div style={{ fontSize: 16, marginBottom: 3 }}>{hit ? "⭐" : "☆"}</div>
                  <div style={{ fontSize: 9, fontWeight: 600, color: hit ? C.yellow : C.muted }}>${m >= 1000 ? (m / 1000) + "k" : m}</div>
                </div>;
              })}
            </div>
          </Card>
        </>}

        {/* EXPENSES */}
        {tab === "expenses" && <>
          <div style={{ marginBottom: 18 }}><h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: C.text }}>Expenses</h2><p style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>Drag sliders to update spending.</p></div>
          <Card>
            <Sld label="Monthly Income"    emoji="💵" value={income}    min={0} max={20000}         step={50} onChange={setIncome}              color={C.green}  />
            <Sld label="Rent / Mortgage"   emoji="🏠" value={rent}      min={0} max={income || 20000} step={50} onChange={v => setRent(cl(v))}  color="#a78bfa"  />
            <Sld label="Bills & Utilities" emoji="⚡" value={bills}     min={0} max={income || 20000} step={25} onChange={v => setBills(cl(v))} color="#fbbf24"  />
            <Sld label="Food & Groceries"  emoji="🛒" value={food}      min={0} max={income || 20000} step={25} onChange={v => setFood(cl(v))}  color="#34d399"  />
            <Sld label="Transportation"    emoji="🚗" value={transport} min={0} max={income || 20000} step={25} onChange={v => setTrans(cl(v))} color="#60a5fa"  />
            <Sld label="Other Expenses"    emoji="💳" value={other}     min={0} max={income || 20000} step={25} onChange={v => setOther(cl(v))} color="#f472b6"  />
          </Card>
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>Subscriptions</span>
              <Tag color={C.red}>${subTotal.toFixed(2)}/mo</Tag>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {subs.map(s => (
                <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, background: C.dim, border: `1px solid ${C.border}` }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: s.color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 11, color: "#fff" }}>{s.name[0]}</div>
                  <div style={{ flex: 1 }}><div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{s.name}</div><div style={{ fontSize: 11, color: C.muted }}>${s.price.toFixed(2)}/mo</div></div>
                  <button onClick={() => setSubs(x => x.filter(b => b.id !== s.id))} style={{ padding: "4px 10px", borderRadius: 99, border: `1px solid ${C.red}44`, background: `${C.red}12`, color: C.red, fontSize: 11, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                </div>
              ))}
              {subs.length === 0 && <div style={{ textAlign: "center", padding: 10, fontSize: 13, color: C.green }}>✓ No active subscriptions</div>}
            </div>
          </Card>
        </>}

        {/* SAVINGS */}
        {tab === "savings" && <>
          <div style={{ marginBottom: 18 }}><h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: C.text }}>Savings</h2></div>
          <Card glow={savings > 0 ? "rgba(34,211,165,.12)" : "rgba(248,113,113,.08)"} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>This Month You're Saving</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 48, letterSpacing: "-.05em", color: savings > 0 ? C.green : C.red, textShadow: `0 0 40px ${savings > 0 ? C.green : C.red}55` }}>${dSav.toLocaleString()}</div>
            <div style={{ height: 1, background: C.border, margin: "14px 0" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
              {[{ l: "Rate", v: `${savRate.toFixed(1)}%` }, { l: "Annual", v: `$${(savings * 12).toLocaleString()}` }, { l: "5 Years", v: `$${(savings * 60).toLocaleString()}` }].map((s, i) => (
                <div key={i}><div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: C.aL }}>{s.v}</div><div style={{ fontSize: 9, color: C.muted, marginTop: 2 }}>{s.l}</div></div>
              ))}
            </div>
          </Card>
          <Card>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 12 }}>All Milestones</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[500, 1000, 2000, 5000].map(m => {
                const hit = savings >= m;
                return <div key={m} style={{ padding: 12, borderRadius: 12, textAlign: "center", background: hit ? `${C.yellow}10` : C.dim, border: `1px solid ${hit ? C.yellow + "44" : C.border}` }}>
                  <div style={{ fontSize: 22, marginBottom: 5 }}>{hit ? "⭐" : "☆"}</div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 14, color: hit ? C.yellow : C.muted }}>${m >= 1000 ? (m / 1000) + "k" : m}</div>
                  <div style={{ fontSize: 9, color: hit ? C.yellow : C.muted, marginTop: 2 }}>{hit ? "Achieved ✓" : `$${(m - savings).toLocaleString()} to go`}</div>
                </div>;
              })}
            </div>
          </Card>
        </>}

        {/* INVESTMENTS */}
        {tab === "investments" && <>
          <div style={{ marginBottom: 18 }}><h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: C.text }}>Investments</h2><p style={{ fontSize: 13, color: C.muted, marginTop: 4 }}>${Math.round(invAmt).toLocaleString()}/mo · {(pr.rate * 100).toFixed(0)}% annual return</p></div>
          <Card glow="rgba(124,109,250,.15)" style={{ textAlign: "center" }}>
            <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 8 }}>Monthly Investment</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 44, letterSpacing: "-.05em", color: C.aL }}>${dInv.toLocaleString()}</div>
            <p style={{ fontSize: 10, color: C.muted, marginTop: 8, opacity: .7 }}>Educational only — not financial advice.</p>
          </Card>
          <Card>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 12 }}>Risk Tolerance</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 10 }}>
              {Object.entries(RISK).map(([k, r]) => (
                <button key={k} onClick={() => setRisk(k)} style={{ padding: "12px 4px", borderRadius: 12, cursor: "pointer", border: `1px solid ${risk === k ? r.c : C.border}`, background: risk === k ? `${r.c}18` : "transparent", display: "flex", flexDirection: "column", alignItems: "center", gap: 5, transition: "all .2s" }}>
                  <span style={{ fontSize: 20 }}>{r.emoji}</span>
                  <div style={{ fontSize: 10, fontWeight: 600, color: risk === k ? r.c : C.muted }}>{r.l}</div>
                  <div style={{ fontSize: 9, color: C.muted, opacity: .7 }}>{(r.rate * 100).toFixed(0)}%/yr</div>
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11, color: C.muted, padding: "8px 10px", background: C.dim, borderRadius: 8 }}>{pr.mix}</div>
          </Card>
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.text }}>5-Year Projection</span>
              <div style={{ display: "flex", gap: 10, fontSize: 10 }}><span style={{ color: C.aL }}>■ Portfolio</span><span style={{ color: C.green }}>■ Savings</span></div>
            </div>
            <div style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.green} stopOpacity={.25} /><stop offset="95%" stopColor={C.green} stopOpacity={0} /></linearGradient>
                    <linearGradient id="gp" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.accent} stopOpacity={.3} /><stop offset="95%" stopColor={C.accent} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
                  <XAxis dataKey="label" tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={fmt} />
                  <Tooltip content={<TT />} />
                  <Area type="monotone" dataKey="Savings" stroke={C.green} strokeWidth={2} fill="url(#gs)" dot={false} isAnimationActive={false} />
                  <Area type="monotone" dataKey="Portfolio" stroke={C.aL} strokeWidth={2} fill="url(#gp)" dot={false} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>}

        {/* FUTURE / TIME MACHINE */}
        {tab === "future" && <>
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(251,191,36,.15)", border: "1px solid rgba(251,191,36,.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🔮</div>
              <h2 style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: C.text }}>Time Machine</h2>
              <Tag color={C.yellow}>New</Tag>
            </div>
            <p style={{ fontSize: 13, color: C.muted }}>Tweak habits — watch your net worth update live.</p>
          </div>
          <Card glow="rgba(251,191,36,.08)">
            {[
              { label: "Your current age", value: curAge, min: 18, max: 64, color: C.muted, onChange: v => { setCurAge(v); if (v >= tgtAge) setTgtAge(v + 1); } },
              { label: "See my future at age", value: tgtAge, min: curAge + 1, max: 80, color: C.yellow, onChange: setTgtAge },
            ].map((s, i) => {
              const pct = Math.min(((s.value - s.min) / (s.max - s.min)) * 100, 100);
              return (
                <div key={i} style={{ marginBottom: i === 0 ? 18 : 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{ fontSize: 13, color: C.muted }}>{s.label}</span>
                    <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: C.text, background: C.dim, padding: "2px 10px", borderRadius: 99, border: `1px solid ${C.border}` }}>{s.value} yrs</span>
                  </div>
                  <div style={{ position: "relative", height: 5, borderRadius: 99, background: C.dim }}>
                    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct}%`, borderRadius: 99, background: `linear-gradient(90deg,${s.color}80,${s.color})` }} />
                    <div style={{ position: "absolute", top: "50%", left: `${pct}%`, transform: "translate(-50%,-50%)", width: 16, height: 16, borderRadius: "50%", background: s.color, boxShadow: `0 0 0 3px ${s.color}28` }} />
                    <input type="range" min={s.min} max={s.max} step={1} value={s.value} onChange={e => s.onChange(+e.target.value)} style={{ position: "absolute", top: "50%", left: 0, width: "100%", height: 26, transform: "translateY(-50%)", opacity: 0, cursor: "pointer", zIndex: 10, margin: 0, padding: 0 }} />
                  </div>
                </div>
              );
            })}
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 14, padding: 10, borderRadius: 10, background: C.dim }}>
              <span style={{ fontSize: 13, color: C.muted }}>That's</span>
              <span style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: C.yellow }}>{tgtAge - curAge}</span>
              <span style={{ fontSize: 13, color: C.muted }}>years from now</span>
            </div>
          </Card>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
            <Card style={{ marginBottom: 0, textAlign: "center" }}>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 5 }}>Current Path</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: C.aL }}>{fmt(dBNW)}</div>
              <div style={{ fontSize: 9, color: C.muted, marginTop: 3 }}>at age {tgtAge}</div>
            </Card>
            <Card style={{ marginBottom: 0, textAlign: "center" }} glow={nwD > 0 ? "rgba(34,211,165,.12)" : undefined}>
              <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 5 }}>What If Path</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 20, color: nwD > 0 ? C.green : C.aL }}>{fmt(dSNW)}</div>
              <div style={{ fontSize: 9, marginTop: 3, color: nwD > 0 ? C.green : C.muted, fontWeight: 600 }}>{nwD > 0 ? `+${fmt(nwD)}` : "adjust below"}</div>
            </Card>
          </div>
          <Card>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 14 }}>✨ What If I...</div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 13px", borderRadius: 12, background: C.dim, border: `1px solid ${cutSubs ? C.green + "44" : C.border}`, marginBottom: 10 }}>
              <div><div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>Cancel all subscriptions</div><div style={{ fontSize: 10, color: C.muted, marginTop: 1 }}>+${subTotal.toFixed(0)}/mo freed up</div></div>
              <button onClick={() => setCutSubs(v => !v)} style={{ width: 42, height: 22, borderRadius: 99, border: "none", cursor: "pointer", position: "relative", padding: 0, flexShrink: 0, transition: "background .3s", background: cutSubs ? C.green : "rgba(255,255,255,.1)" }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: cutSubs ? 23 : 3, transition: "left .25s" }} />
              </button>
            </div>
            {[
              { label: `Extra savings: +$${xSave}/mo`, value: xSave, onChange: setXSave, color: C.accent },
              { label: `Extra investing: +$${xInvest}/mo`, value: xInvest, onChange: setXInvest, color: C.aL },
            ].map((s, i) => {
              const pct = Math.min((s.value / 2000) * 100, 100);
              return (
                <div key={i} style={{ padding: "11px 13px", borderRadius: 12, background: C.dim, border: `1px solid ${s.value > 0 ? s.color + "44" : C.border}`, marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span style={{ fontSize: 12, color: C.muted }}>{s.label}</span>
                  </div>
                  <div style={{ position: "relative", height: 5, borderRadius: 99, background: C.dim }}>
                    <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${pct}%`, borderRadius: 99, background: `linear-gradient(90deg,${s.color}80,${s.color})` }} />
                    <div style={{ position: "absolute", top: "50%", left: `${pct}%`, transform: "translate(-50%,-50%)", width: 16, height: 16, borderRadius: "50%", background: s.color, boxShadow: `0 0 0 3px ${s.color}28` }} />
                    <input type="range" min={0} max={2000} step={25} value={s.value} onChange={e => s.onChange(+e.target.value)} style={{ position: "absolute", top: "50%", left: 0, width: "100%", height: 26, transform: "translateY(-50%)", opacity: 0, cursor: "pointer", zIndex: 10, margin: 0, padding: 0 }} />
                  </div>
                </div>
              );
            })}
            <div style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>Strategy</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 7 }}>
              {Object.entries(RISK).map(([k, r]) => (
                <button key={k} onClick={() => setScRisk(k)} style={{ padding: "10px 4px", borderRadius: 10, cursor: "pointer", border: `1px solid ${scRisk === k ? r.c : C.border}`, background: scRisk === k ? `${r.c}18` : "transparent", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, transition: "all .2s" }}>
                  <span style={{ fontSize: 16 }}>{r.emoji}</span>
                  <div style={{ fontSize: 9, fontWeight: 600, color: scRisk === k ? r.c : C.muted }}>{r.l}</div>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: C.text }}>Net Worth Timeline</span>
              <div style={{ display: "flex", gap: 8, fontSize: 10 }}><span style={{ color: C.green }}>■ What If</span><span style={{ color: C.aL }}>■ Current</span></div>
            </div>
            <div style={{ height: 160 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={tmChart} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.aL} stopOpacity={.2} /><stop offset="95%" stopColor={C.aL} stopOpacity={0} /></linearGradient>
                    <linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={C.green} stopOpacity={.3} /><stop offset="95%" stopColor={C.green} stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.04)" />
                  <XAxis dataKey="label" tick={{ fill: C.muted, fontSize: 8 }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis tick={{ fill: C.muted, fontSize: 9 }} axisLine={false} tickLine={false} tickFormatter={fmt} />
                  <Tooltip content={<TT />} />
                  <Area type="monotone" dataKey="Current Path" stroke={C.aL} strokeWidth={2} fill="url(#gb)" dot={false} isAnimationActive={false} />
                  <Area type="monotone" dataKey="What If" stroke={C.green} strokeWidth={2} fill="url(#gw)" dot={false} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
          {lifeEvts.length > 0 && <Card>
            <div style={{ fontSize: 12, fontWeight: 600, color: C.text, marginBottom: 12 }}>⏰ Life Milestones</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {lifeEvts.map((ev, i) => {
                const nw = fv(sPMT, tmR, (ev.age - curAge) * 12) + sMS * (ev.age - curAge) * 12;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12, background: C.dim, border: `1px solid ${C.border}` }}>
                    <div style={{ width: 32, height: 32, borderRadius: 9, background: `${ev.c}15`, border: `1px solid ${ev.c}30`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 16 }}>{ev.e}</div>
                    <div style={{ flex: 1 }}><div style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{ev.l}</div><div style={{ fontSize: 10, color: C.muted }}>Age {ev.age}</div></div>
                    <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 12, color: C.green }}>{fmt(nw)}</div>
                  </div>
                );
              })}
            </div>
          </Card>}
        </>}
      </div>

      {/* AI Chat */}
      {aiOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 999, background: C.bg, display: "flex", flexDirection: "column", maxWidth: 480, margin: "0 auto" }}>
          <div style={{ height: 54, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", borderBottom: `1px solid ${C.border}`, flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button onClick={() => setAiOpen(false)} style={{ width: 32, height: 32, borderRadius: "50%", border: `1px solid ${C.border}`, background: C.dim, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, color: C.text }}>‹</button>
              <div style={{ width: 30, height: 30, borderRadius: 9, background: `linear-gradient(135deg,${C.accent},${C.aL})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15 }}>🤖</div>
              <div><div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 13, color: C.text }}>finai Advisor</div><div style={{ fontSize: 10, color: C.green }}>● Live</div></div>
            </div>
            <button onClick={() => setMsgs([{ r: "a", t: "Hey! I'm your finai advisor. Ask me anything." }])} style={{ fontSize: 11, color: C.muted, background: C.dim, border: `1px solid ${C.border}`, cursor: "pointer", padding: "4px 10px", borderRadius: 99 }}>Clear</button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
            {msgs.map((m, i) => (
              <div key={i} style={{ display: "flex", justifyContent: m.r === "u" ? "flex-end" : "flex-start", gap: 7 }}>
                {m.r === "a" && <div style={{ width: 26, height: 26, borderRadius: 8, flexShrink: 0, background: `linear-gradient(135deg,${C.accent},${C.aL})`, display: "flex", alignItems: "center", justifyContent: "center", marginTop: 2, fontSize: 13 }}>🤖</div>}
                <div style={{ maxWidth: "80%", padding: "10px 14px", borderRadius: m.r === "u" ? "16px 16px 4px 16px" : "4px 16px 16px 16px", background: m.r === "u" ? `linear-gradient(135deg,${C.accent},${C.aL})` : C.card, border: m.r === "u" ? "none" : `1px solid ${C.border}`, fontSize: 13, lineHeight: 1.6, color: m.r === "u" ? "#fff" : C.text }}>{m.t}</div>
              </div>
            ))}
            {aiLd && <div style={{ display: "flex", gap: 7 }}><div style={{ width: 26, height: 26, borderRadius: 8, background: `linear-gradient(135deg,${C.accent},${C.aL})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13 }}>🤖</div><div style={{ padding: "12px 16px", borderRadius: "4px 16px 16px 16px", background: C.card, border: `1px solid ${C.border}` }}><div style={{ display: "flex", gap: 4 }}>{[0, 1, 2].map(i => <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: C.accent, animation: `blink 1.2s ${i * .2}s infinite` }} />)}</div></div></div>}
            <div ref={botRef} />
          </div>
          <div style={{ padding: "8px 14px 0", display: "flex", gap: 6, overflowX: "auto", flexShrink: 0, scrollbarWidth: "none" }}>
            {["Am I saving enough?", "How to cut expenses?", "When can I retire?", "Best way to invest?"].map((q, i) => (
              <button key={i} onClick={() => sendAI(q)} style={{ whiteSpace: "nowrap", padding: "5px 11px", borderRadius: 99, border: `1px solid ${C.border}`, background: C.dim, color: C.muted, fontSize: 11, cursor: "pointer", flexShrink: 0 }}>{q}</button>
            ))}
          </div>
          <div style={{ padding: "8px 14px 18px", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, background: C.card, borderRadius: 14, border: `1px solid rgba(124,109,250,.3)`, padding: "5px 5px 5px 14px" }}>
              <input ref={inpRef} value={inp} onChange={e => setInp(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); sendAI(); } }} placeholder="Ask about your finances..." style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontSize: 13, color: C.text }} />
              <button onClick={() => sendAI()} disabled={!inp.trim() || aiLd} style={{ width: 34, height: 34, borderRadius: 10, border: "none", cursor: "pointer", background: inp.trim() && !aiLd ? `linear-gradient(135deg,${C.accent},${C.aL})` : "rgba(255,255,255,.07)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 14 }}>↑</button>
            </div>
          </div>
        </div>
      )}

      {/* AI pill */}
      <div style={{ position: "fixed", bottom: 68, left: "50%", transform: "translateX(-50%)", width: "calc(100% - 28px)", maxWidth: 448, zIndex: 98 }}>
        <button onClick={() => setAiOpen(true)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "rgba(15,10,30,.95)", backdropFilter: "blur(24px)", border: `1px solid rgba(124,109,250,.35)`, borderRadius: 14, padding: "10px 14px", cursor: "pointer" }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, flexShrink: 0, background: `linear-gradient(135deg,${C.accent},${C.aL})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>🤖</div>
          <span style={{ flex: 1, textAlign: "left", fontSize: 13, color: C.muted }}>Ask your AI advisor anything...</span>
          <span style={{ fontSize: 11, color: C.aL, background: `${C.accent}20`, padding: "3px 10px", borderRadius: 99, border: `1px solid ${C.accent}30`, fontWeight: 600 }}>Chat</span>
        </button>
      </div>

      {/* Tab bar */}
      <div style={{ position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)", width: "100%", maxWidth: 480, height: 60, background: "rgba(7,7,14,.98)", backdropFilter: "blur(24px)", borderTop: `1px solid ${C.border}`, display: "flex", alignItems: "center", zIndex: 100 }}>
        {TABS.map(t => {
          const a = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, border: "none", background: "transparent", cursor: "pointer", padding: "6px 0" }}>
              <div style={{ width: 36, height: 26, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: a ? `${t.c}22` : "transparent", transition: "all .2s", fontSize: 16 }}>{t.e}</div>
              <span style={{ fontSize: 9, fontWeight: a ? 600 : 400, color: a ? t.c : C.muted }}>{t.label}</span>
              {a && <div style={{ width: 3, height: 3, borderRadius: "50%", background: t.c }} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}