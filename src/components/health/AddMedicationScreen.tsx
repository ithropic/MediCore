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

  const heroPreviewBlock = (
    <div className={`glass-strong ${isCompact ? "p-4" : "p-5"} flex items-center gap-4`} style={{ borderRadius: 24 }}>
      <div
        className={`flex ${isCompact ? "h-14 w-14" : "h-16 w-16"} items-center justify-center rounded-[20px] flex-shrink-0`}
        style={{
          background: "linear-gradient(135deg, #FFF7ED 0%, #F5E6D3 100%)",
          boxShadow: "inset 0 1px 1px rgba(255,255,255,0.7), 0 6px 16px -4px rgba(160,130,109,0.3)",
        }}
      >
        <Pill size={isCompact ? 24 : 28} className="text-[#A0826D]" strokeWidth={2.2} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`${isCompact ? "text-[11px]" : "text-[12.5px]"} text-foreground/60 font-medium`}>
          {editingMed ? "Editing medication" : "New medication"}
        </p>
        <p className={`${isCompact ? "text-[18px]" : "text-[22px]"} font-bold text-foreground -mt-0.5 truncate`}>
          {name || "Atorvastatin"}
        </p>
        <p className={`${isCompact ? "text-[11.5px]" : "text-[13px]"} text-foreground/60 mt-0.5`}>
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
          className="glass-soft flex h-10 w-10 items-center justify-center rounded-2xl active:scale-90 transition"
        >
          <X size={17} className="text-foreground" strokeWidth={2.2} />
        </button>
      )}
    </div>
  );

  const formFieldsBlock = (
    <div className="space-y-3">
      <InputField label="Name" value={name} onChange={setName} placeholder="e.g. Metformin" compact={isCompact} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Form"
          value={form}
          onChange={setForm}
          options={["Tablet", "Capsule", "Softgel", "Liquid", "Drops", "Inhaler"]}
          compact={isCompact}
        />
        <InputField
          label="Remaining supply"
          value={remainingPills}
          onChange={setRemainingPills}
          placeholder="30"
          type="number"
          compact={isCompact}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="Dosage"
          value={dosageAmount}
          onChange={setDosageAmount}
          placeholder="500"
          type="number"
          compact={isCompact}
        />
        <SelectField
          label="Unit"
          value={dosageUnit}
          onChange={setDosageUnit}
          options={["mg", "mcg", "IU", "ml", "g", "puffs"]}
          compact={isCompact}
        />
      </div>
      <InputField
        label="Instructions / Notes (optional)"
        value={instructions}
        onChange={setInstructions}
        placeholder="e.g. Take with food"
        compact={isCompact}
      />
    </div>
  );

  const scheduleBlock = (
    <div className="space-y-4">
      <div>
        <p
          className={`${
            isCompact ? "text-[11px]" : "text-[12px]"
          } font-semibold uppercase tracking-wider text-foreground/60 mb-2 ml-1`}
        >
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
                className={`flex-1 rounded-2xl ${
                  isCompact ? "py-2 text-[12.5px]" : "py-2.5 text-[14px]"
                } font-semibold transition active:scale-95 ${
                  active ? "text-white" : "text-foreground/65"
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

      {frequency === "Weekly" && (
        <div>
          <p
            className={`${
              isCompact ? "text-[11px]" : "text-[12px]"
            } font-semibold uppercase tracking-wider text-foreground/60 mb-2 ml-1`}
          >
            Repeat on days
          </p>
          <div className="glass p-2 grid grid-cols-7 gap-1.5" style={{ borderRadius: 18 }}>
            {WEEK_DAYS.map(({ day, label }) => {
              const selected = weeklyDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleWeekday(day)}
                  className={`rounded-xl ${
                    isCompact ? "py-2 text-[11px]" : "py-2.5 text-[12.5px]"
                  } font-semibold transition ${
                    selected ? "gradient-blue text-white shadow" : "text-foreground/75 hover:bg-white/45"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {frequency !== "As needed" && (
        <div>
          <p
            className={`${
              isCompact ? "text-[11px]" : "text-[12px]"
            } font-semibold uppercase tracking-wider text-foreground/60 mb-2 ml-1`}
          >
            Schedule times
          </p>
          <div className="space-y-2.5">
            <TimeToggle
              icon={Sun}
              tone="from-[#FFD89B] to-[#F4A261]"
              label="Morning"
              time={slots.morning.time}
              onTimeChange={(t) => setSlotTime("morning", t)}
              enabled={slots.morning.on}
              onToggle={() => toggleSlot("morning")}
              compact={isCompact}
            />
            <TimeToggle
              icon={Sunset}
              tone="from-[#FFB997] to-[#E76F51]"
              label="Afternoon"
              time={slots.afternoon.time}
              onTimeChange={(t) => setSlotTime("afternoon", t)}
              enabled={slots.afternoon.on}
              onToggle={() => toggleSlot("afternoon")}
              compact={isCompact}
            />
            <TimeToggle
              icon={Moon}
              tone="from-[#A4B8E0] to-[#5B6FB0]"
              label="Evening"
              time={slots.evening.time}
              onTimeChange={(t) => setSlotTime("evening", t)}
              enabled={slots.evening.on}
              onToggle={() => toggleSlot("evening")}
              compact={isCompact}
            />
          </div>
        </div>
      )}

      <div className={`glass-cream flex items-center gap-3.5 ${isCompact ? "p-3.5" : "p-4"}`} style={{ borderRadius: 20 }}>
        <div
          className={`flex ${isCompact ? "h-9 w-9" : "h-11 w-11"} items-center justify-center rounded-xl bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex-shrink-0`}
          style={{ boxShadow: "0 4px 12px -2px rgba(74,144,226,0.4)" }}
        >
          <Bell size={isCompact ? 15 : 18} className="text-white" strokeWidth={2.4} />
        </div>
        <div className="flex-1 min-w-0">
          <p className={`${isCompact ? "text-[13.5px]" : "text-[15px]"} font-semibold text-foreground`}>
            Smart reminders
          </p>
          <p className={`${isCompact ? "text-[11.5px]" : "text-[13px]"} text-foreground/60 truncate`}>
            Notify before each scheduled dose
          </p>
        </div>
        <Toggle on={reminders} onClick={() => setReminders((v) => !v)} />
      </div>

      <div className="space-y-2.5 pt-1">
        <button
          onClick={handleSave}
          className={`w-full rounded-full ${
            isCompact ? "py-3.5 text-[14.5px]" : "py-4 text-[15.5px]"
          } font-semibold text-white active:scale-[0.98] transition disabled:opacity-65`}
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
            className="w-full glass rounded-full py-3.5 text-[14px] font-semibold text-rose-600 flex items-center justify-center gap-2 hover:bg-rose-500/10 transition"
          >
            <Trash2 size={16} />
            Delete medication
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className={`relative min-h-full pt-2 w-full ${isCompact ? "pb-24" : "pb-10"}`}>
      {isCompact ? (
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
      ) : (
        <div className={`flex items-center justify-between pt-2 ${padX}`}>
          <div>
            <p className="text-[13px] font-medium text-foreground/65">
              {editingMed ? "Update existing schedule" : "Create a new schedule"}
            </p>
            <h1 className="text-[24px] font-bold text-foreground leading-tight">
              {editingMed ? "Edit medication" : "Add medication"}
            </h1>
          </div>
          <button
            onClick={handleSave}
            className="glass rounded-2xl px-5 py-2.5 text-[14px] font-bold text-[#3A7BD5] hover:bg-white/60 active:scale-95 transition"
          >
            Save
          </button>
        </div>
      )}

      {isCompact ? (
        <div className={`${padX} mt-4 space-y-4`}>
          {heroPreviewBlock}
          {formFieldsBlock}
          {scheduleBlock}
        </div>
      ) : (
        <div className={`${padX} mt-5 grid grid-cols-12 gap-6 items-start`}>
          <div className="col-span-6 space-y-4">
            {heroPreviewBlock}
            {formFieldsBlock}
          </div>
          <div className="col-span-6">{scheduleBlock}</div>
        </div>
      )}
    </div>
  );
};

const InputField = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  compact?: boolean;
}) => (
  <div className={`glass ${compact ? "px-3.5 py-2" : "px-4 py-3"}`} style={{ borderRadius: 18 }}>
    <p className={`${compact ? "text-[10.5px]" : "text-[11.5px]"} font-semibold uppercase tracking-wider text-foreground/55`}>
      {label}
    </p>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full bg-transparent ${
        compact ? "text-[14.5px]" : "text-[16px]"
      } font-semibold text-foreground outline-none placeholder:text-foreground/40 mt-0.5`}
    />
  </div>
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  compact?: boolean;
}) => (
  <div className={`glass ${compact ? "px-3.5 py-2" : "px-4 py-3"}`} style={{ borderRadius: 18 }}>
    <p className={`${compact ? "text-[10.5px]" : "text-[11.5px]"} font-semibold uppercase tracking-wider text-foreground/55`}>
      {label}
    </p>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full bg-transparent ${
        compact ? "text-[14.5px]" : "text-[16px]"
      } font-semibold text-foreground outline-none mt-0.5 -ml-0.5`}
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
  compact = false,
}: {
  icon: typeof Sun;
  tone: string;
  label: string;
  time: string;
  onTimeChange: (t: string) => void;
  enabled: boolean;
  onToggle: () => void;
  compact?: boolean;
}) => (
  <div className={`glass flex items-center gap-3.5 ${compact ? "p-3" : "p-4"}`} style={{ borderRadius: 18 }}>
    <div
      className={`flex ${compact ? "h-9 w-9" : "h-11 w-11"} items-center justify-center rounded-xl bg-gradient-to-br ${tone}`}
      style={{ boxShadow: "0 4px 10px -2px rgba(31,42,55,0.15)" }}
    >
      <Icon size={compact ? 15 : 18} className="text-white" strokeWidth={2.4} />
    </div>
    <div className="flex-1">
      <p className={`${compact ? "text-[13.5px]" : "text-[15px]"} font-semibold text-foreground leading-none`}>
        {label}
      </p>
      <input
        type="time"
        value={time}
        onChange={(e) => onTimeChange(e.target.value)}
        disabled={!enabled}
        className={`bg-transparent ${
          compact ? "text-[11.5px]" : "text-[13px]"
        } text-foreground/75 mt-1 outline-none disabled:opacity-50`}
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
