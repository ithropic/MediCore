import { useRef, useState } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  HeartPulse,
  LogOut,
  RotateCcw,
  Settings,
  Shield,
  Trash2,
  Upload,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useMedications } from "@/store/MedicationStore";
import { DEFAULT_GOALS, useUser } from "@/store/UserStore";
import { useVitals } from "@/store/VitalsStore";
import { useIsCompact } from "@/hooks/use-mobile";
import { formatDateKey } from "@/lib/medications";
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from "@/lib/notifications";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

type ActiveModal = "profile" | "notifications" | "privacy" | "settings" | null;

const ProfileScreen = () => {
  const navigate = useNavigate();
  const isCompact = useIsCompact();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    medications,
    takenMap,
    adherenceRate,
    streakDays,
    resetMedicationsToDefaults,
    replaceMedicationState,
  } = useMedications();
  const { user, settings, updateUser, updateSettings, clearUser } = useUser();
  const { readings, wellnessMap, resetVitalsToDefaults, replaceVitalsState } = useVitals();

  const [modal, setModal] = useState<ActiveModal>(null);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [condition, setCondition] = useState(user?.condition ?? "");
  const [age, setAge] = useState(user?.age ?? "");
  const [bloodType, setBloodType] = useState(user?.bloodType ?? "");
  const [allergies, setAllergies] = useState(user?.allergies ?? "");
  const [emergencyContact, setEmergencyContact] = useState(user?.emergencyContact ?? "");
  const [stepsGoal, setStepsGoal] = useState(String(user?.goals?.steps ?? DEFAULT_GOALS.steps));
  const [sleepGoal, setSleepGoal] = useState(
    String(user?.goals?.sleepHours ?? DEFAULT_GOALS.sleepHours)
  );
  const [waterGoal, setWaterGoal] = useState(
    String(user?.goals?.waterGlasses ?? DEFAULT_GOALS.waterGlasses)
  );

  const openHealthProfile = () => {
    setName(user?.name ?? "");
    setEmail(user?.email ?? "");
    setCondition(user?.condition ?? "");
    setAge(user?.age ?? "");
    setBloodType(user?.bloodType ?? "");
    setAllergies(user?.allergies ?? "");
    setEmergencyContact(user?.emergencyContact ?? "");
    setStepsGoal(String(user?.goals?.steps ?? DEFAULT_GOALS.steps));
    setSleepGoal(String(user?.goals?.sleepHours ?? DEFAULT_GOALS.sleepHours));
    setWaterGoal(String(user?.goals?.waterGlasses ?? DEFAULT_GOALS.waterGlasses));
    setModal("profile");
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Name cannot be empty");
      return;
    }
    updateUser({
      name: name.trim(),
      email: email.trim(),
      condition: condition.trim(),
      age: age.trim(),
      bloodType: bloodType.trim(),
      allergies: allergies.trim(),
      emergencyContact: emergencyContact.trim(),
      goals: {
        steps: Math.max(1000, parseInt(stepsGoal, 10) || DEFAULT_GOALS.steps),
        sleepHours: Math.max(1, parseFloat(sleepGoal) || DEFAULT_GOALS.sleepHours),
        waterGlasses: Math.max(1, parseInt(waterGoal, 10) || DEFAULT_GOALS.waterGlasses),
      },
    });
    setModal(null);
    toast.success("Health profile updated");
  };

  const handleExportJSON = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      app: "MediCore",
      version: 1,
      user,
      settings,
      medications,
      takenMap,
      vitals: readings,
      wellnessMap,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medicore-backup-${formatDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup JSON downloaded");
  };

  const handleExportCSV = () => {
    const rows: string[] = [
      "Category,Name/Metric,Value,Details,Timestamp",
      ...medications.map(
        (m) =>
          `"Medication","${m.name.replace(/"/g, '""')}","${m.dosage} ${m.form}","Schedule: ${
            m.schedule.join(" / ") || "As needed"
          }; Remaining: ${m.remainingPills}","${m.createdAt}"`
      ),
      ...readings.map(
        (r) =>
          `"Vital","${r.type}","${
            r.secondaryValue !== undefined ? `${r.value}/${r.secondaryValue}` : r.value
          } ${r.unit}","${(r.note ?? "").replace(/"/g, '""')}","${r.recordedAt}"`
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `medicore-health-report-${formatDateKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Clinical CSV report downloaded");
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed.user) updateUser(parsed.user);
      if (parsed.settings) updateSettings(parsed.settings);
      if (Array.isArray(parsed.medications)) {
        replaceMedicationState(parsed.medications, parsed.takenMap ?? {});
      }
      if (Array.isArray(parsed.vitals)) {
        replaceVitalsState(parsed.vitals, parsed.wellnessMap ?? {});
      }
      toast.success("Backup restored successfully");
      setModal(null);
    } catch {
      toast.error("Invalid backup file");
    } finally {
      e.target.value = "";
    }
  };

  const handleSignOut = () => {
    clearUser();
    toast.success("Signed out");
    navigate("/", { replace: true });
  };

  const displayName = user?.name || "Friend";
  const initials = displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const notifPerm = getNotificationPermission();
  const padX = isCompact ? "px-4" : "px-2";

  const identityHeroBlock = (
    <div className={`glass-strong ${isCompact ? "p-4" : "p-5"} flex items-center gap-4`} style={{ borderRadius: 24 }}>
      <div
        className={`${isCompact ? "h-14 w-14 text-[18px]" : "h-16 w-16 text-[20px]"} rounded-full bg-gradient-to-br from-[#5B9BD5] to-[#3A7BD5] flex items-center justify-center text-white font-semibold flex-shrink-0`}
        style={{ boxShadow: "0 6px 16px -4px rgba(74,144,226,0.5)" }}
      >
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`${isCompact ? "text-[16px]" : "text-[19px]"} font-bold text-foreground truncate`}>
          {displayName}
        </p>
        <p className={`${isCompact ? "text-[12px]" : "text-[13.5px]"} text-foreground/65 truncate`}>
          {user?.email || "No email set"}
        </p>
        {(user?.condition || user?.bloodType) && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {user?.condition && (
              <span
                className={`glass rounded-full px-3 py-0.5 ${
                  isCompact ? "text-[10.5px]" : "text-[12px]"
                } font-semibold text-[#3A7BD5]`}
              >
                {user.condition}
              </span>
            )}
            {user?.bloodType && (
              <span
                className={`glass rounded-full px-3 py-0.5 ${
                  isCompact ? "text-[10.5px]" : "text-[12px]"
                } font-semibold text-rose-600`}
              >
                Blood: {user.bloodType}
              </span>
            )}
          </div>
        )}
      </div>
      <button
        onClick={openHealthProfile}
        className={`glass rounded-xl ${
          isCompact ? "px-3 py-1.5 text-[12px]" : "px-4 py-2 text-[13px]"
        } font-semibold text-[#3A7BD5] hover:bg-white/65 transition flex-shrink-0`}
      >
        Edit
      </button>
    </div>
  );

  const statsBlock = (
    <div className="grid gap-3 grid-cols-2">
      <Stat label="Streak" value={`${streakDays}d`} compact={isCompact} />
      <Stat label="Adherence" value={`${adherenceRate}%`} compact={isCompact} />
      <Stat label="Meds" value={String(medications.length)} compact={isCompact} />
      <Stat label="Vitals" value={String(readings.length)} compact={isCompact} />
    </div>
  );

  const goals = user?.goals ?? DEFAULT_GOALS;
  const healthSummaryBlock = (
    <div className="glass-strong p-5 space-y-4" style={{ borderRadius: 24 }}>
      <div className="flex items-center justify-between">
        <p className="text-[12px] uppercase tracking-wider font-semibold text-foreground/60">
          Daily Targets & Medical Info
        </p>
        <button
          onClick={openHealthProfile}
          className="text-[12.5px] font-semibold text-[#3A7BD5] hover:underline"
        >
          Update
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <div className="glass p-3 rounded-2xl text-center">
          <p className="text-[11px] text-foreground/60 font-medium">Steps</p>
          <p className="text-[17px] font-bold text-foreground mt-0.5">{goals.steps.toLocaleString()}</p>
        </div>
        <div className="glass p-3 rounded-2xl text-center">
          <p className="text-[11px] text-foreground/60 font-medium">Sleep</p>
          <p className="text-[17px] font-bold text-foreground mt-0.5">{goals.sleepHours}h</p>
        </div>
        <div className="glass p-3 rounded-2xl text-center">
          <p className="text-[11px] text-foreground/60 font-medium">Water</p>
          <p className="text-[17px] font-bold text-foreground mt-0.5">{goals.waterGlasses} gl</p>
        </div>
      </div>
      <div className="space-y-2 text-[13px] pt-1 border-t border-white/40">
        <div className="flex justify-between gap-3">
          <span className="text-foreground/60">Allergies</span>
          <span className="font-semibold text-foreground truncate">{user?.allergies || "None recorded"}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span className="text-foreground/60">Emergency contact</span>
          <span className="font-semibold text-foreground truncate">
            {user?.emergencyContact || "Not configured"}
          </span>
        </div>
      </div>
    </div>
  );

  const menuRowsBlock = (
    <div className={isCompact ? "space-y-2.5" : "space-y-3"}>
      <Row
        icon={HeartPulse}
        label="Health profile & goals"
        sub="Conditions, allergies, emergency contact, targets"
        compact={isCompact}
        onClick={openHealthProfile}
      />
      <Row
        icon={Bell}
        label="Notifications & reminders"
        sub={
          settings.notificationsEnabled
            ? `Enabled · ${settings.reminderLeadMinutes}m lead time`
            : "Reminders paused"
        }
        compact={isCompact}
        onClick={() => setModal("notifications")}
      />
      <Row
        icon={Shield}
        label="Privacy & data backup"
        sub="Export JSON/CSV, restore backup, reset"
        compact={isCompact}
        onClick={() => setModal("privacy")}
      />
      <Row
        icon={Settings}
        label="App preferences"
        sub={`${settings.units === "metric" ? "Metric" : "Imperial"} units · Display`}
        compact={isCompact}
        onClick={() => setModal("settings")}
      />
      <Row
        icon={LogOut}
        label="Sign out"
        sub="Return to onboarding screen"
        compact={isCompact}
        onClick={handleSignOut}
      />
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
          <p className="text-[16px] font-bold text-foreground">Profile & Settings</p>
          <div className="h-10 w-10" />
        </div>
      ) : (
        <div className={`flex items-center justify-between pt-2 ${padX}`}>
          <div>
            <p className="text-[13px] font-medium text-foreground/65">Account & health preferences</p>
            <h1 className="text-[24px] font-bold text-foreground leading-tight">Profile & Settings</h1>
          </div>
        </div>
      )}

      {isCompact ? (
        <div className={`${padX} mt-4 space-y-4`}>
          {identityHeroBlock}
          {statsBlock}
          {menuRowsBlock}
        </div>
      ) : (
        <div className={`${padX} mt-5 grid grid-cols-12 gap-5 lg:gap-6 items-start`}>
          <div className="col-span-5 space-y-4">
            {identityHeroBlock}
            {statsBlock}
            {healthSummaryBlock}
          </div>
          <div className="col-span-7">{menuRowsBlock}</div>
        </div>
      )}

      {/* Health Profile Modal */}
      <Dialog open={modal === "profile"} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-lg rounded-3xl max-h-[85dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Health Profile & Daily Goals</DialogTitle>
            <DialogDescription>Keep your medical info and daily wellness targets up to date.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="space-y-3 mt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Full Name" value={name} onChange={setName} required />
              <Field label="Email" value={email} onChange={setEmail} type="email" />
              <Field label="Primary Condition" value={condition} onChange={setCondition} placeholder="e.g. Type 2 Diabetes" />
              <Field label="Age" value={age} onChange={setAge} placeholder="e.g. 34" />
              <Field label="Blood Type" value={bloodType} onChange={setBloodType} placeholder="e.g. O+" />
              <Field label="Emergency Contact" value={emergencyContact} onChange={setEmergencyContact} placeholder="Name / Phone" />
            </div>
            <Field label="Allergies" value={allergies} onChange={setAllergies} placeholder="e.g. Penicillin, Peanuts" />

            <div className="pt-2 border-t border-white/40">
              <p className="text-[11px] font-bold uppercase tracking-wider text-foreground/55 mb-2">
                Daily Wellness Goals
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                <Field label="Steps" value={stepsGoal} onChange={setStepsGoal} type="number" />
                <Field label="Sleep (hrs)" value={sleepGoal} onChange={setSleepGoal} type="number" />
                <Field label="Water (glasses)" value={waterGoal} onChange={setWaterGoal} type="number" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full gradient-blue text-white font-bold py-3 rounded-2xl shadow-lg mt-2"
            >
              Save Changes
            </button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Notifications Modal */}
      <Dialog open={modal === "notifications"} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Notifications & Reminders</DialogTitle>
            <DialogDescription>Control dose reminder timing and browser/device alerts.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="glass p-3.5 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-foreground">Enable dose reminders</p>
                <p className="text-[11.5px] text-foreground/60">Alert before scheduled doses</p>
              </div>
              <input
                type="checkbox"
                checked={settings.notificationsEnabled}
                onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
                className="h-5 w-5 accent-[#3A7BD5]"
              />
            </div>

            <div className="glass p-3.5 rounded-2xl space-y-2">
              <p className="text-[13px] font-semibold text-foreground">Reminder lead time</p>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 15, 30].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => updateSettings({ reminderLeadMinutes: mins })}
                    className={`rounded-xl py-2 text-[12px] font-bold transition ${
                      settings.reminderLeadMinutes === mins
                        ? "gradient-blue text-white shadow"
                        : "bg-white/60 text-foreground/75"
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
              </div>
            </div>

            <div className="glass p-3.5 rounded-2xl space-y-2">
              <p className="text-[13px] font-semibold text-foreground">Low supply threshold</p>
              <div className="grid grid-cols-4 gap-2">
                {[5, 10, 14, 20].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => updateSettings({ lowStockThreshold: count })}
                    className={`rounded-xl py-2 text-[12px] font-bold transition ${
                      settings.lowStockThreshold === count
                        ? "gradient-blue text-white shadow"
                        : "bg-white/60 text-foreground/75"
                    }`}
                  >
                    ≤{count}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-cream p-3.5 rounded-2xl flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-foreground">
                  System permission: <span className="capitalize">{notifPerm}</span>
                </p>
                <p className="text-[11px] text-foreground/60">Test or enable OS notifications</p>
              </div>
              {notifPerm !== "granted" ? (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await requestNotificationPermission();
                    toast(res === "granted" ? "Permission granted" : `Status: ${res}`);
                  }}
                  className="gradient-blue text-white text-[12px] font-bold px-3.5 py-2 rounded-xl"
                >
                  Allow
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    sendLocalNotification("MediCore Test Alert", "Your medication reminders are active!");
                    toast.success("Test notification dispatched");
                  }}
                  className="glass bg-white/80 text-[#3A7BD5] text-[12px] font-bold px-3.5 py-2 rounded-xl"
                >
                  Test
                </button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Privacy & Data Modal */}
      <Dialog open={modal === "privacy"} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>Privacy & Health Data</DialogTitle>
            <DialogDescription>
              All data is stored locally on your device. Export reports anytime.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 mt-2">
            <button
              onClick={handleExportJSON}
              className="w-full glass p-3.5 rounded-2xl flex items-center gap-3 hover:bg-white/55 transition text-left"
            >
              <Download size={18} className="text-[#3A7BD5]" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-foreground">Export JSON Backup</p>
                <p className="text-[11.5px] text-foreground/60">Full medications, logs, vitals & profile</p>
              </div>
            </button>

            <button
              onClick={handleExportCSV}
              className="w-full glass p-3.5 rounded-2xl flex items-center gap-3 hover:bg-white/55 transition text-left"
            >
              <FileSpreadsheet size={18} className="text-emerald-600" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-foreground">Export Clinical CSV Report</p>
                <p className="text-[11.5px] text-foreground/60">Shareable spreadsheet for doctor visits</p>
              </div>
            </button>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full glass p-3.5 rounded-2xl flex items-center gap-3 hover:bg-white/55 transition text-left"
            >
              <Upload size={18} className="text-[#7E6DD1]" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-foreground">Restore from JSON Backup</p>
                <p className="text-[11.5px] text-foreground/60">Import a previously saved MediCore file</p>
              </div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJSON}
              className="hidden"
            />

            <button
              onClick={() => {
                resetMedicationsToDefaults();
                resetVitalsToDefaults();
                toast.success("Sample medications and vitals restored");
              }}
              className="w-full glass p-3.5 rounded-2xl flex items-center gap-3 hover:bg-white/55 transition text-left"
            >
              <RotateCcw size={18} className="text-amber-600" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-foreground">Reset to Sample Data</p>
                <p className="text-[11.5px] text-foreground/60">Restore default meds & 7-day sample vitals</p>
              </div>
            </button>

            <button
              onClick={() => {
                localStorage.clear();
                clearUser();
                toast.success("All local data cleared");
                navigate("/", { replace: true });
              }}
              className="w-full glass p-3.5 rounded-2xl flex items-center gap-3 hover:bg-rose-500/15 transition text-left"
            >
              <Trash2 size={18} className="text-rose-600" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold text-rose-600">Erase All Data</p>
                <p className="text-[11.5px] text-foreground/60">Delete all stored records from this device</p>
              </div>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* App Settings Modal */}
      <Dialog open={modal === "settings"} onOpenChange={(o) => !o && setModal(null)}>
        <DialogContent className="glass-strong border-white/60 sm:max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle>App Preferences</DialogTitle>
            <DialogDescription>Customize units, contrast, and layout mode.</DialogDescription>
          </DialogHeader>

          <div className="space-y-3 mt-2">
            <div className="glass p-3.5 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-foreground">Measurement units</p>
                <p className="text-[11.5px] text-foreground/60">Metric (kg, mg/dL) or Imperial</p>
              </div>
              <div className="flex gap-1.5">
                {(["metric", "imperial"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => updateSettings({ units: u })}
                    className={`rounded-xl px-3 py-1.5 text-[12px] font-bold capitalize ${
                      settings.units === u ? "gradient-blue text-white" : "bg-white/60 text-foreground/75"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass p-3.5 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-foreground">High-contrast glass mode</p>
                <p className="text-[11.5px] text-foreground/60">Increases card opacity for readability</p>
              </div>
              <input
                type="checkbox"
                checked={settings.highContrast}
                onChange={(e) => updateSettings({ highContrast: e.target.checked })}
                className="h-5 w-5 accent-[#3A7BD5]"
              />
            </div>

            <div className="glass p-3.5 rounded-2xl flex items-center justify-between">
              <div>
                <p className="text-[14px] font-semibold text-foreground">Desktop phone frame preview</p>
                <p className="text-[11.5px] text-foreground/60">Show compact mobile shell on desktop</p>
              </div>
              <input
                type="checkbox"
                checked={settings.desktopFrameMode}
                onChange={(e) => updateSettings({ desktopFrameMode: e.target.checked })}
                className="h-5 w-5 accent-[#3A7BD5]"
              />
            </div>

            <div className="glass-soft p-3 rounded-2xl text-center text-[11.5px] text-foreground/60">
              MediCore v1.0 · Cross-Platform Web & Android
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const Stat = ({ label, value, compact = false }: { label: string; value: string; compact?: boolean }) => (
  <div className={`glass ${compact ? "p-3" : "p-4"} text-center`} style={{ borderRadius: 20 }}>
    <p className={`${compact ? "text-[16px]" : "text-[22px]"} font-bold text-foreground`}>{value}</p>
    <p className={`${compact ? "text-[10.5px]" : "text-[12.5px]"} text-foreground/60 font-medium mt-0.5`}>
      {label}
    </p>
  </div>
);

const Row = ({
  icon: Icon,
  label,
  sub,
  compact = false,
  onClick,
}: {
  icon: typeof HeartPulse;
  label: string;
  sub?: string;
  compact?: boolean;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className={`glass w-full flex items-center gap-3.5 ${
      compact ? "p-3.5" : "p-5"
    } active:scale-[0.99] transition hover:bg-white/50`}
    style={{ borderRadius: 22 }}
  >
    <div
      className={`flex ${
        compact ? "h-10 w-10" : "h-12 w-12"
      } items-center justify-center rounded-2xl bg-white/70 flex-shrink-0`}
    >
      <Icon size={compact ? 17 : 20} className="text-[#3A7BD5]" strokeWidth={2.2} />
    </div>
    <div className="flex-1 text-left min-w-0">
      <p className={`${compact ? "text-[14px]" : "text-[16px]"} font-semibold text-foreground`}>{label}</p>
      {sub && (
        <p className={`${compact ? "text-[11.5px]" : "text-[13px]"} text-foreground/60 truncate mt-0.5`}>{sub}</p>
      )}
    </div>
    <ChevronRight size={18} className="text-foreground/45 flex-shrink-0" />
  </button>
);

const Field = ({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
}) => (
  <div>
    <label className="text-[11px] font-semibold uppercase tracking-wider text-foreground/55 block mb-1">
      {label}
    </label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className="w-full rounded-xl bg-white/60 border border-white/70 px-3 py-2 text-[14px] text-foreground outline-none focus:ring-2 focus:ring-[#3A7BD5]/40"
    />
  </div>
);

export default ProfileScreen;
