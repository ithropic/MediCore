import { useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  HeartPulse,
  Moon,
  Pill,
  Plus,
  Sparkles,
  Sun,
  Wind,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import IconTile from "./IconTile";
import { useMedications, timeOfDay } from "@/store/MedicationStore";
import { useUser } from "@/store/UserStore";
import { useVitals } from "@/store/VitalsStore";
import { Medication, formatDateKey, getScheduledDosesForDate } from "@/lib/medications";
import { VITAL_META, VitalType, formatVitalValue } from "@/lib/vitals";
import { getActiveAlerts, getNotificationPermission, requestNotificationPermission } from "@/lib/notifications";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

const VITAL_CARDS: Array<{ type: VitalType; icon: typeof HeartPulse; tone: "rose" | "blue" | "violet" | "mint" }> = [
  { type: "heart_rate", icon: HeartPulse, tone: "rose" },
  { type: "blood_pressure", icon: Activity, tone: "blue" },
  { type: "glucose", icon: Droplets, tone: "violet" },
  { type: "spo2", icon: Wind, tone: "mint" },
];

const DashboardScreen = () => {
  const navigate = useNavigate();
  const {
    medications,
    adherenceRate,
    takenCountToday,
    totalDosesToday,
    streakDays,
    isTaken,
    markAsTaken,
    unmark,
    refillMedication,
    getNextDose,
    getAdherenceForDate,
  } = useMedications();
  const { user, settings } = useUser();
  const { todayWellness, updateWellness, getLatest, getSeries, logVital } = useVitals();

  const [selectedVital, setSelectedVital] = useState<VitalType>("heart_rate");
  const [logVitalOpen, setLogVitalOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  // Vital logger form state
  const [formVitalType, setFormVitalType] = useState<VitalType>("heart_rate");
  const [formValue, setFormValue] = useState("");
  const [formSecondary, setFormSecondary] = useState("");
  const [formNote, setFormNote] = useState("");

  const displayName = user?.name || "Friend";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const todaysPlan = useMemo(
    () => getScheduledDosesForDate(medications, new Date()),
    [medications]
  );

  const next = getNextDose();
  const alerts = useMemo(
    () => getActiveAlerts(medications, medications.length ? getScheduledDosesForDate(medications, new Date()).filter((d) => isTaken(d.med.id, d.time)).map((d) => ({ medicationId: d.med.id, time: d.time, takenAt: "" })) : [], settings),
    [medications, isTaken, settings]
  );

  const chartData = useMemo(() => {
    return getSeries(selectedVital, 14).map((r) => ({
      date: new Date(r.recordedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      value: r.value,
      secondary: r.secondaryValue,
    }));
  }, [getSeries, selectedVital]);

  const handleToggleDose = (med: Medication, time: string) => {
    if (isTaken(med.id, time)) {
      unmark(med.id, time);
      toast(`${med.name} unmarked`);
    } else {
      markAsTaken(med.id, time);
      toast.success(`${med.name} marked as taken`);
    }
  };

  const openVitalLogger = (type: VitalType) => {
    setFormVitalType(type);
    setFormValue("");
    setFormSecondary("");
    setFormNote("");
    setLogVitalOpen(true);
  };

  const handleSaveVital = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(formValue);
    if (Number.isNaN(num) || num <= 0) {
      toast.error("Please enter a valid measurement");
      return;
    }
    let sec: number | undefined;
    if (formVitalType === "blood_pressure") {
      sec = parseFloat(formSecondary);
      if (Number.isNaN(sec) || sec <= 0) {
        toast.error("Please enter both systolic and diastolic values");
        return;
      }
    }

    const meta = VITAL_META[formVitalType];
    logVital({
      type: formVitalType,
      value: num,
      secondaryValue: sec,
      unit: meta.unit,
      note: formNote.trim() || undefined,
    });
    setSelectedVital(formVitalType);
    setLogVitalOpen(false);
    toast.success(`${meta.label} logged`);
  };

  const goals = user?.goals ?? { steps: 8000, sleepHours: 8, waterGlasses: 8 };
  const notifPerm = getNotificationPermission();

  return (
    <div className="relative min-h-full pb-28 md:pb-10 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between px-5 md:px-2 pt-3">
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
            <p className="text-[12.5px] text-foreground/60">{getGreeting()}</p>
            <p className="text-[18px] font-bold text-foreground -mt-0.5">{displayName}</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => openVitalLogger(selectedVital)}
            className="glass flex items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-[12.5px] font-semibold text-[#3A7BD5] hover:bg-white/50 active:scale-95 transition"
          >
            <Plus size={16} strokeWidth={2.5} />
            <span className="hidden sm:inline">Log Vital</span>
          </button>
          <button
            onClick={() => setAlertsOpen(true)}
            aria-label="Notifications"
            className="glass relative flex h-11 w-11 items-center justify-center rounded-2xl active:scale-95 transition"
          >
            <Bell size={18} strokeWidth={2.2} className="text-foreground" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E85C7C] px-1 text-[10px] font-bold text-white shadow">
                {alerts.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div className="px-5 md:px-2 mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Vitals & Wellness */}
        <div className="lg:col-span-7 space-y-4">
          {/* Vitals Grid */}
          <div>
            <div className="flex items-center justify-between mb-2.5 px-1">
              <p className="text-[16px] font-bold text-foreground">Live Vitals</p>
              <button
                onClick={() => openVitalLogger(selectedVital)}
                className="text-[12.5px] font-semibold text-[#3A7BD5] hover:underline"
              >
                + Record reading
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3">
              {VITAL_CARDS.map(({ type, icon, tone }) => {
                const meta = VITAL_META[type];
                const latest = getLatest(type);
                const active = selectedVital === type;
                const evalRes = latest ? meta.evaluate(latest.value, latest.secondaryValue) : null;
                return (
                  <button
                    key={type}
                    onClick={() => setSelectedVital(type)}
                    className={`text-left p-3.5 transition active:scale-[0.98] ${
                      active ? "glass-strong ring-2 ring-[#4A90E2]/60" : "glass hover:bg-white/40"
                    }`}
                    style={{ borderRadius: 22 }}
                  >
                    <div className="flex items-center justify-between mb-2.5">
                      <IconTile icon={icon} tone={tone} size="sm" />
                      {evalRes && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            evalRes.tone === "mint"
                              ? "bg-emerald-500/15 text-emerald-700"
                              : evalRes.tone === "amber"
                              ? "bg-amber-500/20 text-amber-800"
                              : "bg-rose-500/20 text-rose-700"
                          }`}
                        >
                          {evalRes.status}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] font-medium text-foreground/60">{meta.shortLabel}</p>
                    <p className="text-[17px] font-bold text-foreground mt-0.5 leading-tight">
                      {latest
                        ? type === "blood_pressure" && latest.secondaryValue !== undefined
                          ? `${latest.value}/${latest.secondaryValue}`
                          : latest.value
                        : "—"}
                      <span className="text-[11px] font-semibold text-foreground/50 ml-1">
                        {meta.unit}
                      </span>
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Trend Chart */}
          <div className="glass-strong p-4" style={{ borderRadius: 24 }}>
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground/50">
                  14-Day Trend
                </p>
                <p className="text-[15px] font-bold text-foreground">
                  {VITAL_META[selectedVital].label}{" "}
                  <span className="text-[12px] font-medium text-foreground/55">
                    ({VITAL_META[selectedVital].normalRangeLabel})
                  </span>
                </p>
              </div>
              <button
                onClick={() => openVitalLogger(selectedVital)}
                className="glass rounded-full px-3 py-1.5 text-[11.5px] font-semibold text-[#3A7BD5] active:scale-95 transition"
              >
                + Add
              </button>
            </div>
            <div className="h-44 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="vitalAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4A90E2" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#4A90E2" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: "rgba(31,42,55,0.55)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "rgba(255,255,255,0.88)",
                        borderRadius: 14,
                        border: "1px solid rgba(255,255,255,0.8)",
                        fontSize: 12,
                      }}
                      formatter={(val: number, _name, item) => {
                        const sec = item?.payload?.secondary;
                        return [
                          sec !== undefined
                            ? `${val}/${sec} ${VITAL_META[selectedVital].unit}`
                            : `${val} ${VITAL_META[selectedVital].unit}`,
                          VITAL_META[selectedVital].label,
                        ];
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#3A7BD5"
                      strokeWidth={2.5}
                      fill="url(#vitalAreaGrad)"
                      dot={{ r: 3, fill: "#3A7BD5" }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-[13px] text-foreground/55">
                  No readings yet for {VITAL_META[selectedVital].label}.
                </div>
              )}
            </div>
          </div>

          {/* Daily Wellness: Steps, Sleep, Hydration */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="glass p-3.5" style={{ borderRadius: 20 }}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground/70">
                  <Footprints size={15} className="text-[#3A7BD5]" /> Steps
                </span>
                <button
                  onClick={() => updateWellness({ steps: todayWellness.steps + 500 })}
                  className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold text-[#3A7BD5] active:scale-95"
                >
                  +500
                </button>
              </div>
              <p className="text-[18px] font-bold text-foreground mt-1.5">
                {todayWellness.steps.toLocaleString()}
                <span className="text-[11px] font-medium text-foreground/50">
                  {" "}
                  / {goals.steps.toLocaleString()}
                </span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-white/40 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5B9BD5] to-[#3A7BD5]"
                  style={{ width: `${Math.min(100, Math.round((todayWellness.steps / goals.steps) * 100))}%` }}
                />
              </div>
            </div>

            <div className="glass p-3.5" style={{ borderRadius: 20 }}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground/70">
                  <Moon size={15} className="text-[#7E6DD1]" /> Sleep
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() =>
                      updateWellness({ sleepHours: Number(Math.max(0, todayWellness.sleepHours - 0.5).toFixed(1)) })
                    }
                    className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold text-foreground/70"
                  >
                    -0.5
                  </button>
                  <button
                    onClick={() =>
                      updateWellness({ sleepHours: Number((todayWellness.sleepHours + 0.5).toFixed(1)) })
                    }
                    className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold text-[#7E6DD1]"
                  >
                    +0.5
                  </button>
                </div>
              </div>
              <p className="text-[18px] font-bold text-foreground mt-1.5">
                {todayWellness.sleepHours}h
                <span className="text-[11px] font-medium text-foreground/50"> / {goals.sleepHours}h</span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-white/40 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#B5A4E8] to-[#7E6DD1]"
                  style={{
                    width: `${Math.min(100, Math.round((todayWellness.sleepHours / goals.sleepHours) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="glass p-3.5" style={{ borderRadius: 20 }}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground/70">
                  <Droplets size={15} className="text-[#56C596]" /> Water
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => updateWellness({ waterGlasses: Math.max(0, todayWellness.waterGlasses - 1) })}
                    className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold text-foreground/70"
                  >
                    -1
                  </button>
                  <button
                    onClick={() => updateWellness({ waterGlasses: todayWellness.waterGlasses + 1 })}
                    className="rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-bold text-emerald-700"
                  >
                    +1
                  </button>
                </div>
              </div>
              <p className="text-[18px] font-bold text-foreground mt-1.5">
                {todayWellness.waterGlasses}
                <span className="text-[11px] font-medium text-foreground/50">
                  {" "}
                  / {goals.waterGlasses} glasses
                </span>
              </p>
              <div className="mt-2 h-1.5 rounded-full bg-white/40 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#A8E6CF] to-[#56C596]"
                  style={{
                    width: `${Math.min(100, Math.round((todayWellness.waterGlasses / goals.waterGlasses) * 100))}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Adherence Calendar, Summary, Today's Plan */}
        <div className="lg:col-span-5 space-y-4">
          {/* Adherence Calendar */}
          <AdherenceCalendar getAdherenceForDate={getAdherenceForDate} />

          {/* Adherence Progress Card */}
          <div className="glass-strong p-4" style={{ borderRadius: 22 }}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-foreground/60">Medication adherence today</p>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <p className="text-[22px] font-bold text-foreground leading-none">
                    {adherenceRate}
                    <span className="text-[13px] font-semibold text-foreground/50">%</span>
                  </p>
                  <p className="text-[11.5px] text-foreground/55">
                    {takenCountToday}/{totalDosesToday} doses
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800">
                    <Flame size={11} /> {streakDays}d streak
                  </span>
                </div>
              </div>
              <IconTile icon={Sparkles} tone="cream" size="sm" />
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/40">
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
              <p className="mt-2.5 text-[11.5px] text-foreground/65">
                Next dose: <span className="font-semibold text-foreground">{next.med.name}</span> at{" "}
                {next.time} ({next.tomorrow ? "tomorrow" : `in ${next.minutesUntil} min`})
              </p>
            )}
          </div>

          {/* Today's Plan */}
          <div>
            <div className="flex items-center justify-between mb-2.5 px-1">
              <p className="text-[16px] font-bold text-foreground">Today's plan</p>
              <button
                onClick={() => navigate("/planner")}
                className="text-[12.5px] font-semibold text-[#3A7BD5] active:scale-95 transition"
              >
                Open planner
              </button>
            </div>
            <div className="space-y-2.5">
              {todaysPlan.length === 0 && (
                <div className="glass p-4 text-center text-[13px] text-foreground/60" style={{ borderRadius: 20 }}>
                  No scheduled doses today. Tap + to add a medication.
                </div>
              )}
              {todaysPlan.map(({ med, time }) => (
                <ScheduleRow
                  key={`${med.id}-${time}`}
                  hour={time}
                  name={med.name}
                  dose={`${med.dosage} · 1 ${med.form}`}
                  section={timeOfDay(time)}
                  taken={isTaken(med.id, time)}
                  onToggle={() => handleToggleDose(med, time)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Log Vital Dialog */}
      <Dialog open={logVitalOpen} onOpenChange={setLogVitalOpen}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Log Vital Reading</DialogTitle>
            <DialogDescription>Record a new measurement to update your health trends.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveVital} className="space-y-4 mt-2">
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(VITAL_META) as VitalType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFormVitalType(t)}
                  className={`rounded-xl px-2.5 py-2 text-[11.5px] font-semibold transition ${
                    formVitalType === t
                      ? "gradient-blue text-white shadow"
                      : "glass text-foreground/75 hover:bg-white/50"
                  }`}
                >
                  {VITAL_META[t].shortLabel}
                </button>
              ))}
            </div>

            {formVitalType === "blood_pressure" ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold uppercase text-foreground/60">
                    Systolic (mmHg)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formValue}
                    onChange={(e) => setFormValue(e.target.value)}
                    placeholder="118"
                    className="mt-1 w-full rounded-xl bg-white/60 border border-white/70 px-3 py-2.5 text-[15px] font-semibold outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold uppercase text-foreground/60">
                    Diastolic (mmHg)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={formSecondary}
                    onChange={(e) => setFormSecondary(e.target.value)}
                    placeholder="76"
                    className="mt-1 w-full rounded-xl bg-white/60 border border-white/70 px-3 py-2.5 text-[15px] font-semibold outline-none"
                    required
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="text-[11px] font-semibold uppercase text-foreground/60">
                  {VITAL_META[formVitalType].label} ({VITAL_META[formVitalType].unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={formValue}
                  onChange={(e) => setFormValue(e.target.value)}
                  placeholder={VITAL_META[formVitalType].placeholder}
                  className="mt-1 w-full rounded-xl bg-white/60 border border-white/70 px-3 py-2.5 text-[15px] font-semibold outline-none"
                  required
                />
              </div>
            )}

            <div>
              <label className="text-[11px] font-semibold uppercase text-foreground/60">
                Note (optional)
              </label>
              <input
                type="text"
                value={formNote}
                onChange={(e) => setFormNote(e.target.value)}
                placeholder="e.g. Fasting, after walk, resting"
                className="mt-1 w-full rounded-xl bg-white/60 border border-white/70 px-3 py-2.5 text-[14px] outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full gradient-blue text-white font-bold py-3 rounded-2xl shadow-lg active:scale-[0.98] transition"
            >
              Save Measurement
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Alerts / Notifications Dialog */}
      <Dialog open={alertsOpen} onOpenChange={setAlertsOpen}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Reminders & Health Alerts</DialogTitle>
            <DialogDescription>
              Live dose reminders and low medication supply notifications.
            </DialogDescription>
          </DialogHeader>

          {notifPerm === "default" && (
            <div className="glass-cream p-3 rounded-2xl flex items-center justify-between gap-2">
              <p className="text-[12px] text-foreground/80">
                Enable browser alerts to receive timely dose reminders.
              </p>
              <button
                onClick={async () => {
                  const res = await requestNotificationPermission();
                  toast(res === "granted" ? "Notifications enabled!" : "Permission not granted");
                }}
                className="gradient-blue text-white text-[11px] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap"
              >
                Enable
              </button>
            </div>
          )}

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {alerts.length === 0 ? (
              <div className="glass p-5 text-center text-[13px] text-foreground/65 rounded-2xl">
                You're all caught up! No overdue doses or low refills right now.
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="glass p-3.5 rounded-2xl flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        alert.kind === "overdue"
                          ? "text-rose-600"
                          : alert.kind === "upcoming"
                          ? "text-[#3A7BD5]"
                          : "text-amber-700"
                      }`}
                    >
                      {alert.kind === "low_stock" ? "Refill Alert" : alert.kind}
                    </p>
                    <p className="text-[14px] font-semibold text-foreground truncate">{alert.title}</p>
                    <p className="text-[11.5px] text-foreground/60">{alert.description}</p>
                  </div>
                  {alert.time ? (
                    <button
                      onClick={() => {
                        markAsTaken(alert.medicationId, alert.time!);
                        toast.success("Dose marked as taken");
                      }}
                      className="gradient-blue text-white text-[11.5px] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap"
                    >
                      Take
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        refillMedication(alert.medicationId, 30);
                        toast.success("Added +30 pills to inventory");
                      }}
                      className="glass bg-white/70 text-[#3A7BD5] text-[11.5px] font-bold px-3 py-1.5 rounded-xl whitespace-nowrap"
                    >
                      Refill +30
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const AdherenceCalendar = ({
  getAdherenceForDate,
}: {
  getAdherenceForDate: (date: Date) => { taken: number; total: number; rate: number | null };
}) => {
  const [windowOffset, setWindowOffset] = useState(0); // 0 = ends today
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const weekdayShort = ["S", "M", "T", "W", "T", "F", "S"];

  const days = useMemo(() => {
    const end = new Date();
    end.setDate(end.getDate() - windowOffset * 15);
    return Array.from({ length: 15 }, (_, i) => {
      const d = new Date(end);
      d.setDate(end.getDate() - (14 - i));
      return d;
    });
  }, [windowOffset]);

  const todayKey = formatDateKey(new Date());
  const rangeLabel = `${days[0].toLocaleString("en-US", { month: "short", day: "numeric" })} – ${days[14].toLocaleString("en-US", { month: "short", day: "numeric" })}`;

  const selectedStats = useMemo(() => {
    if (!selectedDayKey) return null;
    const match = days.find((d) => formatDateKey(d) === selectedDayKey);
    if (!match) return null;
    return { date: match, ...getAdherenceForDate(match) };
  }, [selectedDayKey, days, getAdherenceForDate]);

  return (
    <div className="glass-strong p-4" style={{ borderRadius: 22 }}>
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground/50">
            15-Day Adherence
          </p>
          <p className="text-[13.5px] font-bold text-foreground -mt-0.5">{rangeLabel}</p>
        </div>
        <div className="flex gap-1.5">
          <button
            aria-label="Previous 15 days"
            onClick={() => {
              setWindowOffset((w) => w + 1);
              setSelectedDayKey(null);
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60 border border-white/70 active:scale-95 transition"
          >
            <ChevronLeft size={14} className="text-foreground/75" />
          </button>
          <button
            aria-label="Next 15 days"
            disabled={windowOffset === 0}
            onClick={() => {
              setWindowOffset((w) => Math.max(0, w - 1));
              setSelectedDayKey(null);
            }}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/60 border border-white/70 active:scale-95 transition disabled:opacity-40"
          >
            <ChevronRight size={14} className="text-foreground/75" />
          </button>
        </div>
      </div>

      <div className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(8, minmax(0, 1fr))" }}>
        {days.map((d) => {
          const key = formatDateKey(d);
          const stats = getAdherenceForDate(d);
          const isToday = key === todayKey;
          const isSelected = key === selectedDayKey;
          const isFull = stats.rate !== null && stats.rate === 100;
          const isPartial = stats.rate !== null && stats.rate > 0 && stats.rate < 100;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedDayKey(isSelected ? null : key)}
              className="flex flex-col items-center gap-1 focus:outline-none"
            >
              <span className="text-[9px] font-semibold text-foreground/45 uppercase">
                {weekdayShort[d.getDay()]}
              </span>
              <div
                className={`flex w-full items-center justify-center rounded-md text-[10.5px] font-semibold transition ${
                  isFull
                    ? "text-white"
                    : isPartial
                    ? "bg-[#5B9BD5]/35 text-foreground border border-[#5B9BD5]/50"
                    : "bg-white/45 text-foreground/50 border border-white/55"
                } ${isToday ? "ring-2 ring-[#3A7BD5]" : ""} ${isSelected ? "scale-105 ring-2 ring-foreground/60" : ""}`}
                style={{
                  height: 28,
                  ...(isFull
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
            </button>
          );
        })}
      </div>

      {selectedStats && (
        <p className="mt-2.5 text-[11.5px] text-foreground/70 bg-white/45 rounded-xl px-3 py-1.5">
          <span className="font-semibold">
            {selectedStats.date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}:
          </span>{" "}
          {selectedStats.total === 0
            ? "No doses scheduled"
            : `${selectedStats.taken}/${selectedStats.total} doses taken (${selectedStats.rate}%)`}
        </p>
      )}
    </div>
  );
};

const ScheduleRow = ({
  hour,
  name,
  dose,
  section,
  taken,
  onToggle,
}: {
  hour: string;
  name: string;
  dose: string;
  section: "morning" | "afternoon" | "evening";
  taken: boolean;
  onToggle: () => void;
}) => (
  <div className="glass flex items-center gap-3 p-3.5" style={{ borderRadius: 22 }}>
    <div
      className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FFF7ED] to-[#F5E6D3] flex-shrink-0"
      style={{ boxShadow: "inset 0 1px 1px rgba(255,255,255,0.6)" }}
    >
      {section === "morning" ? (
        <Sun size={19} className="text-[#A0826D]" strokeWidth={2.2} />
      ) : (
        <Pill size={19} className="text-[#A0826D]" strokeWidth={2.2} />
      )}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2">
        <p className={`text-[14.5px] font-semibold truncate ${taken ? "line-through text-foreground/55" : "text-foreground"}`}>
          {name}
        </p>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-foreground/45">
          {section}
        </span>
      </div>
      <p className="text-[12px] text-foreground/60 truncate">
        {dose} · {hour}
      </p>
    </div>
    <button
      onClick={onToggle}
      aria-label={taken ? "Unmark taken" : "Mark as taken"}
      className={`flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold transition active:scale-90 flex-shrink-0 ${
        taken
          ? "bg-gradient-to-br from-[#A8E6CF] to-[#56C596] text-white"
          : "bg-white/65 text-foreground/70 border border-white/70 hover:bg-white/90"
      }`}
      style={taken ? { boxShadow: "0 4px 12px -2px rgba(86,197,150,0.5)" } : {}}
    >
      <Check size={16} strokeWidth={3} />
    </button>
  </div>
);

export default DashboardScreen;
