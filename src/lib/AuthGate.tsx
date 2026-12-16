import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { loadKaraCloudState } from "./cloudSync";

type Profile = { display_name: string; role: "auntie" | "explorer" };

export default function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) setMessage(error.message);
      setSession(data.session);
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    let alive = true;
    if (!ready) return;
    if (!session?.user) {
      localStorage.removeItem("kara-active-user-id");
      setProfile(null);
      setCloudReady(true);
      return;
    }
    setCloudReady(false);
    (async () => {
      try {
        const { data: row, error: profileError } = await supabase
          .from("profiles")
          .select("display_name, role")
          .eq("id", session.user.id)
          .single();
        if (profileError) throw profileError;
        if (!row || !["auntie", "explorer"].includes(row.role)) {
          throw new Error("Akun ini belum memiliki profil Auntie atau Explorer.");
        }
        if (!alive) return;
        const activeProfile = row as Profile;
        localStorage.setItem("kara-active-user-id", session.user.id);
        setProfile(activeProfile);

        const cloud = await loadKaraCloudState();
        if (!alive) return;
        const key = (name: string) => `kara:${session.user.id}:${name}`;
        if (cloud) {
          localStorage.setItem(key("kara-xp"), JSON.stringify(cloud.xp ?? 0));
          localStorage.setItem(key("kara-coins"), JSON.stringify(cloud.coins ?? 0));
          localStorage.setItem(key("kara-done"), JSON.stringify(cloud.done ?? []));
          localStorage.setItem(key("kara-decor"), JSON.stringify(cloud.decor ?? []));
          localStorage.setItem(key("kara-room-placements"), JSON.stringify(cloud.roomPlacements ?? []));
          localStorage.setItem(key("kara-journal"), JSON.stringify(cloud.entries ?? []));
          localStorage.setItem(key("kara-auntie-letters"), JSON.stringify(cloud.auntieLetters ?? []));
          localStorage.setItem(key("kara-grand-treasure-claimed"), JSON.stringify(cloud.grandTreasureClaimed ?? false));
          localStorage.setItem(key("kara-sound-enabled"), JSON.stringify(cloud.soundEnabled ?? true));
        }
      } catch (error) {
        console.error("Could not load Kara profile/cloud state:", error);
        if (alive) {
          setProfile(null);
          localStorage.removeItem("kara-active-user-id");
          setMessage(error instanceof Error ? error.message : "Profil atau data cloud belum bisa dimuat.");
        }
      } finally {
        if (alive) setCloudReady(true);
      }
    })();
    return () => { alive = false; };
  }, [ready, session?.user.id]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        setMessage("Akun dibuat. Auntie perlu menyiapkan profil akses sebelum akun bisa masuk.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Tidak bisa memproses akun saat ini.");
    } finally { setBusy(false); }
  }

  if (!ready || (session && !cloudReady)) return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">⚛️</div><h1>KARA'S DISCOVERY LAB</h1><p>Menyiapkan ruang penjelajahan…</p></section></div>;
  if (session && !profile) return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">🔐</div><h1>Akses belum siap</h1><p>{message || "Profil akun belum ditemukan."}</p><button onClick={() => { void supabase.auth.signOut(); }}>Keluar</button></section></div>;
  if (!session) return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">⚛️🔭</div><div className="kicker">A PRIVATE LITTLE UNIVERSE</div><h1>KARA'S DISCOVERY LAB</h1><p>Masuk untuk menyimpan petualangan dan kenangan dengan aman.</p><form onSubmit={submit}><label>Email</label><input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email akun"/><label>Password</label><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"/><button disabled={busy}>{busy ? "Memproses…" : mode === "login" ? "Masuk / Sign in" : "Buat akun / Create account"}</button></form><button className="secondary" onClick={()=>{setMode(mode === "login" ? "signup" : "login");setMessage("");}}>{mode === "login" ? "Belum punya akun? Buat akun" : "Sudah punya akun? Masuk"}</button>{message && <p className="auth-message">{message}</p>}<small>Gunakan akun Auntie atau akun Explorer yang sudah disiapkan.</small></section></div>;
  return <>{children}<div className="account-chip">{activeProfile.display_name} · {activeProfile.role === "auntie" ? "Auntie" : "Kara"}</div><button className="signout-button" onClick={()=>{void supabase.auth.signOut();}}>Keluar</button></>;
}
