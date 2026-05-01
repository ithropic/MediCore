import { ChevronLeft, Pill, Camera, Sun, Sunset, Moon, Bell } from "lucide-react";
import BottomNav from "./BottomNav";

const AddMedicationScreen = () => {
  return (
    <div className="relative min-h-full pb-32 pt-2">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-4">
        <button className="glass flex h-11 w-11 items-center justify-center rounded-2xl">
          <ChevronLeft size={20} className="text-foreground" />
        </button>
        <p className="text-[17px] font-bold text-foreground">Add medication</p>
        <button className="text-[14px] font-semibold text-[#3A7BD5]">Save</button>
      </div>

      {/* Hero / pill preview */}
      <div className="px-5 mt-5">
        <div className="glass-strong p-5 flex items-center gap-4" style={{ borderRadius: 28 }}>
          <div
            className="flex h-16 w-16 items-center justify-center rounded-[22px]"
            style={{
              background: "linear-gradient(135deg, #FFF7ED 0%, #F5E6D3 100%)",
              boxShadow: "inset 0 1px 1px rgba(255,255,255,0.7), 0 6px 16px -4px rgba(160,130,109,0.3)",
            }}
          >
            <Pill size={28} className="text-[#A0826D]" strokeWidth={2.2} />
          </div>
          <div className="flex-1">
            <p className="text-[12px] text-foreground/55 font-medium">New medication</p>
            <p className="text-[20px] font-bold text-foreground -mt-0.5">Metformin</p>
            <p className="text-[12px] text-foreground/55">500 mg · Tablet</p>
          </div>
          <button className="glass-soft flex h-10 w-10 items-center justify-center rounded-2xl">
            <Camera size={18} className="text-foreground" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Form fields */}
      <div className="px-5 mt-5 space-y-3">
        <FieldRow label="Name" value="Metformin" />
        <FieldRow label="Form" value="Tablet" />
        <div className="grid grid-cols-2 gap-3">
          <FieldRow label="Dosage" value="500" suffix="mg" />
          <FieldRow label="Per dose" value="1" suffix="pcs" />
        </div>
      </div>

      {/* Frequency segmented */}
      <div className="px-5 mt-5">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-foreground/55 mb-2 ml-1">
          Frequency
        </p>
        <div className="glass flex p-1.5" style={{ borderRadius: 20 }}>
          {["Daily", "Weekly", "As needed"].map((opt, i) => (
            <button
              key={opt}
              className={`flex-1 rounded-2xl py-2.5 text-[13px] font-semibold transition ${
                i === 0 ? "text-white" : "text-foreground/60"
              }`}
              style={
                i === 0
                  ? {
                      background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                      boxShadow: "0 6px 14px -4px rgba(74,144,226,0.5)",
                    }
                  : {}
              }
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Time of day with toggles */}
      <div className="px-5 mt-5">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-foreground/55 mb-2 ml-1">
          Schedule
        </p>
        <div className="space-y-2.5">
          <TimeToggle icon={Sun} tone="from-[#FFD89B] to-[#F4A261]" label="Morning" hour="08:00" enabled />
          <TimeToggle icon={Sunset} tone="from-[#FFB997] to-[#E76F51]" label="Afternoon" hour="14:00" />
          <TimeToggle icon={Moon} tone="from-[#A4B8E0] to-[#5B6FB0]" label="Evening" hour="21:00" enabled />
        </div>
      </div>

      {/* Reminder */}
      <div className="px-5 mt-5">
        <div className="glass-cream flex items-center gap-3 p-4" style={{ borderRadius: 22 }}>
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5]"
            style={{ boxShadow: "0 4px 12px -2px rgba(74,144,226,0.4)" }}
          >
            <Bell size={16} className="text-white" strokeWidth={2.4} />
          </div>
          <div className="flex-1">
            <p className="text-[14px] font-semibold text-foreground">Smart reminders</p>
            <p className="text-[12px] text-foreground/55">Notify 5 minutes before each dose</p>
          </div>
          <Toggle on />
        </div>
      </div>

      {/* CTA */}
      <div className="px-5 mt-6">
        <button
          className="w-full rounded-full py-4 text-[15px] font-semibold text-white"
          style={{
            background: "linear-gradient(135deg, #5B9BD5 0%, #4A90E2 50%, #3A7BD5 100%)",
            boxShadow: "0 12px 28px -6px rgba(74,144,226,0.6), inset 0 1px 1px rgba(255,255,255,0.4)",
          }}
        >
          Add to planner
        </button>
      </div>

      <BottomNav active="planner" />
    </div>
  );
};

const FieldRow = ({ label, value, suffix }: any) => (
  <div className="glass px-4 py-3 flex items-center justify-between" style={{ borderRadius: 20 }}>
    <div className="flex-1 min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground/50">{label}</p>
      <p className="text-[15px] font-semibold text-foreground mt-0.5 truncate">{value}</p>
    </div>
    {suffix && <span className="text-[12px] font-semibold text-foreground/50 ml-2">{suffix}</span>}
  </div>
);

const TimeToggle = ({ icon: Icon, tone, label, hour, enabled }: any) => (
  <div className="glass flex items-center gap-3 p-3" style={{ borderRadius: 20 }}>
    <div
      className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${tone}`}
      style={{ boxShadow: "0 4px 10px -2px rgba(31,42,55,0.15)" }}
    >
      <Icon size={16} className="text-white" strokeWidth={2.4} />
    </div>
    <div className="flex-1">
      <p className="text-[14px] font-semibold text-foreground leading-none">{label}</p>
      <p className="text-[11.5px] text-foreground/55 mt-1">{hour}</p>
    </div>
    <Toggle on={enabled} />
  </div>
);

const Toggle = ({ on }: { on?: boolean }) => (
  <div
    className={`relative h-7 w-12 rounded-full transition ${on ? "" : "bg-white/50 border border-white/70"}`}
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
  </div>
);

export default AddMedicationScreen;
