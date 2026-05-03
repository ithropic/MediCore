import { Bell, Sparkles, Sun, Pill, ChevronLeft, ChevronRight, Plus, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "./BottomNav";
import IconTile from "./IconTile";
import { useMedications } from "@/store/MedicationStore";
import { useUser } from "@/store/UserStore";
import { Medication } from "@/lib/medications";
import { timeOfDay } from "@/store/MedicationStore";

const DashboardScreen = () => {
  const navigate = useNavigate();
  const { medications, adherenceRate, takenCountToday, totalDosesToday, isTaken, markAsTaken, getNextDose } =
    useMedications();
  const { user } = useUser();

  const displayName = user?.name || "Friend";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Build today's plan: one entry per (med, time)
  const todaysPlan = medications
    .flatMap((m) => m.schedule.map((time) => ({ med: m, time })))
    .sort((a, b) => a.time.localeCompare(b.time));

  const next = getNextDose();

  const handleMark = (med: Medication, time: string) => {
    if (isTaken(med.id, time)) return;
    markAsTaken(med.id, time);
    toast.success(`${med.name} marked as taken`);
  };

  return (
    <div className="relative min-h-full pb-32 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between px-6 pt-4">
        <button
          onClick={() => navigate("/profile")}
          className="flex items-center gap-3 active:scale-[0.97] transition"
        >
          <div
            className="h-12 w-12 rounded-full bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3] p-[2px]"
            style={{ boxShadow: "0 4px 12px rgba(31,42,55,0.15)" }}
          >
            <div className="h-full w-full rounded-full bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex items-center justify-center text-white font-semibold">
              {initials}
            </div>
          </div>
          <div className="text-left">
            <p className="text-[13px] text-foreground/60">Good morning</p>
            <p className="text-[17px] font-semibold text-foreground -mt-0.5">{displayName}</p>
          </div>
        </button>
        <button
          onClick={() => toast("No new notifications")}
          className="glass relative flex h-11 w-11 items-center justify-center rounded-2xl active:scale-95 transition"
        >
          <Bell size={18} strokeWidth={2.2} className="text-foreground" />
          <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#E85C7C]" />
        </button>
      </div>

      {/* Adherence calendar */}
      <div className="px-5 mt-5">
        <AdherenceCalendar />
      </div>

      {/* Adherence card */}
      <div className="px-5 mt-3">
        <div className="glass-strong p-3.5" style={{ borderRadius: 20 }}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-foreground/60">Adherence today</p>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <p className="text-[20px] font-bold text-foreground leading-none">
                  {adherenceRate}
                  <span className="text-[13px] font-semibold text-foreground/50">%</span>
                </p>
                <p className="text-[11px] text-foreground/55">
                  {takenCountToday}/{totalDosesToday} doses
                </p>
              </div>
            </div>
            <IconTile icon={Sparkles} tone="cream" size="sm" />
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/40">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${adherenceRate}%`,
                background: "linear-gradient(90deg, #5B9BD5 0%, #4A90E2 60%, #3A7BD5 100%)",
                boxShadow: "0 0 10px rgba(74,144,226,0.55)",
              }}
            />
          </div>
          {next && (
            <p className="mt-2 text-[11px] text-foreground/60">
              Next: <span className="font-semibold text-foreground">{next.med.name}</span> at {next.time} (in{" "}
              {next.minutesUntil} min)
            </p>
          )}
        </div>
      </div>

      {/* Today's schedule */}
      <div className="px-5 mt-6">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[17px] font-bold text-foreground">Today's plan</p>
          <button
            onClick={() => navigate("/planner")}
            className="text-[13px] font-semibold text-[#3A7BD5] active:scale-95 transition"
          >
            See all
          </button>
        </div>
        <div className="space-y-3">
          {todaysPlan.length === 0 && (
            <div className="glass p-4 text-center text-[13px] text-foreground/60" style={{ borderRadius: 20 }}>
              No medications yet. Tap + to add one.
            </div>
          )}
          {todaysPlan.slice(0, 4).map(({ med, time }) => (
            <ScheduleRow
              key={`${med.id}-${time}`}
              hour={time}
              name={med.name}
              dose={`${med.dosage} · 1 ${med.form}`}
              section={timeOfDay(time)}
              taken={isTaken(med.id, time)}
              onMark={() => handleMark(med, time)}
            />
          ))}
        </div>
      </div>

      {/* Floating add */}
      <button
        onClick={() => navigate("/add")}
        aria-label="Add medication"
        className="absolute bottom-28 right-6 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white active:scale-95 transition"
        style={{
          background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
          boxShadow: "0 12px 28px -6px rgba(74,144,226,0.7), inset 0 1px 1px rgba(255,255,255,0.4)",
        }}
      >
        <Plus size={24} strokeWidth={2.6} />
      </button>

      <BottomNav />
    </div>
  );
};

