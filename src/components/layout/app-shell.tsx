"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, CalendarDays, ChevronDown, Compass, GraduationCap, Menu, RotateCcw, Wallet, X } from "lucide-react";
import { useDemo } from "@/components/providers";
import { api } from "@/lib/api";

const nav = [
  { href: "/marketplace", label: "Explore skills", icon: Compass },
  { href: "/wallet", label: "Credit wallet", icon: Wallet },
  { href: "/sessions", label: "My sessions", icon: CalendarDays },
  { href: "/mentor", label: "Mentor desk", icon: GraduationCap },
];
export function MemberSwitcher({ compact=false }:{compact?:boolean}) {
  const { context, selectMember } = useDemo(); const [open,setOpen]=useState(false);
  if(!context)return null;
  const active=context.members.find(m=>m.id===context.activeMemberId);
  return <div className={`member-switcher-wrap ${compact?"compact":""}`}>
    <button className="member-switcher" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label="Switch demo member">
      <span className="avatar">{active?.display_name?.split(" ").map(p=>p[0]).join("").slice(0,2)||"SS"}</span>
      {!compact&&<span className="member-name"><small>DEMO MEMBER</small><strong>{active?.display_name||"Choose member"}</strong></span>}
      <ChevronDown size={15}/>
    </button>
    {open&&<div className="member-menu">{context.members.map(member=><button key={member.id} className={member.id===context.activeMemberId?"selected":""} onClick={async()=>{await selectMember(member.id);setOpen(false);}}>
      <span className="avatar small">{member.display_name.split(" ").map(p=>p[0]).join("").slice(0,2)}</span><span>{member.display_name}</span>{member.id===context.activeMemberId&&<i/>}
    </button>)}</div>}
  </div>;
}

export function AppShell({ children }:{children:ReactNode}) {
  const pathname=usePathname(); const {context,loading,error}=useDemo(); const [mobileOpen,setMobileOpen]=useState(false);
  const walletQuery=useQuery({queryKey:["wallet",context?.activeMemberId],queryFn:()=>api<{balance:number}>("/wallet"),enabled:!!context,staleTime:15000});
  if(loading)return <div className="app-loading"><div className="brand-mark">S<span>.</span></div><p>Preparing your learning space…</p></div>;
  if(error)return <div className="boot-error"><div className="brand-mark">S<span>.</span></div><h1>Your local learning space could not start.</h1><p>{error}</p><p className="muted">Check that Node.js 22.16 or newer is installed, that the project folder is writable, and that the local server is running. See README.md for setup instructions.</p></div>;
  return <div className="app-frame">
    <aside className="sidebar">
      <Link href="/" className="brand"><span className="brand-symbol">S</span><span>skillswap<span className="brand-dot">.</span></span></Link>
      <div className="workspace-label">YOUR SPACE</div>
      <nav className="side-nav">{nav.map(item=>{const Icon=item.icon;const active=pathname===item.href||pathname.startsWith(item.href+"/");return <Link key={item.href} href={item.href} className={active?"active":""}><Icon size={18}/><span>{item.label}</span>{active&&<i/>}</Link>;})}</nav>
      <div className="sidebar-note"><div className="note-orbit"/><small>THE EXCHANGE</small><strong>Teach one thing.<br/>Learn another.</strong><p>Knowledge travels further when it is shared.</p></div>
      <div className="sidebar-footer"><span className="online-dot"/> Demo workspace active <span className="version-tag">v1.0</span></div>
    </aside>
    <main className="main-column">
      <header className="topbar">
        <button className="mobile-menu-button" onClick={()=>setMobileOpen(v=>!v)} aria-label="Toggle navigation">{mobileOpen?<X/>:<Menu/>}</button>
        <div className="breadcrumb"><span>SKILLSWAP</span><span className="breadcrumb-slash">/</span><strong>{nav.find(n=>pathname.startsWith(n.href))?.label||"Workspace"}</strong></div>
        <div className="topbar-right"><Link href="/wallet" className="credit-pill"><span className="credit-gem">✳</span><strong>{walletQuery.data?.balance ?? "—"}</strong><b>AVAILABLE</b></Link><MemberSwitcher compact/></div>
      </header>
      {mobileOpen&&<div className="mobile-nav">{nav.map(item=><Link key={item.href} href={item.href} onClick={()=>setMobileOpen(false)}>{item.label}<ArrowUpRight size={15}/></Link>)}</div>}
      <div className="workspace-content">{children}</div>
      <footer className="app-footer"><span>SKILLSWAP · KNOWLEDGE IN MOTION</span><span>ROLL NO. 2601040014</span></footer>
    </main>
  </div>;
}

export function ResetDemoButton(){
  const {resetDemo}=useDemo();const [busy,setBusy]=useState(false);
  return <button className="icon-button" title="Reset demo data" aria-label="Reset demo data" disabled={busy} onClick={async()=>{if(!window.confirm("Reset this workspace to its original sample data? This cannot be undone."))return;setBusy(true);try{await resetDemo();window.location.reload();}finally{setBusy(false);}}}><RotateCcw size={15}/></button>;
}
