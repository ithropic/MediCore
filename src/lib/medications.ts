// Shared medication types + helpers used across Dashboard, Planner, Notifications, and AI Assistant.

export type MedicationFrequency = "Daily" | "Weekly" | "As needed";

export type Medication = {
  id: string;
  name: string;
  dosage: string; // e.g. "500 mg"
  form: string; // tablet / capsule / softgel / liquid / drops
  frequency?: MedicationFrequency;
  weeklyDays?: number[]; // 0 (Sun) - 6 (Sat), used when frequency === "Weekly"
  schedule: string[]; // 24h "HH:MM" times per day
  instructions: string;
  remainingPills: number;
  lowStockThreshold?: number;
  remindersEnabled?: boolean;
  createdAt: string; // ISO
};

export type DoseLog = {
  medicationId: string;
  time: string; // "HH:MM" or "PRN" for as-needed
  takenAt: string; // ISO
};

export const DEFAULT_MEDICATIONS: Medication[] = [
  {
    id: "metformin",
    name: "Metformin",
    dosage: "500 mg",
    form: "tablet",
    frequency: "Daily",
    schedule: ["08:00", "20:00"],
    instructions: "Take with or right after meals to reduce stomach upset.",
    remainingPills: 24,
    lowStockThreshold: 10,
    remindersEnabled: true,
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
  {
    id: "vitd3",
    name: "Vitamin D3",
    dosage: "1000 IU",
    form: "capsule",
    frequency: "Daily",
    schedule: ["14:00"],
    instructions: "Take after a meal containing fat for best absorption.",
    remainingPills: 60,
    lowStockThreshold: 10,
    remindersEnabled: true,
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
  {
    id: "atorvastatin",
    name: "Atorvastatin",
    dosage: "20 mg",
    form: "tablet",
    frequency: "Daily",
    schedule: ["21:00"],
    instructions: "Take in the evening. Avoid grapefruit juice.",
    remainingPills: 12,
    lowStockThreshold: 14,
    remindersEnabled: true,
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  },
];

// Back-compat exports
export const MEDICATIONS: Medication[] = DEFAULT_MEDICATIONS;
export const TODAYS_TAKEN: DoseLog[] = [];

/** Format a local Date as YYYY-MM-DD without UTC timezone drift. */
export function formatDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function timeOfDay(time: string): "morning" | "afternoon" | "evening" {
  const h = parseInt(time.split(":")[0], 10);
  if (Number.isNaN(h) || h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

export function isScheduledOnDate(med: Medication, date: Date): boolean {
  const freq = med.frequency ?? "Daily";
  if (freq === "As needed") return false;
  if (freq === "Weekly") {
    const days = med.weeklyDays && med.weeklyDays.length > 0 ? med.weeklyDays : [1];
    return days.includes(date.getDay());
  }
  return true;
}

export function getScheduledDosesForDate(
  meds: Medication[],
  date: Date
): Array<{ med: Medication; time: string }> {
  return meds
    .filter((m) => isScheduledOnDate(m, date))
    .flatMap((m) => m.schedule.map((time) => ({ med: m, time })))
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function nextDose(
  meds: Medication[],
  takenToday: DoseLog[] = [],
  now: Date = new Date()
) {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const scheduledToday = meds.filter((m) => isScheduledOnDate(m, now));
  let best: { med: Medication; time: string; minutesUntil: number; tomorrow: boolean } | null = null;

  for (const med of scheduledToday) {
    for (const t of med.schedule) {
      const [h, m] = t.split(":").map(Number);
      if (Number.isNaN(h) || Number.isNaN(m)) continue;
      const alreadyTaken = takenToday.some((l) => l.medicationId === med.id && l.time === t);
      let mins = h * 60 + m - minutesNow;
      let tomorrow = false;
      if (mins < 0 || alreadyTaken) {
        mins += 24 * 60;
        tomorrow = true;
      }
      if (!best || mins < best.minutesUntil) {
        best = { med, time: t, minutesUntil: mins, tomorrow };
      }
    }
  }
  return best;
}

export function calculateStreak(
  meds: Medication[],
  takenMap: Record<string, DoseLog[]>,
  today: Date = new Date()
): number {
  if (meds.length === 0) return 0;
  let streak = 0;

  // Check today first: if all doses taken today, count today; otherwise start counting backward from yesterday
  const todayKey = formatDateKey(today);
  const todayScheduled = getScheduledDosesForDate(meds, today);
  const todayTaken = takenMap[todayKey] ?? [];
  const todayComplete =
    todayScheduled.length > 0 &&
    todayScheduled.every((d) =>
      todayTaken.some((l) => l.medicationId === d.med.id && l.time === d.time)
    );
  if (todayComplete) streak += 1;

  for (let offset = 1; offset <= 90; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = formatDateKey(d);
    const scheduled = getScheduledDosesForDate(meds, d);
    if (scheduled.length === 0) continue;
    const logs = takenMap[key] ?? [];
    if (logs.length === 0) break;
    const takenRatio = logs.length / scheduled.length;
    if (takenRatio >= 0.5) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function buildContextSummary(
  meds: Medication[],
  taken: DoseLog[],
  now: Date = new Date(),
  extra?: {
    userName?: string;
    condition?: string;
    allergies?: string;
    vitalsSummary?: string;
  }
) {
  const hh = now.getHours().toString().padStart(2, "0");
  const mm = now.getMinutes().toString().padStart(2, "0");
  const list =
    meds.length > 0
      ? meds
          .map(
            (m) =>
              `- ${m.name} (${m.dosage}, ${m.form}, ${m.frequency ?? "Daily"}) — schedule: ${
                m.schedule.length ? m.schedule.join(", ") : "as needed"
              }; ${m.instructions || "No special instructions."} Remaining: ${m.remainingPills}.`
          )
          .join("\n")
      : "- (no medications added yet)";

  const takenLines = taken.length
    ? taken
        .map((t) => {
          const med = meds.find((m) => m.id === t.medicationId);
          return `- ${med?.name ?? t.medicationId} at ${t.time}`;
        })
        .join("\n")
    : "- (none yet today)";

  const next = nextDose(meds, taken, now);
  const nextLine = next
    ? `${next.med.name} (${next.med.dosage}) at ${next.time} (in ${next.minutesUntil} min${
        next.tomorrow ? ", tomorrow" : ""
      })`
    : "none scheduled";

  const profileLines = [
    extra?.userName ? `User: ${extra.userName}` : null,
    extra?.condition ? `Primary health focus/condition: ${extra.condition}` : null,
    extra?.allergies ? `Allergies: ${extra.allergies}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    `Current time: ${hh}:${mm}.`,
    profileLines || null,
    `User medications:\n${list}`,
    `Doses already taken today:\n${takenLines}`,
    `Next scheduled dose: ${nextLine}.`,
    extra?.vitalsSummary ? `Latest vitals & activity:\n${extra.vitalsSummary}` : null,
  ]
    .filter(Boolean)
    .join("\n\n");
}