const AdherenceCalendar = () => {
  const today = new Date();
  const weekdayShort = ["S", "M", "T", "W", "T", "F", "S"];
  const days = Array.from({ length: 15 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (14 - i));
    return d;
  });
  const missedSet = new Set([2, 6, 11]);
  const rangeLabel = `${days[0].toLocaleString("en-US", { month: "short", day: "numeric" })} – ${days[14].toLocaleString("en-US", { month: "short", day: "numeric" })}`;

  return (
    <div className="glass-strong p-3.5" style={{ borderRadius: 20 }}>
      <div className="flex items-center justify-between mb-2.5">
        <div>
          <p className="text-[9px] uppercase tracking-wider font-semibold text-foreground/50">Last 15 days</p>
          <p className="text-[13px] font-bold text-foreground -mt-0.5">{rangeLabel}</p>
        </div>
        <div className="flex gap-1">
          <button className="flex h-6 w-6 items-center justify-center rounded-full bg-white/60 border border-white/70 active:scale-95 transition">
            <ChevronLeft size={12} className="text-foreground/70" />
          </button>
          <button className="flex h-6 w-6 items-center justify-center rounded-full bg-white/60 border border-white/70 active:scale-95 transition">
            <ChevronRight size={12} className="text-foreground/70" />
          </button>
        </div>
      </div>

      <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(8, minmax(0, 1fr))" }}>
        {days.map((d, i) => {
          const isTakenDay = !missedSet.has(i);
          const isToday = i === 14;
          return (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-[8px] font-semibold text-foreground/40 uppercase">
                {weekdayShort[d.getDay()]}
              </span>
              <div
                className={`flex w-full items-center justify-center rounded-md text-[10px] font-semibold transition ${
                  isTakenDay ? "text-white" : "bg-white/40 text-foreground/45 border border-white/50"
                } ${isToday ? "ring-1 ring-[#3A7BD5]/70" : ""}`}
                style={{
                  height: 26,
                  ...(isTakenDay
                    ? {
                        background: "linear-gradient(135deg, #5B9BD5 0%, #3A7BD5 100%)",
                        boxShadow:
                          "0 2px 5px -2px rgba(74,144,226,0.5), inset 0 1px 1px rgba(255,255,255,0.4)",
                      }
                    : {}),
                }}
              >
                {d.getDate()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ScheduleRow = ({
  hour,
  name,
  dose,
  section,
  taken,
  onMark,
}: {
  hour: string;
  name: string;
  dose: string;
  section: "morning" | "afternoon" | "evening";
  taken: boolean;
  onMark: () => void;
}) => (
  <div className="glass flex items-center gap-3 p-3.5" style={{ borderRadius: 22 }}>
    <div
      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3]"
      style={{ boxShadow: "inset 0 1px 1px rgba(255,255,255,0.6)" }}
    >
      {section === "morning" ? (
        <Sun size={20} className="text-[#A0826D]" strokeWidth={2.2} />
      ) : (
        <Pill size={20} className="text-[#A0826D]" strokeWidth={2.2} />
      )}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <p className="text-[15px] font-semibold text-foreground truncate">{name}</p>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground/45">
          {section}
        </span>
      </div>
      <p className="text-[12px] text-foreground/60 truncate">
        {dose} · {hour}
      </p>
    </div>
    <button
      onClick={onMark}
      disabled={taken}
      aria-label={taken ? "Taken" : "Mark as taken"}
      className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold transition active:scale-90 ${
        taken
          ? "bg-gradient-to-br from-[#A8E6CF] to-[#56C596] text-white"
          : "bg-white/60 text-foreground/70 border border-white/70 hover:bg-white/80"
      }`}
      style={taken ? { boxShadow: "0 4px 12px -2px rgba(86,197,150,0.5)" } : {}}
    >
      <Check size={16} strokeWidth={3} />
    </button>
  </div>
);

export default DashboardScreen;
