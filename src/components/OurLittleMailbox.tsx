import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Role = "auntie" | "kara";
type Mail = { id:string; sender_role:Role; recipient_role:Role; subject:string; body:string; created_at:string; read_at:string|null; reply_to:string|null };

export default function OurLittleMailbox() {
  const [email,setEmail]=useState("");
  const [role,setRole]=useState<Role|null>(null);
  const [userId,setUserId]=useState("");
  const [sessionEmail,setSessionEmail]=useState("");
  const [mail,setMail]=useState<Mail[]>([]);
  const [subject,setSubject]=useState("");
  const [body,setBody]=useState("");
  const [replyTo,setReplyTo]=useState<string|null>(null);
  const [notice,setNotice]=useState("Masuk dengan email yang sudah didaftarkan Auntie.");
  const [busy,setBusy]=useState(false);

  const loadMail=useCallback(async (uid:string, activeRole:Role) => {
    const {data,error}=await supabase.from("kara_mailbox_messages").select("*").order("created_at",{ascending:false});
    if(error){setNotice("Belum bisa memuat surat. Pastikan pengaturan Supabase sudah selesai.");return;}
    const rows=(data||[]) as Mail[];
    setMail(rows);
    const unread=rows.filter(m=>m.recipient_role===activeRole&&!m.read_at&&m.sender_role!==activeRole);
    for(const item of unread) await supabase.from("kara_mailbox_messages").update({read_at:new Date().toISOString()}).eq("id",item.id);
  },[]);

  useEffect(()=>{
    let alive=true;
    const init=async()=>{
      const {data:{session}}=await supabase.auth.getSession();
      if(session?.user && alive) await applyUser(session.user.id,session.user.email||"");
    };
    const applyUser=async(uid:string,mailAddress:string)=>{
      const {data,error}=await supabase.from("kara_mailbox_allowed_users").select("role").eq("email",mailAddress.toLowerCase()).maybeSingle();
      if(!alive)return;
      if(error||!data){setNotice("Email ini belum masuk daftar privat Our Little Mailbox. Minta Auntie memeriksa daftar akses.");return;}
      setUserId(uid);setSessionEmail(mailAddress);setRole(data.role as Role);setNotice("Mailbox tersambung. Surat hanya terlihat oleh Auntie dan Kara.");
      await loadMail(uid,data.role as Role);
    };
    void init();
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
      if(session?.user) void applyUser(session.user.id,session.user.email||"");
      else {setRole(null);setUserId("");setSessionEmail("");setMail([]);}
    });
    return ()=>{alive=false;subscription.unsubscribe();};
  },[loadMail]);

  useEffect(()=>{ if(!role||!userId)return; const timer=window.setInterval(()=>{void loadMail(userId,role);},15000); return ()=>window.clearInterval(timer); },[role,userId,loadMail]);

  async function signIn(){
    if(!email.trim())return;
    setBusy(true);setNotice("Mengirim tautan masuk...");
    const {error}=await supabase.auth.signInWithOtp({email:email.trim().toLowerCase(),options:{emailRedirectTo:window.location.origin+window.location.pathname}});
    setNotice(error?error.message:"Tautan masuk sudah dikirim. Buka email ini di perangkat yang sedang digunakan.");
    setBusy(false);
  }
  async function send(){
    if(!role||!subject.trim()||!body.trim())return;
    setBusy(true);
    const {error}=await supabase.from("kara_mailbox_messages").insert({sender_id:userId,sender_role:role,recipient_role:role==="auntie"?"kara":"auntie",subject:subject.trim(),body:body.trim(),reply_to:replyTo});
    if(error)setNotice("Surat belum terkirim. Periksa koneksi dan pengaturan database.");
    else {setSubject("");setBody("");setReplyTo(null);setNotice("Surat terkirim 💌");await loadMail(userId,role);}
    setBusy(false);
  }
  const incoming=mail.filter(m=>m.recipient_role===role);
  const outgoing=mail.filter(m=>m.sender_role===role);
  return <section className="panel mailbox-panel">
    <div className="kicker">PRIVATE • JUST FOR TWO HEARTS</div><h2>💌 Our Little Mailbox</h2>
    <p>Tempat Auntie dan Kara saling mengirim cerita, kabar, dan balasan kecil.</p>
    {!role ? <div className="mailbox-login"><label>Email terdaftar</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="nama@email.com"/><button disabled={busy||!email.trim()} onClick={signIn}>{busy?"Mengirim...":"Kirim magic link ✨"}</button><small>{notice}</small></div> : <>
      <div className="mailbox-status">Masuk sebagai <b>{role==="auntie"?"Auntie":"Kara"}</b> · {sessionEmail}<button className="secondary" onClick={()=>supabase.auth.signOut()}>Keluar</button></div>
      <div className="mailbox-compose"><h3>{replyTo?"Tulis balasan":"Tulis surat baru"} ✍️</h3><input value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Judul surat"/><textarea rows={4} value={body} onChange={e=>setBody(e.target.value)} placeholder="Hai, aku mau cerita..."/><button disabled={busy||!subject.trim()||!body.trim()} onClick={send}>{busy?"Mengirim...":"Kirim surat 💌"}</button><small>{notice}</small></div>
      <h3>Surat masuk ({incoming.length})</h3>{incoming.map(m=><article className="entry mailbox-letter" key={m.id}><b>{m.sender_role==="auntie"?"💙 Dari Auntie":"🌷 Dari Kara"} · {m.subject}</b><small>{new Date(m.created_at).toLocaleString("id-ID")}{m.read_at?" · Sudah dibaca":" · Baru"}</small><p>{m.body}</p><button className="secondary" onClick={()=>{setReplyTo(m.id);setSubject("Re: "+m.subject);setBody("");window.scrollTo({top:document.body.scrollHeight,behavior:"smooth"});}}>Balas surat ↩</button></article>)}{incoming.length===0&&<p className="muted">Belum ada surat masuk. Kotak surat sedang menunggu. 🕊️</p>}
      <details className="mailbox-outbox"><summary>Surat terkirim ({outgoing.length})</summary>{outgoing.map(m=><article className="entry" key={m.id}><b>{m.subject}</b><small>{new Date(m.created_at).toLocaleString("id-ID")}</small><p>{m.body}</p></article>)}</details>
      <button className="secondary" onClick={()=>loadMail(userId,role)}>Periksa surat baru ↻</button>
    </>}
  </section>;
}
