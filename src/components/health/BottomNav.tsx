import { Activity, CalendarDays, Plus, Sparkles, User } from "lucide-react";
import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", icon: Activity, label: "Vitals", end: true },
  { to: "/planner", icon: CalendarDays, label: "Planner", end: false },
  { to: "/assistant", icon: Sparkles, label: "Pulse", end: false },
  { to: "/add", icon: Plus, label: "Add", end: false },
  { to: "/profile", icon: User, label: "Profile", end: false },
] as const;

const BottomNav = () => {
  return (
    <div className="absolute bottom-6 left-1/2 z-30 -translate-x-1/2">
      <div
        className="glass-strong flex items-center gap-1 px-2 py-2"
        style={{ borderRadius: 40 }}
      >
        {items.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                "relative flex items-center gap-2 rounded-full px-4 py-2.5 transition-all",
                isActive ? "text-white" : "text-foreground/60"
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    className="absolute inset-0 rounded-full gradient-blue"
                    style={{
                      boxShadow:
                        "0 6px 20px -2px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
                    }}
                  />
                )}
                <Icon size={20} strokeWidth={2.2} className="relative z-10" />
                {isActive && (
                  <span className="relative z-10 text-[13px] font-semibold">{label}</span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </div>
  );
};

export default BottomNav;
