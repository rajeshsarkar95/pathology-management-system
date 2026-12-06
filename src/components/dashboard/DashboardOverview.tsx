"use client";

import DashboardAnalytics, { type QuickActionTarget } from "./DashboardAnalytics";

interface Props {
  user: { name: string };
  onNavigate: (
    v: "overview" | "reports" | "history" | "Doctor" | "Patientregistration" | "HomeSampleCollection"
  ) => void;
}

export default function DashboardOverview({ user, onNavigate }: Props) {
  const handleNavigate = (target: QuickActionTarget) => {
    if (
      target === "reports" ||
      target === "history" ||
      target === "Doctor" ||
      target === "Patientregistration" ||
      target === "HomeSampleCollection"
    ) {
      onNavigate(target);
    }
  };

  return <DashboardAnalytics userName={user.name} mode="dashboard" onNavigate={handleNavigate} />;
}
