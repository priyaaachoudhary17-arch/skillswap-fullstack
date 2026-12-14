"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Copy, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { useDemo } from "@/components/providers";
import { Eyebrow, ErrorState, LoadingState, Status } from "@/components/ui";
import { useState } from "react";
type BookingView={id:string;booking_code:string;status:string;credits:number;starts_at:string;ends_at:string;offer_title:string;category:string;mentor_name:string;learner_name:string};
export default function BookingConfirmationPage(){
 const {context,loading:ctxLoading}=useDemo();
 const {id}=useParams<{id:string}>();const [copied,setCopied]=useState(false);const q=useQuery({queryKey:["booking",id],queryFn:()=>api<BookingView>(`/bookings/${id}`),enabled:!!context});
 if(ctxLoading||q.isLoading)return <LoadingState label="Preparing your booking receipt…"/>;if(q.error||!q.data)return <ErrorState message={q.error?.message||"Booking not found."}/>;
 const b=q.data;
 return <div className="confirmation-wrap"><div className="confirmation-orbit"><i/><i/><i/></div><div className="confirmation-card"><div className="confirmation-icon"><CheckCircle2 size={32}/></div><Eyebrow>THE EXCHANGE IS SET</Eyebrow><h1>Your next skill<br/><em>starts here.</em></h1><p className="confirmation-desc">Your time is reserved. Make room for a new point of view.</p><Status tone="success">Booking confirmed</Status><div className="receipt"><div className="receipt-top"><span>SESSION RECEIPT</span><button onClick={async()=>{await navigator.clipboard.writeText(b.booking_code);setCopied(true);}}><Copy size={14}/>{copied?"Copied":"Copy ID"}</button></div><div className="receipt-title"><span>{b.category}</span><strong>{b.offer_title}</strong><small>With {b.mentor_name}</small></div><div className="receipt-line"><span>BOOKING ID</span><strong>{b.booking_code}</strong></div><div className="receipt-line"><span>WHEN</span><strong>{new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short"}).format(new Date(b.starts_at))}</strong></div><div className="receipt-line"><span>CREDITS RESERVED</span><strong>−{b.credits} CR</strong></div><div className="receipt-line"><span>STATUS</span><strong>BOOKED</strong></div></div><div className="confirmation-note"><Wallet size={17}/><span>Credits are held for this session. Your mentor receives them only after completion.</span></div><div className="confirmation-actions"><Link href="/sessions" className="button button-primary">Go to my sessions <ArrowRight size={16}/></Link><Link href="/wallet" className="button button-secondary">View wallet</Link></div></div></div>;
}
