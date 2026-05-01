// Shared medication data + helpers used by the AI assistant and other screens.
export type Medication = {
  id: string;
  name: string;
  dosage: string; // e.g. "500 mg"
  form: string; // tablet / capsule / softgel
  schedule: string[]; // 24h "HH:MM" times per day
  instructions: string; // before meal / after meal / etc.
  remainingPills: number;
};

export type DoseLog = {
  medicationId: string;
  time: string; // "HH:MM"
  takenAt: string; // ISO
};

// Mock current user state — would come from a backend in production.
export const MEDICATIONS: Medication[] = [
  {
    id: "metformin",
    name: "Metformin",
    dosage: "500 mg",
    form: "tablet",
    schedule: ["08:00", "20:00"],
    instructions: "Take with or right after meals to reduce stomach upset.",
    remainingPills: 24,
  },
  {
    id: "vitd3",
    name: "Vitamin D3",
    dosage: "1000 IU",
    form: "capsule",
    schedule: ["14:00"],
    instructions: "Take after a meal containing fat for best absorption.",
    remainingPills: 60,
  },
  {
    id: "atorvastatin",
    name: "Atorvastatin",
    dosage: "20 mg",
    form: "tablet",
    schedule: ["21:00"],
    instructions: "Take in the evening. Avoid grapefruit juice.",
    remainingPills: 12,
  },
  {
    id: "omega3",
    name: "Omega-3",
    dosage: "1000 mg",
    form: "softgel",
    schedule: ["08:00"],
    instructions: "Usually taken after meals to avoid fishy aftertaste.",
    remainingPills: 45,
  },
];

// Mock today's adherence — Metformin morning + Vitamin D3 marked taken.
export const TODAYS_TAKEN: DoseLog[] = [
  { medicationId: "metformin", time: "08:00", takenAt: new Date().toISOString() },
  { medicationId: "vitd3", time: "14:00", takenAt: new Date().toISOString() },
];

export function nextDose(now: Date = new Date()) {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  let best: { med: Medication; time: string; minutesUntil: number } | null = null;
  for (const med of MEDICATIONS) {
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

export function buildContextSummary(now: Date = new Date()) {
  const hh = now.getHours().toString().padStart(2, "0");
  const mm = now.getMinutes().toString().padStart(2, "0");
  const meds = MEDICATIONS.map(
    (m) =>
      `- ${m.name} (${m.dosage}, ${m.form}) — schedule: ${m.schedule.join(", ")}; ${m.instructions} Remaining: ${m.remainingPills}.`
  ).join("\n");
  const taken = TODAYS_TAKEN.length
    ? TODAYS_TAKEN.map((t) => {
        const med = MEDICATIONS.find((m) => m.id === t.medicationId);
        return `- ${med?.name ?? t.medicationId} at ${t.time}`;
      }).join("\n")
    : "- (none yet today)";
  const next = nextDose(now);
  const nextLine = next
    ? `${next.med.name} at ${next.time} (in ${next.minutesUntil} min)`
    : "none scheduled";
  return `Current time: ${hh}:${mm}.
User medications:
${meds}

Doses already taken today:
${taken}

Next scheduled dose: ${nextLine}.`;
}
