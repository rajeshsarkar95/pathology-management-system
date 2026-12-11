"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export interface DropdownItem {
  key: string;
  label: string;
  icon?: ReactNode;
  danger?: boolean;
  onSelect?: () => void;
  children?: DropdownItem[];
}

interface DropdownProps {
  align?: "left" | "right";
  items: DropdownItem[];
  trigger: ReactNode;
  header?: ReactNode;
}

export default function Dropdown({
  align = "left",
  items,
  trigger,
  header,
}: DropdownProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        aria-expanded={open}
      >
        {trigger}
        <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div
            className={`absolute z-40 mt-2 max-h-[70vh] w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl ${
              align === "right" ? "right-0" : "left-0"
            }`}
          >
            {header && <div className="border-b border-slate-100 px-3 py-2">{header}</div>}
            {items.map((item) => (
              <div key={item.key}>
                {item.children ? (
                  <details className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100">
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                      <ChevronDown className="h-4 w-4 transition group-open:rotate-180" />
                    </summary>
                    <div className="ml-5 border-l border-slate-100 pl-2">
                      {item.children.map((child) => (
                        <button
                          type="button"
                          key={child.key}
                          onClick={() => {
                            child.onSelect?.();
                            setOpen(false);
                          }}
                          className="block w-full rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-slate-100"
                        >
                          {child.label}
                        </button>
                      ))}
                    </div>
                  </details>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      item.onSelect?.();
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 ${
                      item.danger ? "text-red-600" : "text-slate-700"
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
