import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { LoaderCircle, ArrowUpRight } from "lucide-react";

export function Button({ children, variant="primary", className="", loading=false, ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary"|"secondary"|"ghost"|"accent"|"danger"; loading?: boolean; size?: "sm"|"md" }) {
  const { size="md", ...buttonProps } = props;
  return <button className={`button button-${variant} button-size-${size} ${className}`} disabled={buttonProps.disabled || loading} {...buttonProps}>
    {loading && <LoaderCircle size={16} className="spin"/>}{children}
  </button>;
}
export function LinkButton({ href, children, variant="primary" }:{href:string;children:ReactNode;variant?:"primary"|"secondary"|"ghost"|"accent"}) {
  return <Link href={href} className={`button button-${variant}`}>{children}<ArrowUpRight size={16}/></Link>;
}
export function Panel({ children, className="", dataBookingId }:{children:ReactNode;className?:string;dataBookingId?:string}) { return <section className={`panel ${className}`} data-booking-id={dataBookingId}>{children}</section>; }
export function Eyebrow({ children }:{children:ReactNode}) { return <div className="eyebrow">{children}</div>; }
export function PageHeading({ eyebrow, title, description, action }:{eyebrow:string;title:string;description?:string;action?:ReactNode}) {
  return <div className="page-heading"><div><Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1>{description&&<p>{description}</p>}</div>{action&&<div className="page-heading-action">{action}</div>}</div>;
}
export function Status({ children, tone="neutral" }:{children:ReactNode;tone?:"success"|"warning"|"danger"|"neutral"|"info"}) { return <span className={`status status-${tone}`}><i/>{children}</span>; }
export function EmptyState({ icon, title, description, action }:{icon:ReactNode;title:string;description:string;action?:ReactNode}) {
  return <div className="empty-state"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{description}</p>{action}</div>;
}
export function ErrorState({ title="Something went wrong", message, onRetry }:{title?:string;message:string;onRetry?:()=>void}) {
  return <div className="error-state"><strong>{title}</strong><p>{message}</p>{onRetry&&<Button variant="secondary" onClick={onRetry}>Try again</Button>}</div>;
}
export function LoadingState({ label="Loading your workspace" }:{label?:string}) { return <div className="loading-state"><LoaderCircle className="spin" size={20}/><span>{label}</span></div>; }
export function FieldError({ children }:{children?:ReactNode}) { return children ? <span className="field-error">{children}</span> : null; }
