import { Activity, CalendarDays, Sparkles, User } from "lucide-react";
import { cn } from "@/lib/utils";

interface BottomNavProps {
  active: "vitals" | "planner" | "ai" | "profile";
}

const items = [
  { key: "vitals", icon: Activity, label: "Vitals" },
  { key: "planner", icon: CalendarDays, label: "Planner" },
  { key: "ai", icon: Sparkles, label: "AI" },
  { key: "profile", icon: User, label: "Profile" },
] as const;

const BottomNav = ({ active }: BottomNavProps) => {
  return (
    <div className="absolute bottom-6 left-1/2 z-30 -translate-x-1/2">
      <div
        className="glass-strong flex items-center gap-1 px-2 py-2"
        style={{ borderRadius: 40 }}
      >
        {items.map(({ key, icon: Icon, label }) => {
          const isActive = key === active;
          return (
            <button
              key={key}
              className={cn(
                "relative flex items-center gap-2 rounded-full px-4 py-2.5 transition-all",
                isActive ? "text-white" : "text-foreground/60"
              )}
            >
              {isActive && (
                <span
                  className="absolute inset-0 rounded-full gradient-blue"
                  style={{ boxShadow: "0 6px 20px -2px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)" }}
                />
              )}
              <Icon size={20} strokeWidth={2.2} className="relative z-10" />
              {isActive && <span className="relative z-10 text-[13px] font-semibold">{label}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;
