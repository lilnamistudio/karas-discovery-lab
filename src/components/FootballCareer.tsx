import { useEffect, useRef, useState } from "react";

type CareerSave = { playerName:string; position:string; level:number; wins:number; played:number };
type Point = {x:number;y:number};
const STORAGE_KEY = "kara-football-career-v1";
const initial:CareerSave = {playerName:"Kara",position:"Striker",level:1,wins:0,played:0};
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const targetFor=(level:number)=>Math.min(1+Math.floor((level-1)/2),5);
const stageFor=(level:number)=>level<3?"Rookie Academy":level<6?"Youth League":level<10?"Junior Club":level<15?"National Youth":level<22?"Pro League":"World Champion Road";

export default function FootballCareer({onReward}:{onReward:(xp:number,coins:number)=>void}) {
  const [save,setSave]=useState<CareerSave>(()=>{try{const raw=localStorage.getItem(STORAGE_KEY);return raw?{...initial,...JSON.parse(raw)}:initial;}catch{return initial;}});
  const [nameDraft,setNameDraft]=useState(save.playerName);
  const [positionDraft,setPositionDraft]=useState(save.position);
  const [created,setCreated]=useState(()=>{try{return Boolean(localStorage.getItem(STORAGE_KEY));}catch{return false;}});
  const [status,setStatus]=useState<"ready"|"playing"|"won"|"lost">("ready");
  const [player,setPlayer]=useState<Point>({x:50,y:82});
  const [ball,setBall]=useState<Point>({x:50,y:78});
  const [keeperX,setKeeperX]=useState(50);
  const keeperDirection=useRef(1);
  const [score,setScore]=useState(0);
  const [timeLeft,setTimeLeft]=useState(60);
  const [message,setMessage]=useState("Tekan PLAY MATCH untuk mulai. Gerakkan pemain mendekati bola, lewati lawan, lalu tembak!");
  const [lastAction,setLastAction]=useState("READY");
  const target=targetFor(save.level);
  useEffect(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(save));}catch{}},[save]);
  useEffect(()=>{
    if(status!=="playing")return;
    const timer=window.setInterval(()=>setTimeLeft(t=>{if(t<=1){setStatus("lost");setMessage("Waktu habis! Coba strategi lain dan ulangi pertandingan. 💪");return 0;}return t-1;}),1000);
    const keeper=window.setInterval(()=>setKeeperX(x=>{const next=x+keeperDirection.current*(1.3+Math.min(save.level,18)*.13);if(next>82||next<18)keeperDirection.current*=-1;return clamp(next,18,82);}),90);
    return ()=>{window.clearInterval(timer);window.clearInterval(keeper);};
  },[status,save.level]);
  function startMatch(){
    setScore(0);setTimeLeft(60);setPlayer({x:50,y:82});setBall({x:50,y:78});setKeeperX(50);keeperDirection.current=1;setLastAction("KICK OFF");setMessage("Pertandingan dimulai! Dekati bola dan cari ruang untuk menembak.");setStatus("playing");
  }
  function move(dx:number,dy:number){
    if(status!=="playing")return;
    setPlayer(p=>{const next={x:clamp(p.x+dx,8,92),y:clamp(p.y+dy,22,91)};setBall(b=>{const distance=Math.hypot(b.x-p.x,b.y-p.y);return distance<13?{x:next.x,y:next.y-4}:b;});return next;});
    setLastAction("DRIBBLING");
  }
  function shoot(){
    if(status!=="playing")return;
    const distance=Math.hypot(ball.x-player.x,ball.y-player.y);
    if(distance>15){setMessage("Bola masih jauh! Gerakkan pemain mendekati bola dulu. ⚽");setLastAction("CHASE THE BALL");return;}
    if(player.y>65){setMessage("Masih terlalu jauh dari gawang! Giring bola melewati pemain bertahan dulu.");setLastAction("KEEP DRIBBLING");return;}
    const blocked=Math.abs(ball.x-keeperX)<(10+Math.min(save.level,15)*.45);
    if(blocked){setMessage("DITANGKAP KIPER! 😮 Coba arahkan tembakan ke sisi gawang yang kosong.");setLastAction("SAVED");setBall({x:50,y:player.y-5});return;}
    const nextScore=score+1;setScore(nextScore);setLastAction("GOOOAL!");
    if(nextScore>=target){
      setStatus("won");setSave(s=>({...s,level:s.level+1,wins:s.wins+1,played:s.played+1}));
      onReward(20+Math.min(save.level,10)*2,10+Math.min(save.level,10));
      setMessage("GOOOOAL! KAMU MENANG! 🏆 Level berikutnya terbuka. Tantangannya akan lebih sulit!");
    }else{
      setMessage("GOOOOAL! ⚽ Satu gol lagi untuk memenangkan pertandingan!");
      setPlayer({x:50,y:82});setBall({x:50,y:78});
    }
  }
  useEffect(()=>{
    if(status!=="playing")return;
    const onKey=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();const moves:Record<string,[number,number]>={arrowup:[0,-4],w:[0,-4],arrowdown:[0,4],s:[0,4],arrowleft:[-4,0],a:[-4,0],arrowright:[4,0],d:[4,0]};if(moves[k]){e.preventDefault();move(...moves[k]);}if(k===" "||k==="enter"){e.preventDefault();shoot();}};
    window.addEventListener("keydown",onKey);
    return ()=>window.removeEventListener("keydown",onKey);
  },[status,player,ball,keeperX,score,save.level]);
  function createPlayer(){setSave(s=>({...s,playerName:nameDraft.trim()||"Kara",position:positionDraft}));setCreated(true);}
  return <div className="career-page football-sim">
    <header className="career-hero"><div className="career-kicker">KARA'S FOOTBALL CAREER</div><div className="career-hero-art"><span>⚽</span><span>🏟️</span><span>🇮🇩</span></div><h1>Football Career Simulator</h1><p>Masuk lapangan, kendalikan pemainmu, cetak gol, dan naik level sampai jadi juara!</p>
      {created&&<div className="career-player-chip"><span>👟</span><div><b>{save.playerName}</b><small>{save.position} · {stageFor(save.level)}</small></div><span className="career-chip-star">⭐ Lv. {save.level}</span></div>}
    </header>
    {!created?<section className="career-card career-create"><div className="career-section-kicker">CREATE YOUR PLAYER</div><h2>Siap masuk lapangan?</h2><label>Nama pemain<input value={nameDraft} onChange={e=>setNameDraft(e.target.value)} maxLength={24} placeholder="Nama pemain"/></label><h3>Pilih posisi favorit</h3><div className="career-position-grid">{["Goalkeeper","Defender","Midfielder","Striker"].map((p,i)=><button type="button" className={positionDraft===p?"career-position selected":"career-position"} onClick={()=>setPositionDraft(p)} key={p}><span>{["🧤","🛡️","🎯","⚡"][i]}</span><b>{p}</b></button>)}</div><button className="career-primary" onClick={createPlayer}>Buat pemain & masuk lapangan →</button></section>
    :<>
      <section className="career-sim-stats"><div><small>CAREER LEVEL</small><b>LV. {save.level}</b><span>{stageFor(save.level)}</span></div><div><small>CAREER WINS</small><b>{save.wins}</b><span>Menang</span></div><div><small>THIS MATCH</small><b>{score}/{target}</b><span>Target gol</span></div></section>
      <section className="career-card career-match-card">
        <div className="career-match-heading"><div><div className="career-section-kicker">LIVE MATCH · LEVEL {save.level}</div><h2>{stageFor(save.level)}</h2></div><div className="career-timer">⏱ {String(Math.floor(timeLeft/60)).padStart(2,"0")}:{String(timeLeft%60).padStart(2,"0")}</div></div>
        <div className="career-pitch" aria-label="Lapangan sepak bola. Gunakan tombol arah untuk menggerakkan pemain.">
          <div className="career-pitch-line halfway"/><div className="career-center-circle"/>
          <div className="career-goal"><span>🥅</span></div>
          <div className="career-goalkeeper" style={{left:keeperX+"%"}}>🧤</div>
          <div className="career-defender defender-left" style={{left:(28+Math.sin(save.level*1.7)*5)+"%"}}>🛡️</div>
          <div className="career-defender defender-right" style={{left:(72-Math.sin(save.level*1.7)*5)+"%"}}>🛡️</div>
          <div className="career-ball" style={{left:ball.x+"%",top:ball.y+"%"}}>⚽</div>
          <div className="career-player" style={{left:player.x+"%",top:player.y+"%"}}><span>🏃</span><small>{save.playerName}</small></div>
          <div className="career-pitch-label">OPPONENT GOAL</div>
        </div>
        <div className="career-scoreboard"><span>🔵 {save.playerName}</span><b>{score} — {target}</b><span>🏟️ Opponent</span></div>
        <p className="career-game-message">{message}</p>
        <div className="career-game-controls">
          <div className="career-dpad" aria-label="Kontrol gerakan">
            <span/><button onClick={()=>move(0,-4)} disabled={status!=="playing"} aria-label="Maju">▲</button><span/>
            <button onClick={()=>move(-4,0)} disabled={status!=="playing"} aria-label="Kiri">◀</button><button className="career-dpad-center" disabled>●</button><button onClick={()=>move(4,0)} disabled={status!=="playing"} aria-label="Kanan">▶</button>
            <span/><button onClick={()=>move(0,4)} disabled={status!=="playing"} aria-label="Mundur">▼</button><span/>
          </div>
          <button className="career-shoot" onClick={shoot} disabled={status!=="playing"}><span>⚽</span> SHOOT!</button>
        </div>
        <div className="career-control-hint">Bisa juga pakai tombol keyboard: WASD / panah untuk bergerak, SPACE untuk menembak.</div>
        {status==="ready"&&<button className="career-primary career-play-button" onClick={startMatch}>▶ PLAY MATCH</button>}
        {status==="won"&&<div className="career-result career-win"><div>🏆</div><h3>YOU WON!</h3><p>Level {save.level-1} selesai. Level {save.level} sudah terbuka!</p><button className="career-primary" onClick={startMatch}>Main level berikutnya →</button></div>}
        {status==="lost"&&<div className="career-result"><div>💪</div><h3>TRY AGAIN!</h3><p>Belum berhasil kali ini. Latih strategi dan coba lagi.</p><button className="career-primary" onClick={startMatch}>Rematch</button></div>}
        {status==="playing"&&<button className="career-forfeit" onClick={()=>{setStatus("lost");setMessage("Pertandingan dihentikan. Kamu bisa mencoba lagi kapan saja.");}}>Akhiri pertandingan</button>}
      </section>
      <section className="career-card"><div className="career-section-kicker">HOW TO PLAY</div><h2>Jadilah playmaker!</h2><div className="career-how-grid"><div><b>1. Gerakkan pemain</b><p>Gunakan tombol arah untuk bergerak ke kiri, kanan, maju, dan mundur.</p></div><div><b>2. Kuasai bola</b><p>Dekati bola sampai pemain membawanya. Lewati ruang di antara pemain bertahan.</p></div><div><b>3. Tembak ke gawang</b><p>Masuk ke area dekat gawang, lalu tekan SHOOT saat kiper tidak menutup arah bola.</p></div><div><b>4. Naik level</b><p>Cetak target gol sebelum waktu habis. Level berikutnya punya target dan kiper lebih sulit.</p></div></div></section>
      <section className="career-card career-career-footer"><div className="career-section-kicker">YOUR CAREER</div><h2>Road to the top 🏆</h2><p>Level terus bertambah tanpa batas akhir tetap. Menangkan pertandingan untuk membuka tantangan yang makin sulit.</p><div className="career-career-metrics"><span>⚽ {save.played} pertandingan</span><span>🏅 {save.wins} kemenangan</span><span>⭐ Level {save.level}</span></div><button className="career-secondary" onClick={()=>{setCreated(false);setStatus("ready");}}>Edit profil pemain</button></section>
    </>}
    <p className="career-disclaimer">Ini adalah game simulasi edukatif. Bermainlah dengan aman dan ingat bahwa perkembangan atlet sungguhan membutuhkan latihan, dukungan pelatih, serta sportivitas.</p>
  </div>;
}
