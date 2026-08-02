"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrainCircuit, GraduationCap, LayoutDashboard, Sparkles, Swords } from "lucide-react";
import type { ReactNode } from "react";
const nav=[{href:"/",label:"Command",icon:LayoutDashboard},{href:"/match",label:"Match",icon:Swords},{href:"/academy",label:"Academy",icon:GraduationCap},{href:"/reflection",label:"Reflection",icon:BrainCircuit}];
export default function AppShell({children}:{children:ReactNode}){const pathname=usePathname();return <div className="app-shell"><aside className="sidebar"><Link href="/" className="logo"><Sparkles size={22}/><span>CHESSMIND</span></Link><nav>{nav.map(({href,label,icon:Icon})=><Link key={href} href={href} className={pathname===href?"nav-link active":"nav-link"}><Icon size={20}/><span>{label}</span></Link>)}</nav><div className="sidebar-foot"><span className="pulse"/>AI coach ready</div></aside><main className="page">{children}</main></div>}
