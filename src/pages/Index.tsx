import { useEffect } from "react";
import { NavLink, useLocation, useNavigate, useOutlet } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Capacitor } from "@capacitor/core";
import {
  Activity,
  CalendarDays,
  HeartPulse,
  Plus,
  Smartphone,
  Sparkles,
  User,
  Monitor,
  WifiOff,
} from "lucide-react";
import PhoneFrame from "@/components/health/PhoneFrame";
import LandingScreen from "@/components/health/LandingScreen";
import BottomNav from "@/components/health/BottomNav";
import { useUser } from "@/store/UserStore";
import { useMedications } from "@/store/MedicationStore";
import { useIsMobile } from "@/hooks/use-mobile";
import { getActiveAlerts, sendLocalNotification } from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { useState } from "react";

const NAV_ITEMS = [
  { to: "/", icon: Activity, label: "Vitals & Home", end: true },
  { to: "/planner", icon: CalendarDays, label: "Med Planner", end: false },
  { to: "/assistant", icon: Sparkles, label: "MediCore AI", end: false },
  { to: "/add", icon: Plus, label: "Add Medication", end: false },
  { to: "/profile", icon: User, label: "Profile & Settings", end: false },
] as const;

const Index = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, settings, updateSettings, isOnboarded } = useUser();
  const { medications, takenToday, adherenceRate, takenCountToday, totalDosesToday, streakDays } =
    useMedications();
  const isMobileViewport = useIsMobile();
  const isNative = Capacitor.isNativePlatform();
  const element = useOutlet();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Periodic local dose notification checker
  useEffect(() => {
    if (!isOnboarded || !settings.notificationsEnabled) return;
    const notifiedKey = "medicore.notified.v1";

    const check = () => {
      const alerts = getActiveAlerts(medications, takenToday, settings);
      const upcoming = alerts.filter((a) => a.kind === "upcoming");
      if (upcoming.length === 0) return;

      let seen: string[] = [];
      try {
        seen = JSON.parse(sessionStorage.getItem(notifiedKey) || "[]");
      } catch {
        seen = [];
      }

      for (const alert of upcoming) {
        if (!seen.includes(alert.id)) {
          sendLocalNotification(alert.title, alert.description, alert.id);
          seen.push(alert.id);
        }
      }
      sessionStorage.setItem(notifiedKey, JSON.stringify(seen.slice(-50)));
    };

    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, [isOnboarded, medications, takenToday, settings]);

  // Mobile or Native Capacitor always uses full-viewport native layout
  const useMobileLayout = isNative || isMobileViewport;

  if (!isOnboarded) {
    if (useMobileLayout) {
      return (
        <main className="min-h-[100dvh] w-full overflow-y-auto">
          <LandingScreen />
        </main>
      );
    }
    return (
      <main className="min-h-[100dvh] w-full flex items-center justify-center p-6 md:p-10 relative overflow-hidden">
        <div
          className="pointer-events-none fixed -top-32 -left-20 h-96 w-96 rounded-full opacity-55"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,0.85) 0%, transparent 70%)", filter: "blur(30px)" }}
        />
        <div
          className="pointer-events-none fixed -bottom-24 right-10 h-96 w-96 rounded-full opacity-50"
          style={{ background: "radial-gradient(circle, rgba(91,155,213,0.5) 0%, transparent 70%)", filter: "blur(40px)" }}
        />
        <motion.div
          key="landing-web"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-lg"
        >
          <LandingScreen />
        </motion.div>
      </main>
    );
  }

  // Optional Desktop Phone Preview Mode
  if (!useMobileLayout && settings.desktopFrameMode) {
    return (
      <main className="min-h-[100dvh] w-full px-6 py-8 flex flex-col items-center justify-center">
        <div className="mb-5 flex items-center gap-3">
          <span className="glass-strong rounded-full px-4 py-1.5 text-[12px] font-semibold text-foreground/75">
            MediCore · Mobile Preview
          </span>
          <button
            onClick={() => updateSettings({ desktopFrameMode: false })}
            className="glass flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-semibold text-[#3A7BD5] hover:bg-white/50 transition"
          >
            <Monitor size={14} />
            Switch to Web App View
          </button>
        </div>

        <PhoneFrame>
          <div className="relative h-full w-full">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="h-full w-full page-transition-wrapper"
              >
                {element}
              </motion.div>
            </AnimatePresence>
            <BottomNav contained />
          </div>
        </PhoneFrame>
      </main>
    );
  }

  // Native Mobile / Mobile Web layout
  if (useMobileLayout) {
    return (
      <main className="relative min-h-[100dvh] w-full flex flex-col overflow-x-hidden">
        {!isOnline && (
          <div className="mx-4 mt-2 glass-cream rounded-2xl px-3 py-1.5 flex items-center justify-center gap-2 text-[11px] font-semibold text-foreground/80">
            <WifiOff size={13} />
            Offline mode — data saved locally
          </div>
        )}
        <div className="flex-1 w-full max-w-xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="min-h-[100dvh] w-full page-transition-wrapper"
            >
              {element}
            </motion.div>
          </AnimatePresence>
        </div>
        <BottomNav />
      </main>
    );
  }

  // Full Responsive Desktop/Tablet Web App Shell
  const initials = (user?.name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-[100dvh] w-full relative overflow-x-hidden">
      {/* Ambient background orbs */}
      <div
        className="pointer-events-none fixed -top-32 -left-24 h-96 w-96 rounded-full opacity-55"
        style={{ background: "radial-gradient(circle, rgba(255,255,255,0.85) 0%, transparent 70%)", filter: "blur(30px)" }}
      />
      <div
        className="pointer-events-none fixed top-1/3 -right-24 h-96 w-96 rounded-full opacity-45"
        style={{ background: "radial-gradient(circle, rgba(91,155,213,0.45) 0%, transparent 70%)", filter: "blur(40px)" }}
      />

      <div className="mx-auto max-w-7xl px-6 py-6 flex gap-6 min-h-[100dvh]">
        {/* Persistent Glass Sidebar */}
        <aside className="w-64 flex-shrink-0 flex flex-col gap-4 sticky top-6 h-[calc(100dvh-3rem)]">
          {/* Brand */}
          <div className="glass-strong p-4 flex items-center gap-3" style={{ borderRadius: 24 }}>
            <div
              className="flex h-11 w-11 items-center justify-center rounded-2xl text-white"
              style={{
                background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                boxShadow: "0 8px 20px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
              }}
            >
              <HeartPulse size={22} strokeWidth={2.2} />
            </div>
            <div>
              <p className="text-[17px] font-bold text-foreground leading-none">MediCore</p>
              <p className="text-[11px] font-medium text-foreground/55 mt-1">Health Companion</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="glass-strong p-2.5 flex-1 flex flex-col gap-1.5" style={{ borderRadius: 24 }}>
            {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    "relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[13.5px] font-semibold transition-all",
                    isActive
                      ? "text-white"
                      : "text-foreground/70 hover:bg-white/40 hover:text-foreground"
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        className="absolute inset-0 rounded-2xl gradient-blue"
                        style={{
                          boxShadow:
                            "0 6px 18px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
                        }}
                      />
                    )}
                    <Icon size={18} strokeWidth={2.2} className="relative z-10" />
                    <span className="relative z-10">{label}</span>
                  </>
                )}
              </NavLink>
            ))}

            {/* Daily Adherence Summary Widget */}
            <div className="mt-auto glass-soft p-3.5 rounded-2xl space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-foreground/65">
                <span>Today's Adherence</span>
                <span className="text-foreground font-bold">{adherenceRate}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/50 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${adherenceRate}%`,
                    background: "linear-gradient(90deg, #5B9BD5, #3A7BD5)",
                  }}
                />
              </div>
              <p className="text-[11px] text-foreground/55">
                {takenCountToday}/{totalDosesToday} doses · {streakDays}d streak
              </p>
            </div>

            {!isOnline && (
              <div className="glass-cream rounded-2xl px-3 py-2 flex items-center gap-2 text-[11px] font-semibold text-foreground/80">
                <WifiOff size={14} />
                Offline mode active
              </div>
            )}

            <button
              onClick={() => updateSettings({ desktopFrameMode: true })}
              className="flex items-center justify-center gap-2 rounded-2xl px-3 py-2 text-[12px] font-semibold text-foreground/65 hover:bg-white/40 transition"
            >
              <Smartphone size={14} />
              Mobile Frame View
            </button>
          </nav>

          {/* User Quick Card */}
          <button
            onClick={() => navigate("/profile")}
            className="glass-strong p-3.5 flex items-center gap-3 text-left hover:bg-white/60 transition"
            style={{ borderRadius: 22 }}
          >
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex items-center justify-center text-white text-[13px] font-bold flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-foreground truncate">{user?.name}</p>
              <p className="text-[11px] text-foreground/55 truncate">
                {user?.condition || "Personal Wellness"}
              </p>
            </div>
          </button>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="w-full page-transition-wrapper"
            >
              {element}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};

export default Index;
