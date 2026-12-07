"use client";

import { useEffect, useState } from "react";
import { DASHBOARD_NAVIGATION } from "./config";
import SidebarMenuItem from "./SidebarMenuItem";
import type { DashboardMenuItem, DashboardView } from "./types";

interface Props {
  activeItemId: string;
  onSelect: (view: DashboardView, itemId: string, intent?: string) => void;
  onClose: () => void;
}

function findParentIds(items: DashboardMenuItem[], activeId: string, ancestors: string[] = []): string[] | null {
  for (const item of items) {
    if (item.id === activeId) return ancestors;
    if (item.children) {
      const found = findParentIds(item.children, activeId, [...ancestors, item.id]);
      if (found) return found;
    }
  }
  return null;
}

export default function SidebarNavigation({ activeItemId, onSelect, onClose }: Props) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    const parents = findParentIds(DASHBOARD_NAVIGATION, activeItemId);
    if (parents?.length) setExpanded((current) => new Set([...Array.from(current), ...parents]));
  }, [activeItemId]);

  const toggle = (id: string) => setExpanded((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  return (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Dashboard navigation">
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Main Menu</p>
      {DASHBOARD_NAVIGATION.map((item) => <SidebarMenuItem key={item.id} item={item} depth={0} activeItemId={activeItemId} expanded={expanded} onToggle={toggle} onSelect={onSelect} onClose={onClose} />)}
    </nav>
  );
}
