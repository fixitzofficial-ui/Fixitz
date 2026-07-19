import React from "react";
import { Home, ClipboardList, ShoppingBag, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const tabs = [
  { key: "home", label: "Home", icon: Home, path: "/" },
  { key: "orders", label: "Orders", icon: ClipboardList, path: "/orders" },
  { key: "shop", label: "Shop", icon: ShoppingBag, path: "/shop" },
  { key: "profile", label: "Profile", icon: User, path: "/profile" },
];

export default function BottomNav() {
  const loc = useLocation();
  const nav = useNavigate();
  const active = tabs.find(t => t.path === "/" ? loc.pathname === "/" : loc.pathname.startsWith(t.path))?.key ?? "home";

  return (
    <div className="fixed bottom-4 left-0 right-0 z-40 pointer-events-none">
      <div className="mx-auto max-w-md px-4">
        <div className="pointer-events-auto backdrop-blur-xl bg-white/90 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.14)] border border-white/40 flex items-center justify-between px-3 py-2">
          {tabs.map(t => {
            const Icon = t.icon;
            const isActive = active === t.key;
            return (
              <button
                key={t.key}
                data-testid={`bottom-nav-${t.key}`}
                onClick={() => nav(t.path)}
                className={`flex items-center gap-2 rounded-full transition-all duration-200 ${
                  isActive
                    ? "bg-gradient-to-r from-[#FF4B1F] to-[#FF6B35] text-white px-4 py-2.5 shadow-lg shadow-orange-500/30"
                    : "text-[#6b7280] px-3 py-2.5 hover:text-[#FF4B1F]"
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                {isActive && <span className="text-sm font-semibold">{t.label}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
