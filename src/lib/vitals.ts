// Vitals & daily wellness types, thresholds, and sample seeding helpers.

export type VitalType = "heart_rate" | "blood_pressure" | "glucose" | "spo2" | "weight";

export type VitalReading = {
  id: string;
  type: VitalType;
  value: number; // bpm, systolic mmHg, mg/dL, %, or kg
  secondaryValue?: number; // diastolic mmHg for blood_pressure
  unit: string;
  note?: string;
  recordedAt: string; // ISO
};

export type DailyWellness = {
  dateKey: string; // YYYY-MM-DD
  steps: number;
  sleepHours: number;
  waterGlasses: number;
};

export type VitalMeta = {
  type: VitalType;
  label: string;
  shortLabel: string;
  unit: string;
  placeholder: string;
  secondaryPlaceholder?: string;
  normalRangeLabel: string;
  evaluate: (value: number, secondary?: number) => {
    status: "Optimal" | "Elevated" | "Low";
    tone: "mint" | "amber" | "rose";
  };
};

export const VITAL_META: Record<VitalType, VitalMeta> = {
  heart_rate: {
    type: "heart_rate",
    label: "Heart Rate",
    shortLabel: "Heart",
    unit: "bpm",
    placeholder: "72",
    normalRangeLabel: "60–100 bpm",
    evaluate: (v) => {
      if (v < 55) return { status: "Low", tone: "amber" };
      if (v > 100) return { status: "Elevated", tone: "rose" };
      return { status: "Optimal", tone: "mint" };
    },
  },
  blood_pressure: {
    type: "blood_pressure",
    label: "Blood Pressure",
    shortLabel: "BP",
    unit: "mmHg",
    placeholder: "118",
    secondaryPlaceholder: "76",
    normalRangeLabel: "<120/80 mmHg",
    evaluate: (sys, dia = 75) => {
      if (sys < 90 || dia < 60) return { status: "Low", tone: "amber" };
      if (sys >= 130 || dia >= 85) return { status: "Elevated", tone: "rose" };
      return { status: "Optimal", tone: "mint" };
    },
  },
  glucose: {
    type: "glucose",
    label: "Blood Glucose",
    shortLabel: "Glucose",
    unit: "mg/dL",
    placeholder: "102",
    normalRangeLabel: "70–140 mg/dL",
    evaluate: (v) => {
      if (v < 70) return { status: "Low", tone: "rose" };
      if (v > 140) return { status: "Elevated", tone: "amber" };
      return { status: "Optimal", tone: "mint" };
    },
  },
  spo2: {
    type: "spo2",
    label: "Oxygen (SpO₂)",
    shortLabel: "SpO₂",
    unit: "%",
    placeholder: "98",
    normalRangeLabel: "95–100%",
    evaluate: (v) => {
      if (v < 94) return { status: "Low", tone: "rose" };
      return { status: "Optimal", tone: "mint" };
    },
  },
  weight: {
    type: "weight",
    label: "Weight",
    shortLabel: "Weight",
    unit: "kg",
    placeholder: "70",
    normalRangeLabel: "Tracked trend",
    evaluate: () => ({ status: "Optimal", tone: "mint" }),
  },
};

export function formatVitalValue(r: Pick<VitalReading, "type" | "value" | "secondaryValue" | "unit">): string {
  if (r.type === "blood_pressure" && r.secondaryValue !== undefined) {
    return `${r.value}/${r.secondaryValue} ${r.unit}`;
  }
  return `${r.value} ${r.unit}`;
}

export function createSeedVitals(now: Date = new Date()): VitalReading[] {
  const hrValues = [74, 71, 76, 69, 73, 70, 72];
  const bpSys = [122, 119, 121, 118, 120, 117, 118];
  const bpDia = [78, 76, 79, 75, 77, 74, 76];
  const glucoseValues = [112, 106, 118, 104, 109, 101, 104];
  const spo2Values = [98, 99, 98, 97, 98, 99, 98];

  const readings: VitalReading[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    d.setHours(9, 15, 0, 0);
    const idx = 6 - i;
    readings.push(
      {
        id: `seed_hr_${idx}`,
        type: "heart_rate",
        value: hrValues[idx],
        unit: "bpm",
        recordedAt: d.toISOString(),
      },
      {
        id: `seed_bp_${idx}`,
        type: "blood_pressure",
        value: bpSys[idx],
        secondaryValue: bpDia[idx],
        unit: "mmHg",
        recordedAt: new Date(d.getTime() + 60000).toISOString(),
      },
      {
        id: `seed_gl_${idx}`,
        type: "glucose",
        value: glucoseValues[idx],
        unit: "mg/dL",
        recordedAt: new Date(d.getTime() + 120000).toISOString(),
      },
      {
        id: `seed_spo2_${idx}`,
        type: "spo2",
        value: spo2Values[idx],
        unit: "%",
        recordedAt: new Date(d.getTime() + 180000).toISOString(),
      }
    );
  }
  return readings;
}
