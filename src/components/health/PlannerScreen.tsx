import { ChevronLeft, MoreHorizontal, Sun, Sunset, Moon, Plus, Pill } from "lucide-react";
import BottomNav from "./BottomNav";

const days = [
  { d: "Mon", n: 12 },
  { d: "Tue", n: 13 },
  { d: "Wed", n: 14, active: true },
  { d: "Thu", n: 15 },
  { d: "Fri", n: 16 },
  { d: "Sat", n: 17 },
  { d: "Sun", n: 18 },
];

const PlannerScreen = () => {
  return (
    <div className="relative min-h-full pb-32 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4">
        <button className="glass flex h-11 w-11 items-center justify-center rounded-2xl">
          <ChevronLeft size={20} className="text-foreground" />
        </button>
        <div className="text-center">
          <p className="text-[12px] text-foreground/60">November</p>
          <p className="text-[17px] font-bold text-foreground -mt-0.5">Planner</p>
        </div>
        <button className="glass flex h-11 w-11 items-center justify-center rounded-2xl">
          <MoreHorizontal size={20} className="text-foreground" />
        </button>
      </div>

      {/* Day strip */}
      <div className="px-4 mt-5">
        <div className="glass flex items-center justify-between p-2" style={{ borderRadius: 24 }}>
          {days.map((day) => (
            <button
              key={day.d}
              className={`flex flex-col items-center justify-center rounded-2xl px-2.5 py-2.5 transition ${
                day.active ? "text-white" : "text-foreground/70"
              }`}
              style={
                day.active
                  ? {
                      background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                      boxShadow: "0 6px 16px -4px rgba(74,144,226,0.55)",
                    }
                  : {}
              }
            >
              <span className="text-[10px] font-semibold uppercase opacity-80">{day.d}</span>
              <span className="text-[15px] font-bold mt-0.5">{day.n}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Progress ring summary */}
      <div className="px-5 mt-5">
        <div className="glass-strong p-5 flex items-center gap-5" style={{ borderRadius: 28 }}>
          <div className="relative h-20 w-20 flex-shrink-0">
            <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
              <circle cx="40" cy="40" r="34" stroke="rgba(255,255,255,0.5)" strokeWidth="8" fill="none" />
              <circle
                cx="40"
                cy="40"
                r="34"
                stroke="url(#grad)"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={`${2 * Math.PI * 34}`}
                strokeDashoffset={`${2 * Math.PI * 34 * (1 - 0.66)}`}
                style={{ filter: "drop-shadow(0 0 6px rgba(74,144,226,0.6))" }}
              />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#5B9BD5" />
                  <stop offset="100%" stopColor="#3A7BD5" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[18px] font-bold text-foreground leading-none">4/6</span>
              <span className="text-[9px] text-foreground/60 mt-0.5">doses</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-[12px] text-foreground/60 font-medium">Wednesday, Nov 14</p>
            <p className="text-[18px] font-bold text-foreground mt-0.5">2 left today</p>
            <p className="text-[12px] text-foreground/60 mt-1">Next dose at 14:00 — Vitamin D3</p>
          </div>
        </div>
      </div>

      {/* Schedule by time of day */}
      <div className="px-5 mt-6 space-y-5">
        <TimeSection icon={Sun} tone="from-[#FFD89B] to-[#F4A261]" title="Morning" sub="08:00 — 11:00">
          <PlanItem name="Metformin" dose="500 mg" hour="08:00" status="taken" />
          <PlanItem name="Aspirin" dose="100 mg" hour="09:30" status="taken" />
        </TimeSection>

        <TimeSection icon={Sunset} tone="from-[#FFB997] to-[#E76F51]" title="Afternoon" sub="12:00 — 17:00">
          <PlanItem name="Vitamin D3" dose="1000 IU" hour="14:00" status="upcoming" />
          <PlanItem name="Omega-3" dose="1 capsule" hour="15:00" status="upcoming" />
        </TimeSection>

        <TimeSection icon={Moon} tone="from-[#A4B8E0] to-[#5B6FB0]" title="Evening" sub="19:00 — 22:00">
          <PlanItem name="Atorvastatin" dose="20 mg" hour="21:00" status="upcoming" />
          <PlanItem name="Magnesium" dose="200 mg" hour="22:00" status="upcoming" />
        </TimeSection>
      </div>

      {/* Floating add */}
      <button
        className="absolute bottom-28 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white"
        style={{
          background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
          boxShadow: "0 12px 28px -6px rgba(74,144,226,0.7), inset 0 1px 1px rgba(255,255,255,0.4)",
        }}
      >
        <Plus size={24} strokeWidth={2.6} />
      </button>

      <BottomNav active="planner" />
    </div>
  );
};

const TimeSection = ({ icon: Icon, tone, title, sub, children }: any) => (
  <div>
    <div className="flex items-center gap-2.5 mb-2.5 px-1">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${tone}`}
        style={{ boxShadow: "0 4px 10px -2px rgba(31,42,55,0.18)" }}
      >
        <Icon size={16} className="text-white" strokeWidth={2.4} />
      </div>
      <div>
        <p className="text-[15px] font-bold text-foreground leading-none">{title}</p>
        <p className="text-[11px] text-foreground/55 mt-0.5">{sub}</p>
      </div>
    </div>
    <div className="space-y-2">{children}</div>
  </div>
);

const PlanItem = ({ name, dose, hour, status }: any) => (
  <div className="glass flex items-center gap-3 p-3" style={{ borderRadius: 20 }}>
    <div
      className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3]"
    >
      <Pill size={18} className="text-[#A0826D]" strokeWidth={2.2} />
    </div>
    <div className="flex-1">
      <p className="text-[14.5px] font-semibold text-foreground leading-tight">{name}</p>
      <p className="text-[11.5px] text-foreground/55">{dose} · {hour}</p>
    </div>
    {status === "taken" ? (
      <span
        className="rounded-full px-3 py-1 text-[11px] font-semibold text-white"
        style={{ background: "linear-gradient(135deg, #A8E6CF, #56C596)" }}
      >
        Taken
      </span>
    ) : (
      <span className="rounded-full bg-white/60 px-3 py-1 text-[11px] font-semibold text-foreground/60 border border-white/70">
        Upcoming
      </span>
    )}
  </div>
);

export default PlannerScreen;
