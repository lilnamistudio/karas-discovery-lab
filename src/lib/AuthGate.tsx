import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { loadKaraCloudState } from "./cloudSync";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      if (data.session) {
        setSession(data.session);
        try {
          const cloud = await loadKaraCloudState();
          if (cloud) {
            localStorage.setItem("kara-xp", JSON.stringify(cloud.xp ?? 0));
            localStorage.setItem("kara-coins", JSON.stringify(cloud.coins ?? 0));
            localStorage.setItem("kara-done", JSON.stringify(cloud.done ?? []));
            localStorage.setItem("kara-decor", JSON.stringify(cloud.decor ?? []));
            localStorage.setItem("kara-journal", JSON.stringify(cloud.entries ?? []));
          }
        } catch (error) {
          console.error("Could not load Kara cloud state:", error);
          setMessage("Belum bisa memuat data cloud. Cek tabel dan aturan akses Supabase.");
        }
      }
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      if (!nextSession) setReady(true);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setMessage("Akun dibuat. Jika konfirmasi email aktif, cek inbox untuk verifikasi sebelum masuk.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tidak bisa memproses akun saat ini.");
    } finally { setBusy(false); }
  }

  if (!ready) return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">⚛️</div><h1>KARA'S DISCOVERY LAB</h1><p>Menyiapkan ruang penjelajahan Kara…</p></section></div>;
  if (!session) return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">⚛️🔭</div><div className="kicker">A PRIVATE LITTLE UNIVERSE</div><h1>KARA'S DISCOVERY LAB</h1><p>Masuk untuk menyimpan petualangan dan kenangan dengan aman.</p><form onSubmit={submit}><label>Email</label><input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email akun"/><label>Password</label><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Minimal 6 karakter"/><button disabled={busy}>{busy ? "Memproses…" : mode === "login" ? "Masuk / Sign in" : "Buat akun / Create account"}</button></form><button className="secondary" onClick={()=>{setMode(mode === "login" ? "signup" : "login");setMessage("")}}>{mode === "login" ? "Belum punya akun? Buat akun" : "Sudah punya akun? Masuk"}</button>{message && <p className="auth-message">{message}</p>}<small>Gunakan akun Auntie yang sudah dibuat. Akun Kara bisa dibuat setelah Auntie siap.</small></section></div>;
  return <>{children}<button className="signout-button" onClick={()=>supabase.auth.signOut()}>Keluar</button></>;
}
