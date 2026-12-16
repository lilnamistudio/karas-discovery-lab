import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type Role = "auntie" | "kara";
type Post = { id:string; author_role:Role; body:string; image_url:string|null; created_at:string };
type Comment = { id:string; post_id:string; author_role:Role; body:string; created_at:string };

export default function OurLittleMailbox() {
  const [role,setRole]=useState<Role|null>(null);
  const [posts,setPosts]=useState<Post[]>([]);
  const [comments,setComments]=useState<Comment[]>([]);
  const [draft,setDraft]=useState("");
  const [imageUrl,setImageUrl]=useState("");
  const [commentDrafts,setCommentDrafts]=useState<Record<string,string>>({});
  const [notice,setNotice]=useState("Masuk sebagai Auntie atau Kara untuk membuka ruang privat.");
  const [busy,setBusy]=useState(false);

  const refresh=useCallback(async()=>{
    const {data:{user},error:userError}=await supabase.auth.getUser();
    if(userError||!user){setRole(null);return;}
    const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",user.id).single();
    if(profileError||!profile){setRole(null);setNotice("Profil akun belum ditemukan.");return;}
    const activeRole:Role=profile.role==="auntie"?"auntie":"kara";
    if(!["auntie","explorer"].includes(profile.role)){setRole(null);setNotice("Akun ini tidak memiliki akses ke ruang privat.");return;}
    setRole(activeRole);
    const {data:postRows,error:postError}=await supabase.from("kara_wall_posts").select("*").order("created_at",{ascending:false});
    if(postError){setNotice("Feed belum siap. Coba muat ulang sebentar lagi.");return;}
    setPosts((postRows||[]) as Post[]);
    const {data:commentRows,error:commentError}=await supabase.from("kara_wall_comments").select("*").order("created_at",{ascending:true});
    if(commentError){setNotice("Komentar belum bisa dimuat.");return;}
    setComments((commentRows||[]) as Comment[]);
    setNotice("Ruang Auntie dan Kara siap 💌");
  },[]);

  useEffect(()=>{
    void refresh();
    const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>{void refresh();});
    const timer=window.setInterval(()=>{void refresh();},15000);
    return ()=>{subscription.unsubscribe();window.clearInterval(timer);};
  },[refresh]);

  async function publish(){
    if(!role||!draft.trim())return;
    setBusy(true);
    const {error}=await supabase.from("kara_wall_posts").insert({author_role:role,body:draft.trim(),image_url:imageUrl.trim()||null});
    setBusy(false);
    if(error){setNotice("Postingan belum terkirim. Periksa koneksi lalu coba lagi.");return;}
    setDraft("");setImageUrl("");setNotice("Cerita berhasil dibagikan 💌");await refresh();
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
    <p>Ruang kecil Auntie dan Kara untuk berbagi cerita, foto, pertanyaan, dan komentar.</p>
    {!role ? <div className="mailbox-status">{notice}<p>Masuk menggunakan akun yang sudah disiapkan.</p></div> : <>
      <div className="mailbox-compose">
        <h3>✍️ Bagikan cerita</h3>
        <textarea rows={4} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={role==="auntie"?"Hai Kara, hari ini Auntie mau cerita...":"Hai Auntie! Hari ini aku..."}/>
        <input value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="Link foto (opsional)"/>
        <button disabled={busy||!draft.trim()} onClick={publish}>{busy?"Mengirim...":"Posting cerita 💌"}</button>
      </div>
      <div className="wall-feed">
        {posts.map(post=><article className="entry wall-post" key={post.id}>
          <div className="wall-post-author"><b>{post.author_role==="auntie"?"💙 Auntie":"🌷 Kara"}</b><small>{new Date(post.created_at).toLocaleString("id-ID")}</small></div>
          <p>{post.body}</p>
          {post.image_url&&<a href={post.image_url} target="_blank" rel="noreferrer"><img className="wall-photo" src={post.image_url} alt="Foto dalam postingan"/></a>}
          <div className="wall-comments"><b>💬 Komentar ({comments.filter(c=>c.post_id===post.id).length})</b>
            {comments.filter(c=>c.post_id===post.id).map(c=><div className="wall-comment" key={c.id}><b>{c.author_role==="auntie"?"💙 Auntie":"🌷 Kara"}</b><span>{c.body}</span><small>{new Date(c.created_at).toLocaleString("id-ID")}</small></div>)}
            <textarea rows={2} value={commentDrafts[post.id]||""} onChange={e=>setCommentDrafts(old=>({...old,[post.id]:e.target.value}))} placeholder="Tulis komentar..."/>
            <button className="secondary" disabled={busy||!commentDrafts[post.id]?.trim()} onClick={()=>void comment(post.id)}>Kirim komentar ↗</button>
          </div>
        </article>)}
        {posts.length===0&&<p className="muted">Belum ada cerita. Jadilah yang pertama membagikan sesuatu! 🌱</p>}
      </div>
      <button className="secondary" onClick={()=>void refresh()}>Muat ulang ↻</button>
      <small>{notice}</small>
    </>}
  </section>;
}
