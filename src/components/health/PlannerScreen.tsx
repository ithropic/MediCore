import { ChevronLeft, MoreHorizontal, Sun, Sunset, Moon, Plus, Pill, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BottomNav from "./BottomNav";
import { useMedications, timeOfDay } from "@/store/MedicationStore";
import { Medication } from "@/lib/medications";

const PlannerScreen = () => {
  const navigate = useNavigate();
  const { medications, isTaken, markAsTaken, unmark, takenCountToday, totalDosesToday, getNextDose } =
    useMedications();

  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay() + 1); // Mon
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  const allDoses = medications.flatMap((m) => m.schedule.map((time) => ({ med: m, time })));
  const morning = allDoses.filter((d) => timeOfDay(d.time) === "morning").sort((a, b) => a.time.localeCompare(b.time));
  const afternoon = allDoses.filter((d) => timeOfDay(d.time) === "afternoon").sort((a, b) => a.time.localeCompare(b.time));
  const evening = allDoses.filter((d) => timeOfDay(d.time) === "evening").sort((a, b) => a.time.localeCompare(b.time));

  const next = getNextDose();
  const remaining = totalDosesToday - takenCountToday;

  const handleToggle = (med: Medication, time: string) => {
    if (isTaken(med.id, time)) {
      unmark(med.id, time);
      toast(`${med.name} unmarked`);
    } else {
      markAsTaken(med.id, time);
      toast.success(`${med.name} taken`);
    }
  };

  return (
    <div className="relative min-h-full pb-32 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4">
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="glass flex h-11 w-11 items-center justify-center rounded-2xl active:scale-95 transition"
        >
          <ChevronLeft size={20} className="text-foreground" />
        </button>
        <div className="text-center">
          <p className="text-[12px] text-foreground/60">
            {today.toLocaleString("en-US", { month: "long" })}
          </p>
          <p className="text-[17px] font-bold text-foreground -mt-0.5">Planner</p>
        </div>
        <button
          onClick={() => toast("More options coming soon")}
          aria-label="More"
          className="glass flex h-11 w-11 items-center justify-center rounded-2xl active:scale-95 transition"
        >
          <MoreHorizontal size={20} className="text-foreground" />
        </button>
      </div>

      {/* Day strip */}
      <div className="px-4 mt-5">
        <div className="glass flex items-center justify-between p-2" style={{ borderRadius: 24 }}>
          {weekDays.map((d) => {
            const active = d.toDateString() === today.toDateString();
            const labels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
            return (
              <button
                key={d.toISOString()}
                className={`flex flex-col items-center justify-center rounded-2xl px-2.5 py-2.5 transition active:scale-95 ${
                  active ? "text-white" : "text-foreground/70"
                }`}
                style={
                  active
                    ? {
                        background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                        boxShadow: "0 6px 16px -4px rgba(74,144,226,0.55)",
                      }
                    : {}
                }
              >
                <span className="text-[10px] font-semibold uppercase opacity-80">{labels[d.getDay()]}</span>
                <span className="text-[15px] font-bold mt-0.5">{d.getDate()}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Progress ring */}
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
                strokeDashoffset={`${2 * Math.PI * 34 * (1 - (totalDosesToday ? takenCountToday / totalDosesToday : 0))}`}
                style={{ filter: "drop-shadow(0 0 6px rgba(74,144,226,0.6))", transition: "stroke-dashoffset 0.5s" }}
              />
              <defs>
                <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#5B9BD5" />
                  <stop offset="100%" stopColor="#3A7BD5" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[18px] font-bold text-foreground leading-none">
                {takenCountToday}/{totalDosesToday}
              </span>
              <span className="text-[9px] text-foreground/60 mt-0.5">doses</span>
            </div>
          </div>
          <div className="flex-1">
            <p className="text-[12px] text-foreground/60 font-medium">
              {today.toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric" })}
            </p>
            <p className="text-[18px] font-bold text-foreground mt-0.5">
              {remaining > 0 ? `${remaining} left today` : "All done!"}
            </p>
            {next && (
              <p className="text-[12px] text-foreground/60 mt-1">
                Next dose at {next.time} — {next.med.name}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Schedule by time */}
      <div className="px-5 mt-6 space-y-5">
        <TimeSection icon={Sun} tone="from-[#FFD89B] to-[#F4A261]" title="Morning" sub="Before 12:00">
          {morning.length === 0 && <Empty />}
          {morning.map(({ med, time }) => (
            <PlanItem
              key={`${med.id}-${time}`}
              name={med.name}
              dose={med.dosage}
              hour={time}
              taken={isTaken(med.id, time)}
              onClick={() => handleToggle(med, time)}
            />
          ))}
        </TimeSection>

        <TimeSection icon={Sunset} tone="from-[#FFB997] to-[#E76F51]" title="Afternoon" sub="12:00 — 18:00">
          {afternoon.length === 0 && <Empty />}
          {afternoon.map(({ med, time }) => (
            <PlanItem
              key={`${med.id}-${time}`}
              name={med.name}
              dose={med.dosage}
              hour={time}
              taken={isTaken(med.id, time)}
              onClick={() => handleToggle(med, time)}
            />
          ))}
        </TimeSection>

        <TimeSection icon={Moon} tone="from-[#A4B8E0] to-[#5B6FB0]" title="Evening" sub="After 18:00">
          {evening.length === 0 && <Empty />}
          {evening.map(({ med, time }) => (
            <PlanItem
              key={`${med.id}-${time}`}
              name={med.name}
              dose={med.dosage}
              hour={time}
              taken={isTaken(med.id, time)}
              onClick={() => handleToggle(med, time)}
            />
          ))}
        </TimeSection>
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

const Empty = () => (
  <div className="glass p-3 text-center text-[12px] text-foreground/55" style={{ borderRadius: 18 }}>
    Nothing scheduled
  </div>
);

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

const PlanItem = ({
  name,
  dose,
  hour,
  taken,
  onClick,
}: {
  name: string;
  dose: string;
  hour: string;
  taken: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`w-full glass flex items-center gap-3 p-3 text-left active:scale-[0.98] transition ${
      taken ? "opacity-80" : ""
    }`}
    style={{ borderRadius: 20 }}
  >
    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3]">
      <Pill size={18} className="text-[#A0826D]" strokeWidth={2.2} />
    </div>
    <div className="flex-1">
      <p className="text-[14.5px] font-semibold text-foreground leading-tight">{name}</p>
      <p className="text-[11.5px] text-foreground/55">
        {dose} · {hour}
      </p>
    </div>
    {taken ? (
      <span
        className="flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-white"
        style={{ background: "linear-gradient(135deg, #A8E6CF, #56C596)" }}
      >
        <Check size={12} strokeWidth={3} />
        Taken
      </span>
    ) : (
      <span className="rounded-full bg-white/60 px-3 py-1 text-[11px] font-semibold text-foreground/60 border border-white/70">
        Tap to take
      </span>
    )}
  </button>
);

export default PlannerScreen;
