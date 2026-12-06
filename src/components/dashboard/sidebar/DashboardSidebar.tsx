"use client";

import Link from "next/link";
import { Activity, LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils";
import SidebarNavigation from "./SidebarNavigation";
import type { DashboardView } from "./types";

interface Props {
  userName: string;
  patientId?: string;
  activeItemId: string;
  mobileOpen: boolean;
  onClose: () => void;
  onSelect: (view: DashboardView, itemId: string, intent?: string) => void;
  onLogout: () => void;
}

export default function DashboardSidebar({ userName, patientId, activeItemId, mobileOpen, onClose, onSelect, onLogout }: Props) {
  const initials = userName.trim().split(/\s+/).map((part) => part[0]).filter(Boolean).slice(0, 2).join("").toUpperCase() || "LP";

  return <>
    {mobileOpen && <button type="button" className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm md:hidden" aria-label="Close navigation" onClick={onClose} />}
    <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white pt-0 shadow-2xl shadow-slate-900/10 transition-transform duration-200 md:z-30 md:w-64 md:shadow-none", mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0")} aria-label="Patient dashboard sidebar">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <Link href="/" className="flex items-center gap-2 no-underline"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 shadow-sm shadow-indigo-900/20"><Activity className="h-4 w-4 text-white" /></span><span className="text-sm font-semibold text-slate-900"><span className="text-indigo-600">LAL</span> Pathology</span></Link>
        <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 md:hidden" aria-label="Close navigation" onClick={onClose}><X className="h-5 w-5" /></button>
      </div>

      <div className="mx-3 my-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-inset ring-slate-200/70">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700">{initials}</span>
        <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{userName}</p><p className="text-xs text-slate-400">{patientId || "Patient"}</p></div>
      </div>

      <SidebarNavigation activeItemId={activeItemId} onSelect={onSelect} onClose={onClose} />

      <div className="border-t border-slate-100 p-3"><button type="button" onClick={onLogout} className="sidebar-item w-full text-left text-red-500 hover:bg-red-50 hover:text-red-600"><LogOut className="h-4 w-4" />Sign Out</button></div>
    </aside>
  </>;
}
