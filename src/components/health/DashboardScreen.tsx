import { Bell, Heart, Activity, Droplet, FlaskConical, Sparkles, ChevronRight, Sun, Pill } from "lucide-react";
import BottomNav from "./BottomNav";
import IconTile from "./IconTile";

const DashboardScreen = () => {
  return (
    <div className="relative min-h-full pb-32 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-4">
        <div className="flex items-center gap-3">
          <div
            className="h-12 w-12 rounded-full bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3] p-[2px]"
            style={{ boxShadow: "0 4px 12px rgba(31,42,55,0.15)" }}
          >
            <div className="h-full w-full rounded-full bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex items-center justify-center text-white font-semibold">
              EM
            </div>
          </div>
          <div>
            <p className="text-[13px] text-foreground/60">Good morning</p>
            <p className="text-[17px] font-semibold text-foreground -mt-0.5">Emma Carter</p>
          </div>
        </div>
        <button className="glass flex h-11 w-11 items-center justify-center rounded-2xl">
          <Bell size={18} strokeWidth={2.2} className="text-foreground" />
          <span className="absolute h-2 w-2 -translate-x-2.5 -translate-y-2.5 rounded-full bg-[#E85C7C]" />
        </button>
      </div>

      {/* Regularity card */}
      <div className="px-5 mt-6">
        <div className="glass-strong p-5" style={{ borderRadius: 28 }}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[13px] font-medium text-foreground/60">Adherence today</p>
              <p className="mt-1 text-[28px] font-bold text-foreground leading-none">
                86<span className="text-[18px] font-semibold text-foreground/50">%</span>
              </p>
              <p className="mt-1.5 text-[12px] text-foreground/60">6 of 7 doses taken on time</p>
            </div>
            <IconTile icon={Sparkles} tone="cream" size="md" />
          </div>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/40">
            <div
              className="h-full rounded-full"
              style={{
                width: "86%",
                background: "linear-gradient(90deg, #5B9BD5 0%, #4A90E2 60%, #3A7BD5 100%)",
                boxShadow: "0 0 12px rgba(74,144,226,0.6)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Health stats grid */}
      <div className="px-5 mt-5 grid grid-cols-2 gap-3">
        <StatCard icon={Heart} tone="rose" label="Heart rate" value="72" unit="bpm" trend="+2" />
        <StatCard icon={Activity} tone="blue" label="Pressure" value="118/76" unit="mmHg" trend="stable" />
        <StatCard icon={Droplet} tone="violet" label="Sugar" value="5.4" unit="mmol/L" trend="-0.2" />
        <StatCard icon={FlaskConical} tone="mint" label="Hemoglobin" value="14.2" unit="g/dL" trend="+0.3" />
      </div>

      {/* AI Insight */}
      <div className="px-5 mt-5">
        <div className="glass-cream p-5" style={{ borderRadius: 28 }}>
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5]"
              style={{ boxShadow: "0 6px 16px -4px rgba(74,144,226,0.5)" }}
            >
              <Sparkles size={18} className="text-white" strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-[#A0826D]">AI Insight</p>
              <p className="text-[15px] font-semibold text-foreground -mt-0.5">Daily summary</p>
            </div>
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-foreground/75">
            Your blood pressure trend looks great this week. Consider drinking 500ml more water — your sugar dipped slightly after lunch.
          </p>
          <button className="mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[#3A7BD5]">
            View details <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Today's schedule */}
      <div className="px-5 mt-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[17px] font-bold text-foreground">Today's plan</p>
          <button className="text-[13px] font-semibold text-[#3A7BD5]">See all</button>
        </div>
        <div className="space-y-3">
          <ScheduleRow time="Morning" hour="08:00" name="Metformin" dose="500 mg · 1 tablet" icon={Sun} taken />
          <ScheduleRow time="Afternoon" hour="14:00" name="Vitamin D3" dose="1000 IU · 1 capsule" icon={Pill} taken />
          <ScheduleRow time="Evening" hour="21:00" name="Atorvastatin" dose="20 mg · 1 tablet" icon={Pill} />
        </div>
      </div>

      <BottomNav active="vitals" />
    </div>
  );
};

const StatCard = ({ icon, tone, label, value, unit, trend }: any) => (
  <div className="glass p-4" style={{ borderRadius: 24 }}>
    <div className="flex items-center justify-between">
      <IconTile icon={icon} tone={tone} size="sm" />
      <span className="text-[11px] font-semibold text-foreground/50">{trend}</span>
    </div>
    <p className="mt-3 text-[12px] font-medium text-foreground/60">{label}</p>
    <div className="flex items-baseline gap-1 mt-0.5">
      <p className="text-[22px] font-bold text-foreground leading-tight">{value}</p>
      <p className="text-[11px] font-medium text-foreground/50">{unit}</p>
    </div>
  </div>
);

const ScheduleRow = ({ time, hour, name, dose, icon: Icon, taken }: any) => (
  <div className="glass flex items-center gap-3 p-3.5" style={{ borderRadius: 22 }}>
    <div
      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3]"
      style={{ boxShadow: "inset 0 1px 1px rgba(255,255,255,0.6)" }}
    >
      <Icon size={20} className="text-[#A0826D]" strokeWidth={2.2} />
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <p className="text-[15px] font-semibold text-foreground truncate">{name}</p>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground/45">{time}</span>
      </div>
      <p className="text-[12px] text-foreground/60 truncate">{dose} · {hour}</p>
    </div>
    <button
      className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold transition ${
        taken
          ? "bg-gradient-to-br from-[#A8E6CF] to-[#56C596] text-white"
          : "bg-white/60 text-foreground/50 border border-white/70"
      }`}
      style={taken ? { boxShadow: "0 4px 12px -2px rgba(86,197,150,0.5)" } : {}}
    >
      {taken ? "✓" : ""}
    </button>
  </div>
);

export default DashboardScreen;
