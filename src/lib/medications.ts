// Shared medication types + helpers used by the AI assistant and other screens.
export type Medication = {
  id: string;
  name: string;
  dosage: string; // e.g. "500 mg"
  form: string; // tablet / capsule / softgel
  schedule: string[]; // 24h "HH:MM" times per day
  instructions: string;
  remainingPills: number;
  createdAt: string; // ISO
};

export type DoseLog = {
  medicationId: string;
  time: string; // "HH:MM"
  takenAt: string; // ISO
};

export const DEFAULT_MEDICATIONS: Medication[] = [
  {
    id: "metformin",
    name: "Metformin",
    dosage: "500 mg",
    form: "tablet",
    schedule: ["08:00", "20:00"],
    instructions: "Take with or right after meals to reduce stomach upset.",
    remainingPills: 24,
    createdAt: new Date().toISOString(),
  },
  {
    id: "vitd3",
    name: "Vitamin D3",
    dosage: "1000 IU",
    form: "capsule",
    schedule: ["14:00"],
    instructions: "Take after a meal containing fat for best absorption.",
    remainingPills: 60,
    createdAt: new Date().toISOString(),
  },
  {
    id: "atorvastatin",
    name: "Atorvastatin",
    dosage: "20 mg",
    form: "tablet",
    schedule: ["21:00"],
    instructions: "Take in the evening. Avoid grapefruit juice.",
    remainingPills: 12,
    createdAt: new Date().toISOString(),
  },
];

// Back-compat exports — read from current localStorage snapshot when imported by edge contexts.
export const MEDICATIONS: Medication[] = DEFAULT_MEDICATIONS;
export const TODAYS_TAKEN: DoseLog[] = [];

export function timeOfDay(time: string): "morning" | "afternoon" | "evening" {
  const h = parseInt(time.split(":")[0], 10);
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

export function nextDose(meds: Medication[], now: Date = new Date()) {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  let best: { med: Medication; time: string; minutesUntil: number } | null = null;
  for (const med of meds) {
    for (const t of med.schedule) {
      const [h, m] = t.split(":").map(Number);
      let mins = h * 60 + m - minutesNow;
      if (mins < 0) mins += 24 * 60;
      if (!best || mins < best.minutesUntil) {
        best = { med, time: t, minutesUntil: mins };
      }
    }
  }
  return best;
}

export function buildContextSummary(meds: Medication[], taken: DoseLog[], now: Date = new Date()) {
  const hh = now.getHours().toString().padStart(2, "0");
  const mm = now.getMinutes().toString().padStart(2, "0");
  const list = meds.map(
    (m) =>
      `- ${m.name} (${m.dosage}, ${m.form}) — schedule: ${m.schedule.join(", ")}; ${m.instructions} Remaining: ${m.remainingPills}.`
  ).join("\n");
  const takenLines = taken.length
    ? taken.map((t) => {
        const med = meds.find((m) => m.id === t.medicationId);
        return `- ${med?.name ?? t.medicationId} at ${t.time}`;
      }).join("\n")
    : "- (none yet today)";
  const next = nextDose(meds, now);
  const nextLine = next
    ? `${next.med.name} at ${next.time} (in ${next.minutesUntil} min)`
    : "none scheduled";
  return `Current time: ${hh}:${mm}.\nUser medications:\n${list}\n\nDoses already taken today:\n${takenLines}\n\nNext scheduled dose: ${nextLine}.`;
}
