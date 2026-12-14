"use client";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, MoveUpRight, Sparkles, Waves, MoveRight } from "lucide-react";
import { MemberSwitcher } from "@/components/layout/app-shell";
import { useDemo } from "@/components/providers";
import { LinkButton } from "@/components/ui";

const steps=[{n:"01",title:"Find your next skill",body:"Explore what other students know, and find a session that fits your curiosity."},{n:"02",title:"Exchange time",body:"Book with time credits. No money changes hands, just knowledge."},{n:"03",title:"Pass it on",body:"Teach what you know, earn credits after the session, and keep learning."}];
export default function HomePage(){
  const {context,loading,error}=useDemo();
  return <main className="landing-page">
    <header className="landing-nav">
      <Link href="/" className="brand"><span className="brand-symbol">S</span><span>skillswap<span className="brand-dot">.</span></span></Link>
      <nav><a href="#how-it-works">How it works</a><a href="#featured">The exchange</a><Link href="/marketplace">Explore skills</Link></nav>
      <div className="landing-nav-actions"><MemberSwitcher compact/><Link href="/marketplace" className="nav-cta">Enter the exchange <ArrowUpRight size={15}/></Link></div>
    </header>
    <section className="hero-stage">
      <div className="hero-atmosphere"><div className="hero-glow glow-one"/><div className="hero-glow glow-two"/><div className="hero-ripple ripple-a"/><div className="hero-ripple ripple-b"/><div className="hero-ripple ripple-c"/></div>
      <div className="hero-content">
        <div className="eyebrow hero-eyebrow"><span className="eyebrow-dot"/> A COMMUNITY OF SHARED KNOWLEDGE <span className="eyebrow-line"/></div>
        <div className="hero-student-id"><span>ROLL NO. / ENROLLMENT ID</span><strong>2601040014</strong></div>
        <h1>Teach what<br/><em>you know.</em><br/>Learn what<br/>you don&apos;t.</h1>
        <p className="hero-description">A different kind of exchange. Share a skill, spend time credits, and discover what your peers can teach you.</p>
        <div className="hero-actions"><LinkButton href="/marketplace">Explore skills <ArrowUpRight size={17}/></LinkButton><a href="#how-it-works" className="text-link">See how it works <ArrowDownRight size={16}/></a></div>
        {error&&<div className="landing-connection-error" role="alert">Demo connection unavailable: {error}</div>}
        <div className="hero-proof"><div className="proof-avatars"><span>PS</span><span>AM</span><span>IP</span><span>KJ</span></div><div><strong>One skill can start a ripple.</strong><small>Learn together. Grow together.</small></div></div>
      </div>
      <div className="hero-art" aria-label="Abstract layered teal ripples">
        <div className="art-orbit orbit-1"/><div className="art-orbit orbit-2"/><div className="art-orbit orbit-3"/><div className="art-disc"><div className="disc-inner"><Waves size={62} strokeWidth={1}/></div></div>
        <div className="floating-note note-top"><span className="mini-kicker">THE CURRENCY</span><strong>Time, not money.</strong><small>One hour shared is one step forward.</small></div>
        <div className="floating-note note-bottom"><span className="note-dot"/><span>KNOWLEDGE IN MOTION</span><ArrowUpRight size={15}/></div>
        <div className="hero-coordinate">18° / 73°<br/>LEARNING, IN EVERY DIRECTION</div>
      </div>
      <div className="hero-footer-line"><span>01 — DISCOVER</span><span>02 — EXCHANGE</span><span>03 — REPEAT</span><span className="hero-footer-right">SCROLL TO EXPLORE ↓</span></div>
    </section>
    <section className="identity-strip">
      <div><span className="strip-label">A FAIR EXCHANGE STARTS HERE</span><strong>Skills have value.<br/>Sharing creates more.</strong></div>
      <div className="identity-id"><span>ROLL NO. / ENROLLMENT ID</span><strong>2601040014</strong></div>
      <div className="strip-credits"><span>YOUR FIRST EXCHANGE</span><strong>10 <small>STARTING CREDITS</small></strong><span className="strip-active">{loading?"Preparing demo…":error?"Demo setup required":context?.members.length+" demo members ready"}</span></div>
    </section>
    <section className="how-section" id="how-it-works">
      <div className="section-intro"><div><div className="eyebrow">THE IDEA IS SIMPLE</div><h2>Knowledge grows<br/>when it <em>moves.</em></h2></div><p>SkillSwap turns the skills around you into a shared resource. What you teach becomes the time you can spend learning.</p></div>
      <div className="steps-grid">{steps.map(s=><article className="step-card" key={s.n}><span className="step-index">/{s.n}</span><div className="step-ripple"><i/><i/><i/></div><h3>{s.title}</h3><p>{s.body}</p><MoveUpRight size={18}/></article>)}</div>
    </section>
    <section className="exchange-feature" id="featured">
      <div className="exchange-copy"><div className="eyebrow">A BETTER WAY TO LEARN</div><h2>Trade a little<br/>time. Gain a<br/><em>new point of view.</em></h2><p>Every member starts with 10 credits. Book a session to learn, complete a session to earn. Your wallet keeps an honest record of every exchange.</p><LinkButton href="/marketplace" variant="secondary">Find something new <ArrowRight size={16}/></LinkButton></div>
      <div className="exchange-visual"><div className="exchange-glow"/><div className="exchange-circle circle-large"/><div className="exchange-circle circle-small"/><div className="exchange-ticket"><span>YOUR TIME-CREDIT WALLET</span><strong>10 <small>CR</small></strong><div className="ticket-rule"/><div className="ticket-bottom"><span>AVAILABLE TO LEARN</span><Sparkles size={18}/></div></div><div className="ticket-caption">A CURRENCY BUILT ON CONTRIBUTION</div></div>
    </section>
    <footer className="landing-footer"><Link href="/" className="brand"><span className="brand-symbol">S</span><span>skillswap<span className="brand-dot">.</span></span></Link><span>Teach one hour. Learn one hour. Keep every credit honest.</span><Link href="/marketplace">Enter the exchange <MoveRight size={15}/></Link></footer>
  </main>;
}
