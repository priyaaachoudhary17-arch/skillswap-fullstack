import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/providers";
export const metadata: Metadata = {
  title: "SkillSwap — Knowledge in Motion",
  description: "Teach what you know. Learn what you need. Exchange skills with time credits.",
  icons: { icon: "/favicon.svg" },
};
export const dynamic = "force-dynamic";
export default function RootLayout({children}:{children:ReactNode}){
  return <html lang="en"><body><Providers>{children}</Providers></body></html>;
}
