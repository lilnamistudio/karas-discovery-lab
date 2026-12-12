import { useState } from "react";
import {
  Atom,
  Brain,
  Compass,
  FlaskConical,
  Gamepad2,
  Rocket,
  Sparkles,
  Star,
  Trophy,
  Heart,
  Menu,
  X,
} from "lucide-react";

const zones = [
  { title: "Chemistry Island", subtitle: "Mix, build, and discover atoms", icon: Atom, tone: "blue", tag: "LAB TIME" },
  { title: "AI Galaxy", subtitle: "Meet the world of artificial intelligence", icon: Sparkles, tone: "yellow", tag: "NEW IDEAS" },
  { title: "Science Universe", subtitle: "Explore space, nature, and more", icon: Rocket, tone: "ice", tag: "EXPLORE" },
  { title: "Football Arena", subtitle: "Skills, tactics, and Persib fun", icon: Trophy, tone: "cream", tag: "KICK OFF" },
  { title: "Mystery Forest", subtitle: "Solve clues and curious puzzles", icon: Brain, tone: "yellow", tag: "MYSTERY" },
  { title: "Imagination Planet", subtitle: "Dream it, make it, try it", icon: Gamepad2, tone: "blue", tag: "CREATE" },
];

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeZone, setActiveZone] = useState<string | null>(null);

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Kara's Discovery Lab home">
          <span className="brand-mark"><Atom size={22} /></span>
          <span>KARA'S <b>DISCOVERY LAB</b></span>
        </a>
        <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">
          {menuOpen ? <X /> : <Menu />}
        </button>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          <a href="#worlds" onClick={() => setMenuOpen(false)}>Explore</a>
          <a href="#passport" onClick={() => setMenuOpen(false)}>Passport</a>
          <a href="#auntie" onClick={() => setMenuOpen(false)}>From Auntie</a>
        </nav>
        <div className="top-stars"><Star size={16} fill="currentColor" /> Little Explorer</div>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={15} /> YOUR VERY OWN ADVENTURE STARTS HERE</div>
            <h1>Hey, Kara!<br /><span>Ready to explore?</span></h1>
            <p className="hero-lead">A little place for your big questions, bright ideas, and amazing discoveries.</p>
            <p className="hero-translation">Tempat kecil untuk pertanyaan besar dan petualangan seru Kara.</p>
            <a className="primary-button" href="#worlds">Let's explore <Compass size={18} /></a>
          </div>
          <div className="hero-art" aria-label="Illustration of a little science explorer">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="planet planet-one" />
            <div className="planet planet-two" />
            <div className="hero-card">
              <div className="astronaut">🧑🏻‍🔬</div>
              <div className="hero-card-label">KARA THE EXPLORER</div>
            </div>
            <span className="float-star star-a">✦</span><span className="float-star star-b">✧</span>
            <span className="float-star star-c">✦</span>
          </div>
          <div className="hero-bottom-note"><Heart size={15} fill="currentColor" /> Made with love by Auntie</div>
        </section>

        <section className="daily-card">
          <div className="daily-icon"><Sparkles size={23} /></div>
          <div><span className="section-kicker">TODAY'S LITTLE CURIOSITY</span><h2>Did you know?</h2><p>An octopus has three hearts. Two help pump blood to the gills, and one pumps it to the rest of the body!</p></div>
          <div className="daily-doodle">🐙</div>
        </section>

        <section className="world-section" id="worlds">
          <div className="section-heading"><div><span className="section-kicker">PICK YOUR NEXT ADVENTURE</span><h2>The Discovery Universe</h2><p>Six worlds. Endless things to discover.</p></div><span className="heading-sparkle">✦</span></div>
          <div className="zone-grid">
            {zones.map((zone) => {
              const Icon = zone.icon;
              return (
                <button className={`zone-card ${zone.tone} ${activeZone === zone.title ? "selected" : ""}`} key={zone.title} onClick={() => setActiveZone(zone.title)}>
                  <span className="zone-tag">{zone.tag}</span>
                  <span className="zone-icon"><Icon size={27} /></span>
                  <strong>{zone.title}</strong>
                  <span className="zone-subtitle">{zone.subtitle}</span>
                  <span className="zone-arrow">↗</span>
                </button>
              );
            })}
          </div>
          {activeZone && <div className="selection-note"><Sparkles size={17} /> <b>{activeZone}</b> is ready for your next mission. More adventures are coming soon!</div>}
        </section>

        <section className="passport" id="passport">
          <div className="passport-copy"><span className="section-kicker">YOUR ADVENTURE RECORD</span><h2>Explorer Passport</h2><p>Every question is a new discovery. Collect stars as you learn, explore, and play.</p><span className="passport-chip"><Star size={14} fill="currentColor" /> Your journey starts at zero — and that's exciting!</span></div>
          <div className="passport-stamp"><Compass size={34} /><b>EXPLORER</b><span>PASSPORT</span><Star size={15} fill="currentColor" /></div>
        </section>

        <section className="auntie-note" id="auntie"><div className="note-heart"><Heart fill="currentColor" /></div><div><span className="section-kicker">A LITTLE NOTE FOR YOU</span><h2>From Auntie, with love 💙</h2><p>Keep asking questions, Kara. The world is full of wonderful things waiting for you to discover. You don't have to know everything — just keep being curious.</p><b>Always cheering for you, Your Auntie ♡</b></div></section>
      </main>

      <footer><span>✦ KARA'S DISCOVERY LAB</span><span>LITTLE SCIENTIST, LITTLE EXPLORER</span></footer>
    </div>
  );
}

export default App;