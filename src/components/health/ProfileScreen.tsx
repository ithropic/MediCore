import { ChevronRight, Bell, Shield, HeartPulse, Settings, LogOut, ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "./BottomNav";
import { useMedications } from "@/store/MedicationStore";
import { useUser } from "@/store/UserStore";

const ProfileScreen = () => {
  const navigate = useNavigate();
  const { medications, adherenceRate } = useMedications();
  const { user, clearUser } = useUser();

  const displayName = user?.name || "Friend";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const handleSignOut = () => {
    clearUser();
    toast.success("Signed out");
    navigate("/", { replace: true });
  };

  return (
    <div className="relative min-h-full pb-32 pt-2">
      <div className="flex items-center justify-between px-5 pt-4">
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="glass flex h-11 w-11 items-center justify-center rounded-2xl active:scale-95 transition"
        >
          <ChevronLeft size={20} className="text-foreground" />
        </button>
        <p className="text-[17px] font-bold text-foreground">Profile</p>
        <div className="h-11 w-11" />
      </div>

      <div className="px-6 pt-3">
        <p className="text-[11px] uppercase tracking-wider font-semibold text-foreground/50">Account</p>
        <h1 className="text-[24px] font-bold text-foreground -mt-0.5">{displayName}</h1>
      </div>

      <div className="px-5 mt-5">
        <div className="glass-strong p-5 flex items-center gap-4" style={{ borderRadius: 24 }}>
          <div
            className="h-16 w-16 rounded-full bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex items-center justify-center text-white text-[20px] font-semibold"
            style={{ boxShadow: "0 6px 16px -4px rgba(74,144,226,0.5)" }}
          >
            {initials}
          </div>
          <div className="flex-1">
            <p className="text-[15px] font-semibold text-foreground">{displayName}</p>
            <p className="text-[12px] text-foreground/60">{user?.email || "No email set"}</p>
            {user?.condition && (
              <p className="text-[11px] text-foreground/50 mt-0.5">{user.condition}</p>
            )}
          </div>
        </div>
      </div>

      <div className="px-5 mt-4 grid grid-cols-3 gap-3">
        <Stat label="Streak" value="14d" />
        <Stat label="Adherence" value={`${adherenceRate}%`} />
        <Stat label="Meds" value={String(medications.length)} />
      </div>

      <div className="px-5 mt-5 space-y-2.5">
        <Row icon={HeartPulse} label="Health profile" onClick={() => toast("Health profile coming soon")} />
        <Row icon={Bell} label="Notifications" onClick={() => toast("Notifications coming soon")} />
        <Row icon={Shield} label="Privacy & data" onClick={() => toast("Privacy settings coming soon")} />
        <Row icon={Settings} label="Settings" onClick={() => toast("Settings coming soon")} />
        <Row
          icon={LogOut}
          label="Sign out"
          onClick={handleSignOut}
        />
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

const Row = ({ icon: Icon, label, onClick }: { icon: any; label: string; onClick: () => void }) => (
  <button
    onClick={onClick}
    className="glass w-full flex items-center gap-3 p-3.5 active:scale-[0.98] transition hover:bg-white/40"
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
