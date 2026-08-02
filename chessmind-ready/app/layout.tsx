import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import AppShell from "@/components/AppShell";
export const metadata:Metadata={title:"ChessMind Academy",description:"Adaptive AI chess coaching, lessons and self-reflection."};
export default function RootLayout({children}:{children:ReactNode}){return <html lang="en"><body><AppShell>{children}</AppShell></body></html>}
