import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Role = "auntie" | "kara";
type Post = { id:string; author_role:Role; body:string; image_url:string|null; display_image_url?:string|null; created_at:string };
type Comment = { id:string; post_id:string; author_role:Role; body:string; created_at:string };
type Notice = { id:string; actor_role:Role; activity_type:string; created_at:string; read_at:string|null };

export default function OurLittleMailbox() {
  const [role,setRole]=useState<Role|null>(null);
  const [posts,setPosts]=useState<Post[]>([]);
  const [comments,setComments]=useState<Comment[]>([]);
  const [notifications,setNotifications]=useState<Notice[]>([]);
  const [draft,setDraft]=useState("");
  const [photo,setPhoto]=useState<File|null>(null);
  const [commentDrafts,setCommentDrafts]=useState<Record<string,string>>({});
  const [notice,setNotice]=useState("Masuk sebagai Auntie atau Kara untuk membuka ruang privat.");
  const [busy,setBusy]=useState(false);

  const refresh=useCallback(async()=>{
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setRole(null);return;}
    const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",user.id).single();
    if(profileError||!profile||!["auntie","explorer"].includes(profile.role)){setRole(null);setNotice("Akun ini belum memiliki akses ke ruang privat.");return;}
    const activeRole:Role=profile.role==="auntie"?"auntie":"kara";
    setRole(activeRole);
    const {data:postRows,error:postError}=await supabase.from("kara_wall_posts").select("*").order("created_at",{ascending:false});
    if(postError){setNotice("Feed belum siap. Periksa koneksi atau kebijakan akses database.");return;}
    const signedPosts=await Promise.all((postRows||[]).map(async(row:any)=>{
      if(!row.image_url)return {...row,display_image_url:null};
      if(row.image_url.startsWith("http"))return {...row,display_image_url:row.image_url};
      const {data}=await supabase.storage.from("kara-memories").createSignedUrl(row.image_url,3600);
      return {...row,display_image_url:data?.signedUrl??null};
    }));
    const {data:commentRows,error:commentError}=await supabase.from("kara_wall_comments").select("*").order("created_at",{ascending:true});
    if(commentError){setNotice("Komentar belum bisa dimuat.");return;}
    setPosts(signedPosts as Post[]);
    setComments((commentRows||[]) as Comment[]);
    const {data:noticeRows}=await supabase.from("kara_wall_notifications").select("id,actor_role,activity_type,created_at,read_at").order("created_at",{ascending:false}).limit(20);
    setNotifications((noticeRows||[]) as Notice[]);
    setNotice("Ruang Auntie dan Kara siap 💌");
  },[]);

  useEffect(()=>{
    void refresh();
    const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void refresh();});
    const timer=window.setInterval(()=>{void refresh();},10000);
    const channel=supabase.channel("kara-private-wall")
      .on("postgres_changes",{event:"*",schema:"public",table:"kara_wall_posts"},()=>{void refresh();})
      .on("postgres_changes",{event:"*",schema:"public",table:"kara_wall_comments"},()=>{void refresh();})
      .subscribe();
    return ()=>{subscription.unsubscribe();window.clearInterval(timer);void supabase.removeChannel(channel);};
  },[refresh]);

  async function publish(){
    if(!role||!draft.trim())return;
    setBusy(true);
    let imagePath:string|null=null;
    if(photo){
      const {data:{user}}=await supabase.auth.getUser();
      if(!user){setBusy(false);setNotice("Sesi login berakhir. Silakan masuk lagi.");return;}
      const safeExt=photo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg";
      const path=`${user.id}/${Date.now()}.${safeExt}`;
      const {error:uploadError}=await supabase.storage.from("kara-memories").upload(path,photo,{upsert:false,contentType:photo.type});
      if(uploadError){setBusy(false);setNotice("Foto belum berhasil diunggah. Coba foto yang lebih kecil.");return;}
      imagePath=path;
    }
    const {error}=await supabase.from("kara_wall_posts").insert({author_role:role,body:draft.trim(),image_url:imagePath});
    setBusy(false);
    if(error){if(imagePath)await supabase.storage.from("kara-memories").remove([imagePath]);setNotice("Postingan belum terkirim. Periksa koneksi lalu coba lagi.");return;}
    setDraft("");setPhoto(null);setNotice("Cerita berhasil dibagikan 💌");await refresh();
  }

  async function comment(postId:string){
    const body=commentDrafts[postId]?.trim();
    if(!role||!body)return;
    setBusy(true);
    const {error}=await supabase.from("kara_wall_comments").insert({post_id:postId,author_role:role,body});
    setBusy(false);
    if(error){setNotice("Komentar belum terkirim. Coba lagi sebentar.");return;}
    setCommentDrafts(old=>({...old,[postId]:""}));setNotice("Komentar terkirim 💬");await refresh();
  }

  return <section className="panel mailbox-panel">
    <div className="kicker">A PRIVATE SPACE FOR TWO</div><h2>💌 Our Little Mailbox</h2>
    <p>Ruang kecil Auntie dan Kara untuk berbagi surat, permintaan, foto, dan balasan.</p>
    {!role ? <div className="mailbox-status">{notice}<p>Masuk menggunakan akun yang sudah disiapkan.</p></div> : <>
      {notifications.length>0&&<div className="mailbox-notifications"><h3>🔔 Aktivitas terbaru</h3>{notifications.slice(0,5).map(n=><div className="wall-comment" key={n.id}><b>{n.actor_role==="auntie"?"💙 Auntie":"🌷 Kara"}</b><span>{n.activity_type==="new_post"?"membagikan surat baru":"membalas sebuah surat"}</span><small>{new Date(n.created_at).toLocaleString("id-ID")}</small></div>)}</div>}
      <div className="mailbox-compose">
        <h3>✍️ Tulis surat atau permintaan</h3>
        <textarea rows={4} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={role==="auntie"?"Hai Kara, hari ini Auntie mau cerita...":"Hai Auntie! Aku ingin meminta sesuatu..."}/>
        <label className="upload-button">📷 Lampirkan foto<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e=>setPhoto(e.target.files?.[0]||null)}/></label>
        {photo&&<small>{photo.name} · {(photo.size/1024/1024).toFixed(1)} MB</small>}
        <button disabled={busy||!draft.trim()||!!photo&&photo.size>10*1024*1024} onClick={()=>void publish()}>{busy?"Mengirim...":"Kirim surat 💌"}</button>
        {photo&&photo.size>10*1024*1024&&<small>Ukuran foto maksimal 10 MB.</small>}
      </div>
      <div className="wall-feed">
        {posts.map(post=><article className="entry wall-post" key={post.id}>
          <div className="wall-post-author"><b>{post.author_role==="auntie"?"💙 Auntie":"🌷 Kara"}</b><small>{new Date(post.created_at).toLocaleString("id-ID")}</small></div>
          <p>{post.body}</p>
          {post.display_image_url&&<a href={post.display_image_url} target="_blank" rel="noreferrer"><img className="wall-photo" src={post.display_image_url} alt="Foto dalam surat"/></a>}
          <div className="wall-comments"><b>💬 Balasan ({comments.filter(c=>c.post_id===post.id).length})</b>
            {comments.filter(c=>c.post_id===post.id).map(c=><div className="wall-comment" key={c.id}><b>{c.author_role==="auntie"?"💙 Auntie":"🌷 Kara"}</b><span>{c.body}</span><small>{new Date(c.created_at).toLocaleString("id-ID")}</small></div>)}
            <textarea rows={2} value={commentDrafts[post.id]||""} onChange={e=>setCommentDrafts(old=>({...old,[post.id]:e.target.value}))} placeholder="Tulis balasan..."/>
            <button className="secondary" disabled={busy||!commentDrafts[post.id]?.trim()} onClick={()=>void comment(post.id)}>Kirim balasan ↗</button>
          </div>
        </article>)}
        {posts.length===0&&<p className="muted">Belum ada surat. Kamu bisa mulai menulis di sini! 🌱</p>}
      </div>
      <button className="secondary" onClick={()=>void refresh()}>Muat ulang ↻</button>
      <small>{notice}</small>
    </>}
  </section>;
}
