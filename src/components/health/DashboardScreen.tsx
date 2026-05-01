import { Bell, Sparkles, Sun, Pill, ChevronLeft, ChevronRight } from "lucide-react";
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
      <div className="px-5 mt-5">
        <div className="glass-strong p-3.5" style={{ borderRadius: 20 }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-foreground/60">Adherence today</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <p className="text-[20px] font-bold text-foreground leading-none">
                  86<span className="text-[13px] font-semibold text-foreground/50">%</span>
                </p>
                <p className="text-[11px] text-foreground/55">6/7 doses</p>
              </div>
            </div>
            <IconTile icon={Sparkles} tone="cream" size="sm" />
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/40">
            <div
              className="h-full rounded-full"
              style={{
                width: "86%",
                background: "linear-gradient(90deg, #5B9BD5 0%, #4A90E2 60%, #3A7BD5 100%)",
                boxShadow: "0 0 10px rgba(74,144,226,0.55)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Adherence calendar */}
      <div className="px-5 mt-3">
        <AdherenceCalendar />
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

const AdherenceCalendar = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const monthName = today.toLocaleString("en-US", { month: "long" });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7; // Monday-first
  const weekdays = ["M", "T", "W", "T", "F", "S", "S"];

  // Mock adherence: most past days taken, a few missed
  const missedDays = new Set([3, 9, 16, 22]);
  const takenDays = new Set<number>();
  for (let d = 1; d <= today.getDate(); d++) {
    if (!missedDays.has(d)) takenDays.add(d);
  }

  const cells: (number | null)[] = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="glass-strong p-3.5" style={{ borderRadius: 20 }}>
      <div className="flex items-center justify-between mb-2.5">
        <div>
          <p className="text-[9px] uppercase tracking-wider font-semibold text-foreground/50">Adherence</p>
          <p className="text-[13px] font-bold text-foreground -mt-0.5">{monthName} {year}</p>
        </div>
        <div className="flex gap-1">
          <button className="flex h-6 w-6 items-center justify-center rounded-full bg-white/60 border border-white/70">
            <ChevronLeft size={12} className="text-foreground/70" />
          </button>
          <button className="flex h-6 w-6 items-center justify-center rounded-full bg-white/60 border border-white/70">
            <ChevronRight size={12} className="text-foreground/70" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {weekdays.map((d, i) => (
          <div key={i} className="text-center text-[9px] font-semibold text-foreground/40 uppercase">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (day === null) return <div key={i} style={{ height: 26 }} />;
          const isTaken = takenDays.has(day);
          const isToday = day === today.getDate();
          return (
            <div
              key={i}
              className={`flex items-center justify-center rounded-md text-[11px] font-semibold transition ${
                isTaken
                  ? "text-white"
                  : "bg-white/40 text-foreground/45 border border-white/50"
              } ${isToday ? "ring-1 ring-[#3A7BD5]/60" : ""}`}
              style={{
                height: 26,
                ...(isTaken
                  ? {
                      background: "linear-gradient(135deg, #5B9BD5 0%, #3A7BD5 100%)",
                      boxShadow: "0 2px 5px -2px rgba(74,144,226,0.5), inset 0 1px 1px rgba(255,255,255,0.4)",
                    }
                  : {}),
              }}
            >
              {day}
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center gap-4 text-[10px]">
        <div className="flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded"
            style={{ background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)" }}
          />
          <span className="text-foreground/60 font-medium">Taken</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded bg-white/40 border border-white/60" />
          <span className="text-foreground/60 font-medium">Missed</span>
        </div>
      </div>
    </div>
  );
};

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
