"use client";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowUpRight, Search, SlidersHorizontal, Clock3, Star, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import type { Offer } from "@/types/domain";
import { Eyebrow, Status, LoadingState, ErrorState, EmptyState } from "@/components/ui";
import { useDemo } from "@/components/providers";

export default function MarketplacePage(){
  const {context,loading:ctxLoading,error:ctxError}=useDemo();
  const [search,setSearch]=useState("");const [category,setCategory]=useState("all");const [level,setLevel]=useState("all");const [sortBy,setSortBy]=useState("rating");const [order,setOrder]=useState("desc");const [filterOpen,setFilterOpen]=useState(false);
  const queryString=useMemo(()=>new URLSearchParams({search,category,level,sortBy,order}).toString(),[search,category,level,sortBy,order]);
  const query=useQuery({queryKey:["offers",queryString],queryFn:()=>api<{offers:Offer[];total:number;categories:string[]}>(`/offers?${queryString}`),enabled:!!context});
  const offers=query.data?.offers||[];
  const categories=["all",...(query.data?.categories||["Programming","Design","Communication","Productivity","Music","Career"])];
  if(ctxLoading||query.isLoading)return <LoadingState label="Preparing your learning space…"/>;
  if(ctxError||query.error)return <ErrorState title="Something went wrong" message={(ctxError||query.error?.message)||"Could not load the marketplace."} onRetry={()=>{query.refetch();}} />;
  return <div className="page-stack">
    <div className="marketplace-banner"><div><Eyebrow>THE SKILL MARKETPLACE · 01</Eyebrow><h1>Curiosity looks<br/><em>good on you.</em></h1><p>Find a person who knows what you want to learn. Their time could be your next big idea.</p></div><div className="banner-stamp"><span>OPEN</span><strong>EXCHANGE</strong><small>ALL SKILLS WELCOME</small></div><div className="banner-rings"><i/><i/><i/></div></div>
    <div className="market-toolbar"><div><div className="eyebrow">BROWSE THE COMMUNITY</div><h2>Find your next skill <span>{query.data?.total??"—"} offers</span></h2></div><button className="filter-toggle" onClick={()=>setFilterOpen(v=>!v)}><SlidersHorizontal size={16}/> Filters</button></div>
    <div className={`market-filters ${filterOpen?"show":""}`}>
      <label className="search-field"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search a skill or mentor…"/><kbd>⌘ K</kbd></label>
      <select value={category} onChange={e=>setCategory(e.target.value)} aria-label="Filter by category">{categories.map(c=><option key={c} value={c}>{c==="all"?"All categories":c}</option>)}</select>
      <select value={level} onChange={e=>setLevel(e.target.value)} aria-label="Filter by level"><option value="all">All levels</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select>
      <select value={sortBy+":"+order} onChange={e=>{const [s,o]=e.target.value.split(":");setSortBy(s);setOrder(o);}} aria-label="Sort offers"><option value="rating:desc">Top rated</option><option value="creditCost:asc">Lowest credits</option><option value="creditCost:desc">Highest credits</option><option value="rating:asc">Lowest rated</option></select>
      {(search||category!=="all"||level!=="all")&&<button className="clear-filters" onClick={()=>{setSearch("");setCategory("all");setLevel("all");}}>Clear <X size={13}/></button>}
    </div>
    {offers.length===0?<EmptyState icon={<Search/>} title="No matching skills yet" description="Try a different search or clear one of your filters."/>:
      <div className="offer-grid">{offers.map((offer,i)=><Link href={`/marketplace/${offer.id}`} className={`offer-card offer-tone-${i%4}`} key={offer.id}>
        <div className="offer-card-top"><span className="offer-category">{offer.category}</span><span className="offer-level">{offer.level}</span></div>
        <div className="offer-artwork"><div className="artwork-lines"/><div className="artwork-index">{String(i+1).padStart(2,"0")}</div><div className="artwork-symbol">{offer.category==="Programming"?"</>":offer.category==="Design"?"✳":offer.category==="Music"?"♫":offer.category==="Communication"?"↗":"◎"}</div><div className="artwork-title">{offer.category.toUpperCase()}</div></div>
        <div className="offer-card-content"><div className="offer-title-row"><h3>{offer.title}</h3><ArrowUpRight size={17}/></div><p className="offer-description">{offer.description}</p><div className="mentor-line"><span className="avatar small">{offer.mentor_name.split(" ").map(s=>s[0]).join("").slice(0,2)}</span><span>{offer.mentor_name}</span><span className="rating"><Star size={13} fill="currentColor"/> {offer.rating_average?offer.rating_average.toFixed(1):"New"}</span></div><div className="offer-meta"><span><Clock3 size={14}/>{offer.duration_minutes} min</span><span><Users size={14}/>{offer.open_slot_count} open</span><strong>{offer.credit_cost} <small>CR</small></strong></div>
        <div className="offer-card-footer">{offer.fully_booked?<Status tone="danger">Fully booked</Status>:offer.is_own_offer?<Status tone="neutral">Your offer</Status>:<Status tone="success">Available</Status>}<span className="view-offer">View offer <ArrowUpRight size={13}/></span></div></div>
      </Link>)}</div>}
  </div>;
}
