import { ChevronRight, Bell, Shield, HeartPulse, Settings, LogOut } from "lucide-react";
import BottomNav from "./BottomNav";

const ProfileScreen = () => {
  return (
    <div className="relative min-h-full pb-32 pt-2">
      <div className="px-6 pt-4">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-foreground/50">
          Profile
        </p>
        <h1 className="text-[24px] font-bold text-foreground -mt-0.5">Emma Carter</h1>
      </div>

      <div className="px-5 mt-5">
        <div className="glass-strong p-5 flex items-center gap-4" style={{ borderRadius: 24 }}>
          <div
            className="h-16 w-16 rounded-full bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex items-center justify-center text-white text-[20px] font-semibold"
            style={{ boxShadow: "0 6px 16px -4px rgba(74,144,226,0.5)" }}
          >
            EM
          </div>
          <div className="flex-1">
            <p className="text-[15px] font-semibold text-foreground">Emma Carter</p>
            <p className="text-[12px] text-foreground/60">emma.c@pulse.health</p>
            <p className="text-[11px] text-foreground/50 mt-0.5">Age 34 · Type 2 diabetes</p>
          </div>
        </div>
      </div>

      <div className="px-5 mt-4 grid grid-cols-3 gap-3">
        <Stat label="Streak" value="14d" />
        <Stat label="Adherence" value="86%" />
        <Stat label="Meds" value="3" />
      </div>

      <div className="px-5 mt-5 space-y-2.5">
        <Row icon={HeartPulse} label="Health profile" />
        <Row icon={Bell} label="Notifications" />
        <Row icon={Shield} label="Privacy & data" />
        <Row icon={Settings} label="Settings" />
        <Row icon={LogOut} label="Sign out" />
      </div>

      <BottomNav />
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="glass p-3 text-center" style={{ borderRadius: 18 }}>
    <p className="text-[16px] font-bold text-foreground">{value}</p>
    <p className="text-[10px] text-foreground/55 font-medium">{label}</p>
  </div>
);

const Row = ({ icon: Icon, label }: any) => (
  <button
    className="glass w-full flex items-center gap-3 p-3.5"
    style={{ borderRadius: 20 }}
  >
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/60">
      <Icon size={17} className="text-[#3A7BD5]" strokeWidth={2.2} />
    </div>
    <span className="flex-1 text-left text-[14px] font-semibold text-foreground">{label}</span>
    <ChevronRight size={16} className="text-foreground/40" />
  </button>
);

export default ProfileScreen;
