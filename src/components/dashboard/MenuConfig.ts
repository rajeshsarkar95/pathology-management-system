import type { ElementType } from "react";
import { DASHBOARD_NAVIGATION } from "./sidebar/config";
import type { DashboardView } from "./sidebar/types";

export type View = DashboardView;

export interface MenuSection {
  id: string;
  label: string;
  icon: ElementType;
  items: string[];
}

export const MENU_SECTIONS: MenuSection[] = DASHBOARD_NAVIGATION
  .filter((section) => section.icon)
  .map((section) => ({
    id: section.id,
    label: section.label,
    icon: section.icon as ElementType,
    items: section.children?.length
      ? section.children.map((child) => child.label)
      : [section.label],
  }));

export const ROUTE_MAP: Record<string, View> = {};

for (const section of DASHBOARD_NAVIGATION) {
  for (const child of section.children || []) {
    if (child.view) {
      ROUTE_MAP[itemId(section.id, child.label)] = child.view;
    }
  }
  if (section.view) {
    ROUTE_MAP[section.id] = section.view;
  }
}

export function itemId(sectionId: string, label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${sectionId}-${slug}`;
}
