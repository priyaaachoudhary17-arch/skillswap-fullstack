"use client";
import { useQuery } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, BadgeCheck, History, Sparkles, Wallet as WalletIcon } from "lucide-react";
import { api } from "@/lib/api";
import { useDemo } from "@/components/providers";
import type { WalletData } from "@/types/domain";
import { Eyebrow, ErrorState, LoadingState, PageHeading, Panel, Status, EmptyState } from "@/components/ui";
import { ResetDemoButton } from "@/components/layout/app-shell";

const money=(n:number)=>`${n>0?"+":""}${n} CR`;
const date=(value:string)=>new Intl.DateTimeFormat("en-IN",{day:"2-digit",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(value));
export default function WalletPage(){
  const {context,loading:ctxLoading}=useDemo();
  const q=useQuery({queryKey:["wallet",context?.activeMemberId],queryFn:()=>api<WalletData>("/wallet"),enabled:!!context});
  if(ctxLoading||q.isLoading)return <LoadingState label="Recalculating your credit ledger…"/>;
  if(q.error||!q.data)return <ErrorState message={q.error?.message||"Wallet unavailable."} onRetry={()=>q.refetch()}/>;
  const data=q.data;
  return <div className="page-stack"><PageHeading eyebrow="YOUR CONTRIBUTION · 02" title="The credit current." description="Every credit has a story. Follow what you have spent, earned and received back." action={<ResetDemoButton/>}/>
    <div className="wallet-hero"><div className="wallet-orbit orbit-a"/><div className="wallet-orbit orbit-b"/><div className="wallet-hero-content"><span className="wallet-label"><WalletIcon size={15}/> AVAILABLE BALANCE</span><div className="wallet-number">{data.balance}<small> CR</small></div><p>Time credits ready for your next learning session.</p><div className="wallet-hero-bottom"><Status tone={data.reconciled?"success":"warning"}>{data.reconciled?"Ledger reconciled":"Check ledger"}</Status><span>ONE CREDIT · ONE UNIT OF TIME</span></div></div><div className="wallet-side-mark"><span>SKILLSWAP</span><strong>TIME<br/>IS THE<br/>CURRENCY.</strong><Sparkles size={28}/></div></div>
    <div className="wallet-summary"><Panel><span>TRANSACTIONS</span><strong>{data.transactions.length}</strong><small>Recorded movements</small></Panel><Panel><span>SESSIONS EARNED</span><strong>{data.transactions.filter(t=>t.type==="EARNING").length}</strong><small>Completed teaching</small></Panel><Panel><span>LEDGER STATUS</span><strong className="ledger-status">{data.reconciled?"Balanced":"Review"}</strong><small>Initial grant + all movements</small></Panel></div>
    <div className="ledger-section"><div className="ledger-heading"><div><Eyebrow>THE RECORD</Eyebrow><h2>Transaction history</h2></div><span>{data.transactions.length} ENTRIES</span></div>
      {!data.transactions.length?<EmptyState icon={<History/>} title="Your story starts here" description="Your first credit movement will appear here."/>:<Panel className="ledger-panel"><div className="ledger-table-head"><span>TRANSACTION</span><span>DATE</span><span>AMOUNT</span></div>{data.transactions.map((t)=>{const positive=t.amount>0;return <div className="ledger-row" key={t.id}><div className="ledger-name"><span className={`ledger-icon ${positive?"positive":"negative"}`}>{positive?<ArrowDownLeft size={16}/>:<ArrowUpRight size={16}/>}</span><div><strong>{t.description}</strong><small>{t.type.replaceAll("_"," ")} {t.booking_code?`· ${t.booking_code}`:""}</small></div></div><time>{date(t.created_at)}</time><strong className={positive?"amount-positive":"amount-negative"}>{money(t.amount)}</strong></div>})}</Panel>}
    </div>
    <div className="ledger-note"><BadgeCheck size={18}/><p><strong>Every credit is accounted for.</strong> Bookings move credits into session escrow. Mentors receive them only after completion. Cancellation refunds follow the two-hour policy.</p></div>
  </div>;
}
