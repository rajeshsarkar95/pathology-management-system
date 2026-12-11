import type { ElementType } from "react";

export type DashboardView =
  | "overview"
  | "reports"
  | "history"
  | "Doctor"
  | "Patientregistration"
  | "HomeSampleCollection"
  | (string & {});

export interface DashboardMenuItem {
  id: string;
  label: string;
  icon?: ElementType;
  view?: DashboardView;
  href?: string;
  intent?: string;
  children?: DashboardMenuItem[];
}
