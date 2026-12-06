"use client";

import { useId } from "react";
import type { KeyboardEvent } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DashboardMenuItem, DashboardView } from "./types";

interface Props {
  item: DashboardMenuItem;
  depth: number;
  activeItemId: string;
  expanded: Set<string>;
  onToggle: (id: string) => void;
  onSelect: (view: DashboardView, itemId: string, intent?: string) => void;
  onClose: () => void;
}

export default function SidebarMenuItem({ item, depth, activeItemId, expanded, onToggle, onSelect, onClose }: Props) {
  const menuId = useId();
  const hasChildren = Boolean(item.children?.length);
  const open = expanded.has(item.id);
  const hasActiveDescendant = (candidate: DashboardMenuItem): boolean => candidate.id === activeItemId || Boolean(candidate.children?.some(hasActiveDescendant));
  const active = item.id === activeItemId || Boolean(item.children?.some(hasActiveDescendant));
  const Icon = item.icon;

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!hasChildren) return;
    if (event.key === "ArrowDown" && !open) {
      event.preventDefault();
      onToggle(item.id);
      requestAnimationFrame(() => document.getElementById(menuId)?.querySelector<HTMLButtonElement>("button, a")?.focus());
    }
    if (event.key === "Escape" && open) {
      event.preventDefault();
      onToggle(item.id);
    }
  };

  const itemClass = cn(
    "group flex w-full items-center gap-3 rounded-xl py-2.5 pr-3 text-left text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500",
    depth === 0 ? "pl-3" : depth === 1 ? "pl-8" : "pl-12",
    active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950",
  );

  const iconNode = Icon ? <Icon className={cn("h-[17px] w-[17px] shrink-0", active ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600")} aria-hidden="true" /> : null;

  return (
    <div className="relative">
      {item.href ? (
        <Link href={item.href} className={cn(itemClass, "no-underline")} onClick={onClose}>
          {iconNode}<span className="min-w-0 flex-1 truncate">{item.label}</span>
        </Link>
      ) : hasChildren ? (
        <button type="button" className={itemClass} aria-expanded={open} aria-controls={menuId} onClick={() => onToggle(item.id)} onKeyDown={handleKeyDown}>
          {iconNode}<span className="min-w-0 flex-1 truncate">{item.label}</span><ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200", open && "rotate-180")} aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className={itemClass} aria-current={active ? "page" : undefined} onClick={() => { if (item.view) onSelect(item.view, item.id, item.intent); onClose(); }}>
          {iconNode}<span className="min-w-0 flex-1 truncate">{item.label}</span>
        </button>
      )}

      {hasChildren && <div id={menuId} className={cn("grid transition-[grid-template-rows,opacity] duration-200 ease-out", open ? "grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0")} aria-hidden={!open}>
        <div className="min-h-0 overflow-hidden"><div className="ml-5 border-l border-slate-200/80 py-1">
          {item.children?.map((child) => <SidebarMenuItem key={child.id} item={child} depth={depth + 1} activeItemId={activeItemId} expanded={expanded} onToggle={onToggle} onSelect={onSelect} onClose={onClose} />)}
        </div></div>
      </div>}
    </div>
  );
}
