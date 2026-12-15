import { Hanken_Grotesk } from "next/font/google";
import s from "./site.module.css";

const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--site-font-hanken", display: "swap" });

export function SiteRoot({ children }: Readonly<{ children: React.ReactNode }>) {
  return <div className={`${hanken.variable} ${s.root}`}>{children}</div>;
}
