"use client";

import { User, Settings, UserCog, Bell, LogOut, Menu } from "lucide-react";
import DashboardAnalytics, { type QuickActionTarget } from "./DashboardAnalytics";
import Dropdown, { type DropdownItem } from "./Dropdown";
import { MENU_SECTIONS, ROUTE_MAP, itemId, type View } from "./MenuConfig";

interface Props {
  user: { name: string };
  onNavigate: (v: View) => void;
  onMenuSelect?: (id: string) => void;
  onLogout?: () => void;
}

export default function DashboardOverview({
  user,
  onNavigate,
  onMenuSelect,
  onLogout,
}: Props) {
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
  const handleMenu = (id: string) => {
    const view = ROUTE_MAP[id];
    if (view) onNavigate(view);
    else onMenuSelect?.(id);
  };

  const icon = "h-4 w-4";

  // Main menu: 18 sections, each with its own child menu (built from menuConfig.ts)
  const navItems: DropdownItem[] = MENU_SECTIONS.map((section) => {
    const Icon = section.icon;
    return {
      key: section.id,
      label: section.label,
      icon: <Icon className={icon} />,
      children: section.items.map((label) => {
        const id = itemId(section.id, label);
        return { key: id, label, onSelect: () => handleMenu(id) };
      }),
    };
  });

  // User dropdown (Settings has a child menu)
  const userItems: DropdownItem[] = [
    { key: "profile", label: "My Profile", icon: <User className={icon} />, onSelect: () => {} },
    {
      key: "settings",
      label: "Settings",
      icon: <Settings className={icon}/>,
      children: [
        { key: "account", label: "Account", icon: <UserCog className={icon} />, onSelect: () => {} },
        { key: "notifications", label: "Notifications", icon: <Bell className={icon} />, onSelect: () => {} },
      ],
    },
    {
      key: "logout",
      label: "Log out",
      icon: <LogOut className={icon} />,
      danger: true,
      onSelect: () => onLogout?.(),
    },
  ];

  const initial = user.name?.charAt(0).toUpperCase() || "U";
  
  return (
    <div className="space-y-6">
      {/* Top bar with dropdown menus */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <Dropdown
          align="left"
          items={navItems}
          trigger={
            <>
              <Menu className="h-4 w-4 text-slate-500" />
              <span>Menu</span>
            </>
          }
        />

        <Dropdown
          align="right"
          items={userItems}
          header={
            <>
              <p className="text-sm font-semibold text-slate-900">{user.name}</p>
              <p className="text-xs text-slate-500">Signed in</p>
            </>
          }
          trigger={
            <>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                {initial}
              </span>
              <span className="hidden max-w-[10rem] truncate sm:inline">{user.name}</span>
            </>
          }
        />
      </div>

      <DashboardAnalytics userName={user.name} mode="dashboard" onNavigate={handleNavigate} />
    </div>
  );
}