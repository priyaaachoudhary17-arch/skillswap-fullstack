"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, CalendarClock, Check, Clock3, ShieldCheck, Star, Users, Waves } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useDemo } from "@/components/providers";
import type { Offer } from "@/types/domain";
import { Button, Eyebrow, ErrorState, LoadingState, Status } from "@/components/ui";

function localDate(date:string){return new Intl.DateTimeFormat("en-IN",{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(date));}
export default function OfferDetailPage(){
  const {context,loading:ctxLoading}=useDemo();
  const {id}=useParams<{id:string}>();const router=useRouter();const qc=useQueryClient();const [slotId,setSlotId]=useState("");const [message,setMessage]=useState("");
  const q=useQuery({queryKey:["offer",id],queryFn:()=>api<Offer>(`/offers/${id}`),enabled:!!context});
  const booking=useMutation({mutationFn:()=>api<{bookingId:string;bookingCode:string;creditsDeducted:number;newBalance:number}>("/bookings",{method:"POST",body:JSON.stringify({offerId:id,slotId,idempotencyKey:crypto.randomUUID()})}),onSuccess:async(data)=>{await qc.invalidateQueries();router.push(`/booking/${data.bookingId}`);},onError:(e)=>setMessage(e.message)});
  if(ctxLoading||q.isLoading)return <LoadingState label="Opening the skill offer…"/>;
  if(q.error||!q.data)return <ErrorState message={q.error?.message||"Offer not found."}/>;
  const offer=q.data;
  return <div className="page-stack offer-detail-page"><Link href="/marketplace" className="back-link"><ArrowLeft size={16}/> Back to marketplace</Link>
    <div className="detail-layout"><section className="detail-main"><div className="detail-artwork"><div className="detail-ripple ripple-a"/><div className="detail-ripple ripple-b"/><span className="detail-art-category">{offer.category.toUpperCase()} / SKILL SESSION</span><div className="detail-art-typography">LEARN<br/><em>TOGETHER.</em></div><span className="detail-art-index">SKILLSWAP · 0{offer.level==="Beginner"?1:offer.level==="Intermediate"?2:3}</span></div>
      <div className="detail-title-row"><div><Eyebrow>{offer.category} · {offer.level}</Eyebrow><h1>{offer.title}</h1><p>{offer.description}</p></div><div className="detail-rating"><Star fill="currentColor" size={16}/><strong>{offer.rating_average?offer.rating_average.toFixed(1):"New"}</strong><small>{offer.rating_count} reviews</small></div></div>
      <div className="mentor-profile"><span className="avatar large">{offer.mentor_name.split(" ").map(s=>s[0]).join("").slice(0,2)}</span><div><small>YOUR MENTOR</small><strong>{offer.mentor_name}</strong><span>Student mentor · Community member</span></div><Status tone="success">Peer-led</Status></div>
      <div className="detail-info-grid"><div><Clock3/><span>SESSION LENGTH</span><strong>{offer.duration_minutes} minutes</strong></div><div><Users/><span>OPEN SLOTS</span><strong>{offer.open_slot_count} available</strong></div><div><ShieldCheck/><span>EXCHANGE</span><strong>Time credits only</strong></div></div>
    </section>
    <aside className="booking-panel"><div className="booking-panel-top"><Eyebrow>MAKE IT YOUR NEXT SKILL</Eyebrow><div className="booking-cost">{offer.credit_cost}<small> CREDITS</small></div><p>No money. Just time, shared both ways.</p></div><div className="slot-selector"><div className="slot-heading"><strong>Choose a time</strong><span>{offer.slots.length} OPEN</span></div>{offer.slots.length?offer.slots.map(slot=><button key={slot.id} className={`slot-option ${slotId===slot.id?"selected":""}`} onClick={()=>setSlotId(slot.id)}><span><CalendarClock size={16}/>{localDate(slot.starts_at)}</span>{slotId===slot.id?<Check size={16}/>:<span className="slot-radio"/>}</button>):<div className="no-slots">No future slots available.</div>}</div>
      {offer.is_own_offer?<div className="inline-note">This is your offer. You cannot book your own skill.</div>:offer.fully_booked?<Status tone="danger">Fully booked</Status>:null}
      {message&&<div className="inline-error" role="alert">{message}</div>}
      <Button className="booking-submit" disabled={!slotId||offer.is_own_offer||offer.fully_booked} loading={booking.isPending} onClick={()=>{setMessage("");booking.mutate();}}>Confirm booking <ArrowUpRight size={16}/></Button>
      <div className="booking-footnote"><Waves size={14}/> Credits transfer to your mentor only after session completion.</div>
    </aside></div>
  </div>;
}
