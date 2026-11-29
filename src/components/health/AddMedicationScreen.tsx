import { useEffect, useState } from "react";
import { ChevronLeft, Pill, Sun, Sunset, Moon, Bell, X, Trash2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { useMedications } from "@/store/MedicationStore";
import { useIsCompact } from "@/hooks/use-mobile";
import { MedicationFrequency } from "@/lib/medications";

type SlotKey = "morning" | "afternoon" | "evening";

const WEEK_DAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

const AddMedicationScreen = () => {
  const navigate = useNavigate();
  const isCompact = useIsCompact();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get("edit");

  const { medications, addMedication, updateMedication, removeMedication } = useMedications();
  const editingMed = editId ? medications.find((m) => m.id === editId) : undefined;

  const [name, setName] = useState("");
  const [dosageAmount, setDosageAmount] = useState("");
  const [dosageUnit, setDosageUnit] = useState("mg");
  const [form, setForm] = useState("Tablet");
  const [remainingPills, setRemainingPills] = useState("30");
  const [frequency, setFrequency] = useState<MedicationFrequency>("Daily");
  const [weeklyDays, setWeeklyDays] = useState<number[]>([1]);
  const [instructions, setInstructions] = useState("");
  const [slots, setSlots] = useState<Record<SlotKey, { on: boolean; time: string }>>({
    morning: { on: true, time: "08:00" },
    afternoon: { on: false, time: "14:00" },
    evening: { on: false, time: "21:00" },
  });
  const [reminders, setReminders] = useState(true);

  useEffect(() => {
    if (!editingMed) return;
    setName(editingMed.name);
    const parts = editingMed.dosage.split(" ");
    setDosageAmount(parts[0] ?? "");
    setDosageUnit(parts.slice(1).join(" ") || "mg");
    setForm(editingMed.form.charAt(0).toUpperCase() + editingMed.form.slice(1));
    setRemainingPills(String(editingMed.remainingPills));
    setFrequency(editingMed.frequency ?? "Daily");
    setWeeklyDays(editingMed.weeklyDays && editingMed.weeklyDays.length ? editingMed.weeklyDays : [1]);
    setInstructions(editingMed.instructions);
    setReminders(editingMed.remindersEnabled ?? true);

    const morningTime = editingMed.schedule.find((t) => parseInt(t.split(":")[0], 10) < 12);
    const afternoonTime = editingMed.schedule.find((t) => {
      const h = parseInt(t.split(":")[0], 10);
      return h >= 12 && h < 18;
    });
    const eveningTime = editingMed.schedule.find((t) => parseInt(t.split(":")[0], 10) >= 18);

    setSlots({
      morning: { on: !!morningTime, time: morningTime ?? "08:00" },
      afternoon: { on: !!afternoonTime, time: afternoonTime ?? "14:00" },
      evening: { on: !!eveningTime, time: eveningTime ?? "21:00" },
    });
  }, [editingMed]);

  const toggleSlot = (k: SlotKey) =>
    setSlots((s) => ({ ...s, [k]: { ...s[k], on: !s[k].on } }));
  const setSlotTime = (k: SlotKey, time: string) =>
    setSlots((s) => ({ ...s, [k]: { ...s[k], time } }));

  const toggleWeekday = (day: number) => {
    setWeeklyDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const handleSave = () => {
    if (!name.trim()) {
      toast.error("Please enter a medication name");
      return;
    }
    if (!dosageAmount.trim()) {
      toast.error("Please enter a dosage");
      return;
    }

    const schedule =
      frequency === "As needed"
        ? []
        : Object.values(slots)
            .filter((s) => s.on)
            .map((s) => s.time)
            .sort();

    if (frequency !== "As needed" && schedule.length === 0) {
      toast.error("Pick at least one schedule time");
      return;
    }

    const parsedSupply = Math.max(0, parseInt(remainingPills, 10) || 30);

    const payload = {
      name: name.trim(),
      dosage: `${dosageAmount.trim()} ${dosageUnit}`,
      form: form.toLowerCase(),
      frequency,
      weeklyDays: frequency === "Weekly" ? weeklyDays : undefined,
      schedule,
      instructions: instructions.trim() || (reminders ? "Smart reminders enabled." : ""),
      remainingPills: parsedSupply,
      remindersEnabled: reminders,
    };

    if (editingMed) {
      updateMedication(editingMed.id, payload);
      toast.success("Medication updated", { description: `${payload.name} changes saved` });
    } else {
      addMedication(payload);
      toast.success("Medication added", { description: `${payload.name} saved to your planner` });
    }
    navigate("/planner");
  };

  const padX = isCompact ? "px-4" : "px-2";

  return (
    <div className={`relative min-h-full pt-2 max-w-2xl mx-auto ${isCompact ? "pb-24" : "pb-10"}`}>
      <div className={`flex items-center justify-between pt-2 ${padX}`}>
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="glass flex h-10 w-10 items-center justify-center rounded-2xl active:scale-95 transition"
        >
          <ChevronLeft size={19} className="text-foreground" />
        </button>
        <p className="text-[16px] font-bold text-foreground">
          {editingMed ? "Edit medication" : "Add medication"}
        </p>
        <button
          onClick={handleSave}
          className="glass rounded-2xl px-3.5 py-2 text-[13px] font-bold text-[#3A7BD5] active:scale-95 transition"
        >
          Save
        </button>
      </div>

      {/* Hero preview */}
      <div className={`${padX} mt-4`}>
        <div className="glass-strong p-4 flex items-center gap-3.5" style={{ borderRadius: 24 }}>
          <div
            className="flex h-14 w-14 items-center justify-center rounded-[20px] flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, #FFF7ED 0%, #F5E6D3 100%)",
              boxShadow: "inset 0 1px 1px rgba(255,255,255,0.7), 0 6px 16px -4px rgba(160,130,109,0.3)",
            }}
          >
            <Pill size={24} className="text-[#A0826D]" strokeWidth={2.2} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-foreground/55 font-medium">
              {editingMed ? "Editing medication" : "New medication"}
            </p>
            <p className="text-[18px] font-bold text-foreground -mt-0.5 truncate">{name || "Atorvastatin"}</p>
            <p className="text-[11.5px] text-foreground/55">
              {dosageAmount ? `${dosageAmount} ${dosageUnit}` : "—"} · {form} · {frequency}
            </p>
          </div>
          {(name || dosageAmount) && !editingMed && (
            <button
              onClick={() => {
                setName("");
                setDosageAmount("");
              }}
              aria-label="Clear"
              className="glass-soft flex h-9 w-9 items-center justify-center rounded-2xl active:scale-90 transition"
            >
              <X size={16} className="text-foreground" strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>

      {/* Form fields */}
      <div className={`${padX} mt-3.5 space-y-2.5`}>
        <InputField label="Name" value={name} onChange={setName} placeholder="e.g. Metformin" />
        <div className="grid grid-cols-2 gap-2.5">
          <SelectField
            label="Form"
            value={form}
            onChange={setForm}
            options={["Tablet", "Capsule", "Softgel", "Liquid", "Drops", "Inhaler"]}
          />
          <InputField
            label="Remaining supply"
            value={remainingPills}
            onChange={setRemainingPills}
            placeholder="30"
            type="number"
          />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <InputField
            label="Dosage"
            value={dosageAmount}
            onChange={setDosageAmount}
            placeholder="500"
            type="number"
          />
          <SelectField
            label="Unit"
            value={dosageUnit}
            onChange={setDosageUnit}
            options={["mg", "mcg", "IU", "ml", "g", "puffs"]}
          />
        </div>
        <InputField
          label="Instructions / Notes (optional)"
          value={instructions}
          onChange={setInstructions}
          placeholder="e.g. Take with food"
        />
      </div>

      {/* Frequency */}
      <div className={`${padX} mt-4`}>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/55 mb-1.5 ml-1">
          Frequency
        </p>
        <div className="glass flex p-1.5" style={{ borderRadius: 20 }}>
          {(["Daily", "Weekly", "As needed"] as const).map((opt) => {
            const active = frequency === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setFrequency(opt)}
                className={`flex-1 rounded-2xl py-2 text-[12.5px] font-semibold transition active:scale-95 ${
                  active ? "text-white" : "text-foreground/60"
                }`}
                style={
                  active
                    ? {
                        background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                        boxShadow: "0 6px 14px -4px rgba(74,144,226,0.5)",
                      }
                    : {}
                }
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Weekly day picker */}
      {frequency === "Weekly" && (
        <div className={`${padX} mt-3.5`}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/55 mb-1.5 ml-1">
            Repeat on days
          </p>
          <div className="glass p-1.5 grid grid-cols-7 gap-1" style={{ borderRadius: 18 }}>
            {WEEK_DAYS.map(({ day, label }) => {
              const selected = weeklyDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleWeekday(day)}
                  className={`rounded-xl py-2 text-[11px] font-semibold transition ${
                    selected ? "gradient-blue text-white shadow" : "text-foreground/70 hover:bg-white/40"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Schedule */}
      {frequency !== "As needed" && (
        <div className={`${padX} mt-4`}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/55 mb-1.5 ml-1">
            Schedule times
          </p>
          <div className="space-y-2">
            <TimeToggle
              icon={Sun}
              tone="from-[#FFD89B] to-[#F4A261]"
              label="Morning"
              time={slots.morning.time}
              onTimeChange={(t) => setSlotTime("morning", t)}
              enabled={slots.morning.on}
              onToggle={() => toggleSlot("morning")}
            />
            <TimeToggle
              icon={Sunset}
              tone="from-[#FFB997] to-[#E76F51]"
              label="Afternoon"
              time={slots.afternoon.time}
              onTimeChange={(t) => setSlotTime("afternoon", t)}
              enabled={slots.afternoon.on}
              onToggle={() => toggleSlot("afternoon")}
            />
            <TimeToggle
              icon={Moon}
              tone="from-[#A4B8E0] to-[#5B6FB0]"
              label="Evening"
              time={slots.evening.time}
              onTimeChange={(t) => setSlotTime("evening", t)}
              enabled={slots.evening.on}
              onToggle={() => toggleSlot("evening")}
            />
          </div>
        </div>
      )}

      {/* Reminder */}
      <div className={`${padX} mt-4`}>
        <div className="glass-cream flex items-center gap-3 p-3.5" style={{ borderRadius: 20 }}>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex-shrink-0"
            style={{ boxShadow: "0 4px 12px -2px rgba(74,144,226,0.4)" }}
          >
            <Bell size={15} className="text-white" strokeWidth={2.4} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[13.5px] font-semibold text-foreground">Smart reminders</p>
            <p className="text-[11.5px] text-foreground/55 truncate">Notify before each scheduled dose</p>
          </div>
          <Toggle on={reminders} onClick={() => setReminders((v) => !v)} />
        </div>
      </div>

      {/* CTA */}
      <div className={`${padX} mt-5 space-y-2.5`}>
        <button
          onClick={handleSave}
          className="w-full rounded-full py-3.5 text-[14.5px] font-semibold text-white active:scale-[0.98] transition disabled:opacity-50"
          disabled={!name.trim() || !dosageAmount.trim()}
          style={{
            background: "linear-gradient(135deg, #5B9BD5 0%, #4A90E2 50%, #3A7BD5 100%)",
            boxShadow: "0 12px 28px -6px rgba(74,144,226,0.6), inset 0 1px 1px rgba(255,255,255,0.4)",
          }}
        >
          {editingMed ? "Update medication" : "Add to planner"}
        </button>

        {editingMed && (
          <button
            type="button"
            onClick={() => {
              removeMedication(editingMed.id);
              toast.success(`${editingMed.name} removed`);
              navigate("/planner");
            }}
            className="w-full glass rounded-full py-3 text-[13.5px] font-semibold text-rose-600 flex items-center justify-center gap-2 hover:bg-rose-500/10 transition"
          >
            <Trash2 size={15} />
            Delete medication
          </button>
        )}
      </div>
    </div>
  );
};

const InputField = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) => (
  <div className="glass px-3.5 py-2" style={{ borderRadius: 18 }}>
    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-foreground/50">{label}</p>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full bg-transparent text-[14.5px] font-semibold text-foreground outline-none placeholder:text-foreground/35 mt-0.5"
    />
  </div>
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) => (
  <div className="glass px-3.5 py-2" style={{ borderRadius: 18 }}>
    <p className="text-[10.5px] font-semibold uppercase tracking-wider text-foreground/50">{label}</p>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-transparent text-[14.5px] font-semibold text-foreground outline-none mt-0.5 -ml-0.5"
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  </div>
);

const TimeToggle = ({
  icon: Icon,
  tone,
  label,
  time,
  onTimeChange,
  enabled,
  onToggle,
}: {
  icon: typeof Sun;
  tone: string;
  label: string;
  time: string;
  onTimeChange: (t: string) => void;
  enabled: boolean;
  onToggle: () => void;
}) => (
  <div className="glass flex items-center gap-3 p-3" style={{ borderRadius: 18 }}>
    <div
      className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${tone}`}
      style={{ boxShadow: "0 4px 10px -2px rgba(31,42,55,0.15)" }}
    >
      <Icon size={15} className="text-white" strokeWidth={2.4} />
    </div>
    <div className="flex-1">
      <p className="text-[13.5px] font-semibold text-foreground leading-none">{label}</p>
      <input
        type="time"
        value={time}
        onChange={(e) => onTimeChange(e.target.value)}
        disabled={!enabled}
        className="bg-transparent text-[11.5px] text-foreground/70 mt-1 outline-none disabled:opacity-50"
      />
    </div>
    <Toggle on={enabled} onClick={onToggle} />
  </div>
);

const Toggle = ({ on, onClick }: { on: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={on}
    className={`relative h-7 w-12 rounded-full transition active:scale-95 ${on ? "" : "bg-white/50 border border-white/70"}`}
    style={
      on
        ? {
            background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
            boxShadow: "0 4px 10px -2px rgba(74,144,226,0.45), inset 0 1px 1px rgba(255,255,255,0.4)",
          }
        : {}
    }
  >
    <div
      className={`absolute top-0.5 h-6 w-6 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`}
      style={{ boxShadow: "0 2px 6px rgba(0,0,0,0.2)" }}
    />
  </button>
);

export default AddMedicationScreen;
