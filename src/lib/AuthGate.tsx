import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { loadKaraCloudState } from "./cloudSync";

type Profile = { display_name: string; role: "auntie" | "explorer" };

export default function AuthGate({ children }: { children: ReactNode }) {
  const [session,setSession]=useState<Session|null>(null);
  const [ready,setReady]=useState(false);
  const [cloudReady,setCloudReady]=useState(false);
  const [profile,setProfile]=useState<Profile|null>(null);
  const [mode,setMode]=useState<"auntie"|"kara">("auntie");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [username,setUsername]=useState("kara");
  const [pin,setPin]=useState("");
  const [newPin,setNewPin]=useState("");
  const [confirmPin,setConfirmPin]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");

  useEffect(()=>{
    let alive=true;
    supabase.auth.getSession().then(({data,error})=>{if(!alive)return;if(error)setMessage(error.message);setSession(data.session);setReady(true);});
    const {data:listener}=supabase.auth.onAuthStateChange((_event,next)=>{if(alive)setSession(next);});
    return ()=>{alive=false;listener.subscription.unsubscribe();};
  },[]);

  useEffect(()=>{
    let alive=true;
    if(!ready)return;
    if(!session?.user){localStorage.removeItem("kara-active-user-id");setProfile(null);setCloudReady(true);return;}
    setCloudReady(false);
    (async()=>{
      try{
        const {data:row,error:profileError}=await supabase.from("profiles").select("display_name,role").eq("id",session.user.id).single();
        if(profileError)throw new Error("Profil gagal dibaca: "+profileError.message);
        if(!row||!["auntie","explorer"].includes(row.role))throw new Error("Profil akun tidak ditemukan atau role tidak valid.");
        const activeProfile=row as Profile;
        if(!alive)return;
        localStorage.setItem("kara-active-user-id",session.user.id);
        setProfile(activeProfile);
        setMessage("");
        try{
          const cloud=await loadKaraCloudState();
          if(!alive)return;
          const key=(name:string)=>`kara:${session.user.id}:${name}`;
          if(cloud){
            localStorage.setItem(key("kara-xp"),JSON.stringify(cloud.xp??0));
            localStorage.setItem(key("kara-coins"),JSON.stringify(cloud.coins??0));
            localStorage.setItem(key("kara-done"),JSON.stringify(cloud.done??[]));
            localStorage.setItem(key("kara-decor"),JSON.stringify(cloud.decor??[]));
            localStorage.setItem(key("kara-room-placements"),JSON.stringify(cloud.roomPlacements??[]));
            localStorage.setItem(key("kara-journal"),JSON.stringify(cloud.entries??[]));
            localStorage.setItem(key("kara-auntie-letters"),JSON.stringify(cloud.auntieLetters??[]));
            localStorage.setItem(key("kara-grand-treasure-claimed"),JSON.stringify(cloud.grandTreasureClaimed??false));
            localStorage.setItem(key("kara-sound-enabled"),JSON.stringify(cloud.soundEnabled??true));
          }else{
            console.info("No cloud state exists yet for this account; local account data will be used.");
          }
        }catch(cloudError){
          const detail=cloudError instanceof Error?cloudError.message:String((cloudError as {message?:string})?.message||cloudError);
          console.error("Cloud state load failed; allowing account access:",cloudError);
          if(alive)setMessage("Data cloud belum termuat: "+detail+". Kamu tetap bisa masuk, tetapi sinkronisasi perlu diperiksa.");
        }
      }catch(error){
        const detail=error instanceof Error?error.message:String((error as {message?:string})?.message||error);
        console.error("Profile load failed:",error);
        if(alive){setProfile(null);localStorage.removeItem("kara-active-user-id");setMessage(detail||"Profil akun belum bisa dimuat.");}
      }finally{if(alive)setCloudReady(true);}
    })();
    return ()=>{alive=false;};
  },[ready,session?.user.id]);

  async function submit(event:FormEvent){
    event.preventDefault();setBusy(true);setMessage("");
    try{
      if(mode==="auntie"){
        const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(error)throw error;
      }else{
        const {data,error}=await supabase.functions.invoke("kara-pin-auth",{body:{action:"login",username,pin}});
        if(error)throw error;
        if(data?.error)throw new Error(data.error);
        const {error:verifyError}=await supabase.auth.verifyOtp({token_hash:data.token_hash,type:"magiclink"});
        if(verifyError)throw verifyError;
        setPin("");
      }
    }catch(error){setMessage(error instanceof Error?error.message:"Tidak bisa masuk. Periksa kembali data login.");}
    finally{setBusy(false);}
  }

  async function savePin(event:FormEvent){
    event.preventDefault();setMessage("");
    if(newPin!==confirmPin){setMessage("PIN dan konfirmasi belum sama.");return;}
    if(!/^\d{8}$/.test(newPin)){setMessage("PIN harus tepat 8 digit.");return;}
    setBusy(true);
    try{
      const {data,error}=await supabase.functions.invoke("kara-pin-auth",{body:{action:"set_pin",pin:newPin}});
      if(error)throw error;
      if(data?.error)throw new Error(data.error);
      setMessage("PIN Kara berhasil disimpan dengan aman. Sekarang Kara bisa login menggunakan username kara.");
      setNewPin("");setConfirmPin("");
    }catch(error){setMessage(error instanceof Error?error.message:"PIN belum berhasil disimpan.");}
    finally{setBusy(false);}
  }

  if(!ready||(session&&!cloudReady))return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">⚛️</div><h1>KARA'S DISCOVERY LAB</h1><p>Menyiapkan ruang penjelajahan…</p></section></div>;
  if(session&&!profile)return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">🔐</div><h1>Akses belum siap</h1><p>{message||"Profil akun belum ditemukan."}</p><button onClick={()=>{void supabase.auth.signOut();}}>Keluar</button></section></div>;
  if(!session)return <div className="auth-screen"><section className="auth-card"><div className="big-emoji">⚛️🔭</div><div className="kicker">A PRIVATE LITTLE UNIVERSE</div><h1>KARA'S DISCOVERY LAB</h1><p>Masuk untuk menyimpan petualangan dan surat secara privat.</p>
    <div className="choice-row"><button className={mode==="auntie"?"":"secondary"} type="button" onClick={()=>{setMode("auntie");setMessage("");}}>Auntie</button><button className={mode==="kara"?"":"secondary"} type="button" onClick={()=>{setMode("kara");setMessage("");}}>Kara</button></div>
    <form onSubmit={submit}>
      {mode==="auntie"?<><label>Email Auntie</label><input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email akun Auntie"/><label>Password</label><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"/></>:<><label>Username</label><input autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username Kara"/><label>PIN 8 digit</label><input inputMode="numeric" pattern="[0-9]{8}" maxLength={8} autoComplete="current-password" required value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,8))} placeholder="••••••••"/></>}
      <button disabled={busy}>{busy?"Memeriksa…":mode==="auntie"?"Masuk sebagai Auntie":"Masuk sebagai Kara"}</button>
    </form>{message&&<p className="auth-message">{message}</p>}<small>{mode==="kara"?"Jika PIN belum disiapkan, Auntie perlu masuk dan membuat PIN Kara terlebih dahulu.":"Akun Auntie menggunakan email yang sudah terdaftar."}</small>
  </section></div>;
  return <>{children}<div className="account-chip">{profile?.display_name} · {profile?.role==="auntie"?"Auntie":"Kara"}</div>{message&&<div role="status" style={{position:"fixed",top:"62px",left:"12px",right:"12px",zIndex:9998,background:"#fff4d8",color:"#684b12",padding:"10px 14px",borderRadius:"12px",fontSize:"13px"}}>{message}</div>}{profile?.role==="auntie"&&<details className="pin-settings" style={{position:"fixed",top:"112px",right:"12px",zIndex:9999,width:"min(320px, calc(100vw - 24px))",background:"#fffdf6",border:"2px solid #d7e5f5",borderRadius:"14px",padding:"12px",boxShadow:"0 6px 24px rgba(20,50,90,.2)"}}><summary style={{cursor:"pointer",fontWeight:700,color:"#204675"}}>🔐 Atur PIN login Kara</summary><form onSubmit={savePin} style={{display:"grid",gap:"8px",marginTop:"12px"}}><label>PIN baru (8 digit)</label><input inputMode="numeric" pattern="[0-9]{8}" maxLength={8} required value={newPin} onChange={e=>setNewPin(e.target.value.replace(/\D/g,"").slice(0,8))}/><label>Ulangi PIN</label><input inputMode="numeric" pattern="[0-9]{8}" maxLength={8} required value={confirmPin} onChange={e=>setConfirmPin(e.target.value.replace(/\D/g,"").slice(0,8))}/><button disabled={busy||newPin.length!==8||confirmPin.length!==8}>Simpan PIN Kara</button></form>{message&&<small>{message}</small>}</details>}<button className="signout-button" onClick={()=>{void supabase.auth.signOut();}}>Keluar</button></>;
}
