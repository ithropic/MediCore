import { useMemo, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Moon,
  MoreHorizontal,
  PackagePlus,
  Pill,
  Plus,
  Sun,
  Sunset,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useMedications, timeOfDay } from "@/store/MedicationStore";
import { useIsCompact } from "@/hooks/use-mobile";
import { Medication, formatDateKey, getScheduledDosesForDate } from "@/lib/medications";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

const PlannerScreen = () => {
  const navigate = useNavigate();
  const isCompact = useIsCompact();
  const {
    medications,
    isTaken,
    markAsTaken,
    unmark,
    logAsNeededDose,
    refillMedication,
    removeMedication,
    getNextDose,
  } = useMedications();

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [weekOffset, setWeekOffset] = useState(0);
  const [manageOpen, setManageOpen] = useState(false);

  const today = new Date();
  const todayKey = formatDateKey(today);
  const selectedKey = formatDateKey(selectedDate);
  const isTodaySelected = selectedKey === todayKey;

  const weekDays = useMemo(() => {
    const anchor = new Date();
    anchor.setDate(anchor.getDate() + weekOffset * 7);
    const day = anchor.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const weekStart = new Date(anchor);
    weekStart.setDate(anchor.getDate() + diffToMon);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return d;
    });
  }, [weekOffset]);

  const allDoses = useMemo(
    () => getScheduledDosesForDate(medications, selectedDate),
    [medications, selectedDate]
  );

  const morning = allDoses.filter((d) => timeOfDay(d.time) === "morning");
  const afternoon = allDoses.filter((d) => timeOfDay(d.time) === "afternoon");
  const evening = allDoses.filter((d) => timeOfDay(d.time) === "evening");
  const prnMeds = medications.filter((m) => m.frequency === "As needed");

  const totalForDay = allDoses.length;
  const takenForDay = allDoses.filter((d) => isTaken(d.med.id, d.time, selectedKey)).length;
  const remaining = Math.max(0, totalForDay - takenForDay);
  const next = getNextDose();

  const handleToggle = (med: Medication, time: string) => {
    if (isTaken(med.id, time, selectedKey)) {
      unmark(med.id, time, selectedKey);
      toast(`${med.name} unmarked`);
    } else {
      markAsTaken(med.id, time, selectedKey);
      toast.success(`${med.name} taken`);
    }
  };

  const handleMarkSection = (doses: Array<{ med: Medication; time: string }>, label: string) => {
    let count = 0;
    for (const d of doses) {
      if (!isTaken(d.med.id, d.time, selectedKey)) {
        markAsTaken(d.med.id, d.time, selectedKey);
        count++;
      }
    }
    toast.success(count > 0 ? `Marked ${count} ${label} dose(s) taken` : `All ${label} doses already taken`);
  };

  return (
    <div className={`relative min-h-full pt-2 ${isCompact ? "pb-24" : "pb-10"}`}>
      {/* Header */}
      {isCompact ? (
        <div className="flex items-center justify-between pt-2 px-4">
          <button
            onClick={() => navigate(-1)}
            aria-label="Back"
            className="glass flex h-10 w-10 items-center justify-center rounded-2xl active:scale-95 transition"
          >
            <ChevronLeft size={19} className="text-foreground" />
          </button>
          <div className="text-center">
            <p className="text-[11.5px] text-foreground/60">
              {selectedDate.toLocaleString("en-US", { month: "long", year: "numeric" })}
            </p>
            <p className="text-[16px] font-bold text-foreground -mt-0.5">Planner</p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                aria-label="More planner options"
                className="glass flex h-10 w-10 items-center justify-center rounded-2xl active:scale-95 transition"
              >
                <MoreHorizontal size={19} className="text-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="glass-strong border-white/60 rounded-2xl p-1.5 w-52">
              <DropdownMenuItem onClick={() => navigate("/add")} className="rounded-xl cursor-pointer">
                <Plus size={15} className="mr-2 text-[#3A7BD5]" /> Add medication
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setManageOpen(true)} className="rounded-xl cursor-pointer">
                <Pill size={15} className="mr-2 text-[#3A7BD5]" /> Manage & refill meds
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleMarkSection(allDoses, "day")}
                className="rounded-xl cursor-pointer"
              >
                <Check size={15} className="mr-2 text-emerald-600" /> Mark all doses taken
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="flex items-center justify-between pt-2 px-2">
          <div>
            <p className="text-[13px] font-medium text-foreground/65">
              {selectedDate.toLocaleString("en-US", { month: "long", year: "numeric" })}
            </p>
            <h1 className="text-[24px] font-bold text-foreground leading-tight">Medication Planner</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate("/add")}
              className="gradient-blue text-white flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-[13.5px] font-semibold shadow active:scale-95 transition"
            >
              <Plus size={16} strokeWidth={2.5} />
              Add Medication
            </button>
            <button
              onClick={() => setManageOpen(true)}
              className="glass flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-[13.5px] font-semibold text-foreground/85 hover:bg-white/60 transition"
            >
              <Pill size={16} className="text-[#3A7BD5]" />
              Manage ({medications.length})
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  aria-label="More planner options"
                  className="glass flex h-11 w-11 items-center justify-center rounded-2xl hover:bg-white/60 active:scale-95 transition"
                >
                  <MoreHorizontal size={19} className="text-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="glass-strong border-white/60 rounded-2xl p-1.5 w-52">
                <DropdownMenuItem onClick={() => navigate("/add")} className="rounded-xl cursor-pointer">
                  <Plus size={15} className="mr-2 text-[#3A7BD5]" /> Add medication
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setManageOpen(true)} className="rounded-xl cursor-pointer">
                  <Pill size={15} className="mr-2 text-[#3A7BD5]" /> Manage & refill meds
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => handleMarkSection(allDoses, "day")}
                  className="rounded-xl cursor-pointer"
                >
                  <Check size={15} className="mr-2 text-emerald-600" /> Mark all doses taken
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}

      {/* Day strip */}
      <div className={`mt-4 ${isCompact ? "px-4" : "px-2"}`}>
        <div className={`glass flex items-center ${isCompact ? "gap-0.5 p-1.5" : "gap-1.5 p-2"}`} style={{ borderRadius: 22 }}>
          <button
            aria-label="Previous week"
            onClick={() => setWeekOffset((w) => w - 1)}
            className={`flex ${isCompact ? "h-9 w-7" : "h-11 w-9"} items-center justify-center rounded-xl text-foreground/65 hover:bg-white/45 active:scale-95 flex-shrink-0`}
          >
            <ChevronLeft size={isCompact ? 15 : 17} />
          </button>
          <div className={`flex-1 grid grid-cols-7 ${isCompact ? "gap-0.5" : "gap-1.5"}`}>
            {weekDays.map((d) => {
              const dKey = formatDateKey(d);
              const active = dKey === selectedKey;
              const isToday = dKey === todayKey;
              const labels = ["S", "M", "T", "W", "T", "F", "S"];
              return (
                <button
                  key={dKey}
                  onClick={() => setSelectedDate(d)}
                  className={`flex flex-col items-center justify-center rounded-xl ${
                    isCompact ? "py-1.5" : "py-2.5"
                  } transition active:scale-95 ${
                    active
                      ? "text-white"
                      : isToday
                      ? "bg-white/50 text-[#3A7BD5]"
                      : "text-foreground/75 hover:bg-white/35"
                  }`}
                  style={
                    active
                      ? {
                          background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                          boxShadow: "0 4px 12px -3px rgba(74,144,226,0.55)",
                        }
                      : {}
                  }
                >
                  <span className={`${isCompact ? "text-[9.5px]" : "text-[11px]"} font-semibold uppercase opacity-80`}>
                    {labels[d.getDay()]}
                  </span>
                  <span className={`${isCompact ? "text-[13.5px]" : "text-[16px]"} font-bold mt-0.5`}>
                    {d.getDate()}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            aria-label="Next week"
            onClick={() => setWeekOffset((w) => w + 1)}
            className={`flex ${isCompact ? "h-9 w-7" : "h-11 w-9"} items-center justify-center rounded-xl text-foreground/65 hover:bg-white/45 active:scale-95 flex-shrink-0`}
          >
            <ChevronRight size={isCompact ? 15 : 17} />
          </button>
        </div>
        {!isTodaySelected && (
          <div className="flex justify-center mt-2">
            <button
              onClick={() => {
                setWeekOffset(0);
                setSelectedDate(new Date());
              }}
              className="glass rounded-full px-3.5 py-1 text-[12px] font-semibold text-[#3A7BD5]"
            >
              Jump back to Today
            </button>
          </div>
        )}
      </div>

      <div
        className={`mt-5 grid gap-4 ${
          isCompact ? "px-4 grid-cols-1" : "px-2 grid-cols-12 gap-5 lg:gap-6 items-start"
        }`}
      >
        {/* Progress Summary */}
        <div className={`${isCompact ? "space-y-3" : "col-span-4 space-y-4"}`}>
          <div className={`glass-strong ${isCompact ? "p-4" : "p-5"} flex items-center gap-4`} style={{ borderRadius: 24 }}>
            <div
              className="relative flex-shrink-0"
              style={{ width: isCompact ? 72 : 84, height: isCompact ? 72 : 84 }}
            >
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
                  strokeDashoffset={`${2 * Math.PI * 34 * (1 - (totalForDay ? takenForDay / totalForDay : 0))}`}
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
                <span className={`${isCompact ? "text-[16px]" : "text-[19px]"} font-bold text-foreground leading-none`}>
                  {takenForDay}/{totalForDay}
                </span>
                <span className={`${isCompact ? "text-[9px]" : "text-[10.5px]"} text-foreground/60 mt-0.5`}>
                  doses
                </span>
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <p className={`${isCompact ? "text-[11.5px]" : "text-[13px]"} text-foreground/65 font-medium`}>
                {selectedDate.toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric" })}
              </p>
              <p className={`${isCompact ? "text-[17px]" : "text-[21px]"} font-bold text-foreground mt-0.5`}>
                {totalForDay === 0
                  ? "No scheduled doses"
                  : remaining > 0
                  ? `${remaining} left`
                  : "All done!"}
              </p>
              {isTodaySelected && next && (
                <p className={`${isCompact ? "text-[11.5px]" : "text-[12.5px]"} text-foreground/65 mt-1 truncate`}>
                  Next: {next.time} — {next.med.name}
                </p>
              )}
            </div>
          </div>

          <div className={`grid gap-2.5 ${isCompact ? "grid-cols-2" : "grid-cols-1"}`}>
            <button
              onClick={() => navigate("/add")}
              className={`gradient-blue text-white ${
                isCompact ? "text-[13px] py-3" : "text-[14.5px] py-3.5"
              } font-semibold rounded-2xl flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition`}
            >
              <Plus size={17} strokeWidth={2.5} />
              Add Med
            </button>
            <button
              onClick={() => setManageOpen(true)}
              className={`glass ${
                isCompact ? "text-[13px] py-3" : "text-[14.5px] py-3.5"
              } font-semibold text-foreground/85 rounded-2xl flex items-center justify-center gap-2 hover:bg-white/55 transition`}
            >
              <PackagePlus size={16} className="text-[#3A7BD5]" />
              Manage ({medications.length})
            </button>
          </div>

          {!isCompact && medications.length > 0 && (
            <div className="glass-strong p-5 space-y-3" style={{ borderRadius: 24 }}>
              <div className="flex items-center justify-between">
                <p className="text-[11.5px] uppercase tracking-wider font-semibold text-foreground/55">
                  Medication Supply
                </p>
                <button
                  onClick={() => setManageOpen(true)}
                  className="text-[12px] font-semibold text-[#3A7BD5] hover:underline"
                >
                  Edit all
                </button>
              </div>
              <div className="space-y-2.5">
                {medications.map((med) => {
                  const isLow = med.remainingPills <= (med.lowStockThreshold ?? 14);
                  const pct = Math.min(100, Math.round((med.remainingPills / 60) * 100));
                  return (
                    <div key={med.id} className="glass p-3 rounded-2xl space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[14px] font-semibold text-foreground truncate">{med.name}</p>
                          <p className="text-[11.5px] text-foreground/60">
                            {med.remainingPills} {med.form.toLowerCase()}s left
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {isLow && (
                            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10.5px] font-bold text-amber-800">
                              Low
                            </span>
                          )}
                          <button
                            onClick={() => {
                              refillMedication(med.id, 30);
                              toast.success(`Refilled ${med.name} (+30)`);
                            }}
                            className="rounded-xl bg-white/75 px-2.5 py-1 text-[11.5px] font-bold text-[#3A7BD5] hover:bg-white transition"
                          >
                            +30
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/50 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isLow
                              ? "bg-gradient-to-r from-amber-400 to-amber-500"
                              : "bg-gradient-to-r from-[#5B9BD5] to-[#3A7BD5]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Time-of-day Sections */}
        <div className={`${isCompact ? "space-y-4" : "col-span-8 space-y-5"}`}>
          <TimeSection
            icon={Sun}
            tone="from-[#FFD89B] to-[#F4A261]"
            title="Morning"
            sub="Before 12:00"
            compact={isCompact}
            onMarkAll={morning.length > 0 ? () => handleMarkSection(morning, "morning") : undefined}
          >
            {morning.length === 0 && <Empty />}
            {morning.map(({ med, time }) => (
              <PlanItem
                key={`${med.id}-${time}`}
                name={med.name}
                dose={med.dosage}
                hour={time}
                remainingPills={med.remainingPills}
                taken={isTaken(med.id, time, selectedKey)}
                compact={isCompact}
                onClick={() => handleToggle(med, time)}
                onEdit={() => navigate(`/add?edit=${med.id}`)}
              />
            ))}
          </TimeSection>

          <TimeSection
            icon={Sunset}
            tone="from-[#FFB997] to-[#E76F51]"
            title="Afternoon"
            sub="12:00 — 18:00"
            compact={isCompact}
            onMarkAll={afternoon.length > 0 ? () => handleMarkSection(afternoon, "afternoon") : undefined}
          >
            {afternoon.length === 0 && <Empty />}
            {afternoon.map(({ med, time }) => (
              <PlanItem
                key={`${med.id}-${time}`}
                name={med.name}
                dose={med.dosage}
                hour={time}
                remainingPills={med.remainingPills}
                taken={isTaken(med.id, time, selectedKey)}
                compact={isCompact}
                onClick={() => handleToggle(med, time)}
                onEdit={() => navigate(`/add?edit=${med.id}`)}
              />
            ))}
          </TimeSection>

          <TimeSection
            icon={Moon}
            tone="from-[#A4B8E0] to-[#5B6FB0]"
            title="Evening"
            sub="After 18:00"
            compact={isCompact}
            onMarkAll={evening.length > 0 ? () => handleMarkSection(evening, "evening") : undefined}
          >
            {evening.length === 0 && <Empty />}
            {evening.map(({ med, time }) => (
              <PlanItem
                key={`${med.id}-${time}`}
                name={med.name}
                dose={med.dosage}
                hour={time}
                remainingPills={med.remainingPills}
                taken={isTaken(med.id, time, selectedKey)}
                compact={isCompact}
                onClick={() => handleToggle(med, time)}
                onEdit={() => navigate(`/add?edit=${med.id}`)}
              />
            ))}
          </TimeSection>

          {prnMeds.length > 0 && (
            <TimeSection
              icon={Pill}
              tone="from-[#A8E6CF] to-[#56C596]"
              title="As Needed"
              sub="PRN doses"
              compact={isCompact}
            >
              {prnMeds.map((med) => (
                <div
                  key={med.id}
                  className="glass flex items-center gap-3 p-3.5"
                  style={{ borderRadius: 20 }}
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3]">
                    <Pill size={17} className="text-[#A0826D]" strokeWidth={2.2} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-semibold text-foreground truncate">{med.name}</p>
                    <p className="text-[11.5px] text-foreground/55">
                      {med.dosage} · {med.remainingPills} left
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      logAsNeededDose(med.id);
                      toast.success(`Logged ${med.name} dose`);
                    }}
                    className="gradient-blue text-white rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold active:scale-95 transition"
                  >
                    Log dose
                  </button>
                </div>
              ))}
            </TimeSection>
          )}
        </div>
      </div>

      {/* Manage Medications Modal */}
      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-lg rounded-3xl">
          <DialogHeader>
            <DialogTitle>Manage Medications</DialogTitle>
            <DialogDescription>Edit schedules, refill pill counts, or remove medications.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 mt-1">
            {medications.length === 0 ? (
              <p className="text-center text-[13px] text-foreground/60 py-6">No medications saved.</p>
            ) : (
              medications.map((med) => {
                const isLow = med.remainingPills <= (med.lowStockThreshold ?? 14);
                return (
                  <div key={med.id} className="glass p-3.5 rounded-2xl flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-semibold text-foreground truncate">{med.name}</p>
                        {isLow && (
                          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            Low
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-foreground/60">
                        {med.dosage} · {med.frequency ?? "Daily"} · {med.remainingPills} {med.form}s left
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          refillMedication(med.id, 30);
                          toast.success(`Refilled ${med.name} (+30)`);
                        }}
                        title="Refill +30"
                        className="rounded-xl bg-white/70 px-2.5 py-1.5 text-[11px] font-bold text-[#3A7BD5] hover:bg-white transition"
                      >
                        +30
                      </button>
                      <button
                        onClick={() => {
                          setManageOpen(false);
                          navigate(`/add?edit=${med.id}`);
                        }}
                        aria-label={`Edit ${med.name}`}
                        className="rounded-xl bg-white/70 p-2 text-foreground/75 hover:bg-white transition"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={() => {
                          removeMedication(med.id);
                          toast.success(`Removed ${med.name}`);
                        }}
                        aria-label={`Delete ${med.name}`}
                        className="rounded-xl bg-rose-500/15 p-2 text-rose-600 hover:bg-rose-500/25 transition"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Empty = () => (
  <div className="glass p-4 text-center text-[13.5px] text-foreground/60" style={{ borderRadius: 18 }}>
    Nothing scheduled
  </div>
);

const TimeSection = ({
  icon: Icon,
  tone,
  title,
  sub,
  compact = false,
  onMarkAll,
  children,
}: {
  icon: typeof Sun;
  tone: string;
  title: string;
  sub: string;
  compact?: boolean;
  onMarkAll?: () => void;
  children: React.ReactNode;
}) => (
  <div>
    <div className="flex items-center justify-between mb-2.5 px-1">
      <div className="flex items-center gap-3">
        <div
          className={`flex ${compact ? "h-8 w-8" : "h-10 w-10"} items-center justify-center rounded-xl bg-gradient-to-br ${tone}`}
          style={{ boxShadow: "0 4px 10px -2px rgba(31,42,55,0.18)" }}
        >
          <Icon size={compact ? 15 : 18} className="text-white" strokeWidth={2.4} />
        </div>
        <div>
          <p className={`${compact ? "text-[14.5px]" : "text-[17px]"} font-bold text-foreground leading-none`}>
            {title}
          </p>
          <p className={`${compact ? "text-[10.5px]" : "text-[12.5px]"} text-foreground/60 mt-0.5`}>{sub}</p>
        </div>
      </div>
      {onMarkAll && (
        <button
          onClick={onMarkAll}
          className={`${compact ? "text-[11.5px]" : "text-[13px]"} font-semibold text-[#3A7BD5] hover:underline`}
        >
          Mark all
        </button>
      )}
    </div>
    <div className="space-y-2.5">{children}</div>
  </div>
);

const PlanItem = ({
  name,
  dose,
  hour,
  remainingPills,
  taken,
  compact = false,
  onClick,
  onEdit,
}: {
  name: string;
  dose: string;
  hour: string;
  remainingPills: number;
  taken: boolean;
  compact?: boolean;
  onClick: () => void;
  onEdit: () => void;
}) => (
  <div
    className={`w-full glass flex items-center gap-3 ${compact ? "p-3" : "p-4"} transition ${taken ? "opacity-80" : ""}`}
    style={{ borderRadius: 20 }}
  >
    <button onClick={onClick} className="flex flex-1 items-center gap-3 text-left min-w-0 active:scale-[0.99]">
      <div
        className={`flex ${compact ? "h-10 w-10" : "h-11 w-11"} items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3] flex-shrink-0`}
      >
        <Pill size={compact ? 17 : 19} className="text-[#A0826D]" strokeWidth={2.2} />
      </div>
      <div className="flex-1 min-w-0">
        <p
          className={`${compact ? "text-[14px]" : "text-[15.5px]"} font-semibold leading-tight truncate ${
            taken ? "line-through text-foreground/60" : "text-foreground"
          }`}
        >
          {name}
        </p>
        <p className={`${compact ? "text-[11px]" : "text-[13px]"} text-foreground/60 truncate mt-0.5`}>
          {dose} · {hour} · {remainingPills} left
        </p>
      </div>
      {taken ? (
        <span
          className={`flex items-center gap-1 rounded-full ${
            compact ? "px-2.5 py-1 text-[10.5px]" : "px-3.5 py-1.5 text-[12px]"
          } font-semibold text-white flex-shrink-0`}
          style={{ background: "linear-gradient(135deg, #A8E6CF, #56C596)" }}
        >
          <Check size={12} strokeWidth={3} />
          Taken
        </span>
      ) : (
        <span
          className={`rounded-full bg-white/75 ${
            compact ? "px-2.5 py-1 text-[10.5px]" : "px-3.5 py-1.5 text-[12px]"
          } font-semibold text-foreground/75 border border-white/80 flex-shrink-0`}
        >
          Take
        </span>
      )}
    </button>
    <button
      onClick={onEdit}
      aria-label={`Edit ${name}`}
      className={`flex ${compact ? "h-8 w-8" : "h-9 w-9"} items-center justify-center rounded-xl bg-white/55 text-foreground/65 hover:bg-white/85 transition flex-shrink-0`}
    >
      <Edit3 size={compact ? 13 : 15} />
    </button>
  </div>
);

export default PlannerScreen;
