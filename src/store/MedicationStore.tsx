import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import {
  DEFAULT_MEDICATIONS,
  DoseLog,
  Medication,
  calculateStreak,
  formatDateKey,
  getScheduledDosesForDate,
  nextDose,
  timeOfDay,
} from "@/lib/medications";

const MEDS_KEY = "pulse.medications.v1";
const TAKEN_KEY = "pulse.taken.v1"; // map of "YYYY-MM-DD" -> DoseLog[]

type TakenMap = Record<string, DoseLog[]>;

type Ctx = {
  medications: Medication[];
  takenMap: TakenMap;
  takenToday: DoseLog[];
  adherenceRate: number;
  totalDosesToday: number;
  takenCountToday: number;
  streakDays: number;
  lowStockMedications: Medication[];
  addMedication: (
    input: Omit<Medication, "id" | "createdAt" | "remainingPills"> & { remainingPills?: number }
  ) => Medication;
  updateMedication: (id: string, partial: Partial<Omit<Medication, "id" | "createdAt">>) => void;
  refillMedication: (id: string, amount: number) => void;
  removeMedication: (id: string) => void;
  markAsTaken: (medicationId: string, time: string, dateKey?: string) => void;
  unmark: (medicationId: string, time: string, dateKey?: string) => void;
  logAsNeededDose: (medicationId: string) => void;
  isTaken: (medicationId: string, time: string, dateKey?: string) => boolean;
  getTakenForDate: (dateKey: string) => DoseLog[];
  getAdherenceForDate: (date: Date) => { taken: number; total: number; rate: number | null };
  getNextDose: () => ReturnType<typeof nextDose>;
  resetMedicationsToDefaults: () => void;
  replaceMedicationState: (meds: Medication[], taken: TakenMap) => void;
};

const MedicationContext = createContext<Ctx | null>(null);

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function createInitialTakenMap(): TakenMap {
  const existing = load<TakenMap | null>(TAKEN_KEY, null);
  if (existing) return existing;

  // Seed realistic 14-day adherence history so the adherence calendar & streak reflect real data out of the box
  const seeded: TakenMap = {};
  const now = new Date();
  for (let offset = 1; offset <= 14; offset++) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = formatDateKey(d);
    // Keep 11 of 14 past days complete, 3 partial/missed for realistic historical chart
    if (offset === 3 || offset === 9) continue;
    seeded[key] = [
      { medicationId: "metformin", time: "08:00", takenAt: d.toISOString() },
      { medicationId: "vitd3", time: "14:00", takenAt: d.toISOString() },
      ...(offset !== 6 ? [{ medicationId: "metformin", time: "20:00", takenAt: d.toISOString() }] : []),
      { medicationId: "atorvastatin", time: "21:00", takenAt: d.toISOString() },
    ];
  }
  return seeded;
}

export const MedicationProvider = ({ children }: { children: ReactNode }) => {
  const [medications, setMedications] = useState<Medication[]>(() =>
    load<Medication[]>(MEDS_KEY, DEFAULT_MEDICATIONS)
  );
  const [takenMap, setTakenMap] = useState<TakenMap>(() => createInitialTakenMap());

  useEffect(() => {
    localStorage.setItem(MEDS_KEY, JSON.stringify(medications));
  }, [medications]);

  useEffect(() => {
    localStorage.setItem(TAKEN_KEY, JSON.stringify(takenMap));
  }, [takenMap]);

  const today = formatDateKey();
  const takenToday = useMemo(() => takenMap[today] ?? [], [takenMap, today]);

  const scheduledToday = useMemo(
    () => getScheduledDosesForDate(medications, new Date()),
    [medications]
  );

  const totalDosesToday = scheduledToday.length;
  const takenCountToday = useMemo(
    () =>
      scheduledToday.filter((d) =>
        takenToday.some((l) => l.medicationId === d.med.id && l.time === d.time)
      ).length,
    [scheduledToday, takenToday]
  );

  const adherenceRate =
    totalDosesToday === 0 ? (takenToday.length > 0 ? 100 : 0) : Math.round((takenCountToday / totalDosesToday) * 100);

  const streakDays = useMemo(() => calculateStreak(medications, takenMap), [medications, takenMap]);

  const lowStockMedications = useMemo(
    () =>
      medications.filter((m) => m.remainingPills <= (m.lowStockThreshold ?? 14)),
    [medications]
  );

  const addMedication: Ctx["addMedication"] = useCallback((input) => {
    const med: Medication = {
      id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      remainingPills: input.remainingPills ?? 30,
      lowStockThreshold: input.lowStockThreshold ?? 10,
      frequency: input.frequency ?? "Daily",
      remindersEnabled: input.remindersEnabled ?? true,
      ...input,
    };
    setMedications((prev) => [...prev, med]);
    return med;
  }, []);

  const updateMedication: Ctx["updateMedication"] = useCallback((id, partial) => {
    setMedications((prev) => prev.map((m) => (m.id === id ? { ...m, ...partial } : m)));
  }, []);

  const refillMedication = useCallback((id: string, amount: number) => {
    if (amount <= 0) return;
    setMedications((prev) =>
      prev.map((m) => (m.id === id ? { ...m, remainingPills: m.remainingPills + amount } : m))
    );
  }, []);

  const removeMedication = useCallback((id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const markAsTaken = useCallback((medicationId: string, time: string, dateKey: string = formatDateKey()) => {
    let added = false;
    setTakenMap((prev) => {
      const list = prev[dateKey] ?? [];
      if (list.some((l) => l.medicationId === medicationId && l.time === time)) return prev;
      added = true;
      return { ...prev, [dateKey]: [...list, { medicationId, time, takenAt: new Date().toISOString() }] };
    });
    if (added) {
      setMedications((prev) =>
        prev.map((m) =>
          m.id === medicationId ? { ...m, remainingPills: Math.max(0, m.remainingPills - 1) } : m
        )
      );
    }
  }, []);

  const unmark = useCallback((medicationId: string, time: string, dateKey: string = formatDateKey()) => {
    let removed = false;
    setTakenMap((prev) => {
      const list = prev[dateKey] ?? [];
      const nextList = list.filter((l) => !(l.medicationId === medicationId && l.time === time));
      if (nextList.length === list.length) return prev;
      removed = true;
      return { ...prev, [dateKey]: nextList };
    });
    if (removed) {
      setMedications((prev) =>
        prev.map((m) =>
          m.id === medicationId ? { ...m, remainingPills: m.remainingPills + 1 } : m
        )
      );
    }
  }, []);

  const logAsNeededDose = useCallback((medicationId: string) => {
    const now = new Date();
    const dateKey = formatDateKey(now);
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setTakenMap((prev) => {
      const list = prev[dateKey] ?? [];
      return { ...prev, [dateKey]: [...list, { medicationId, time, takenAt: now.toISOString() }] };
    });
    setMedications((prev) =>
      prev.map((m) =>
        m.id === medicationId ? { ...m, remainingPills: Math.max(0, m.remainingPills - 1) } : m
      )
    );
  }, []);

  const getTakenForDate = useCallback((dateKey: string) => takenMap[dateKey] ?? [], [takenMap]);

  const isTaken = useCallback(
    (medicationId: string, time: string, dateKey: string = formatDateKey()) =>
      (takenMap[dateKey] ?? []).some((l) => l.medicationId === medicationId && l.time === time),
    [takenMap]
  );

  const getAdherenceForDate = useCallback(
    (date: Date) => {
      const key = formatDateKey(date);
      const scheduled = getScheduledDosesForDate(medications, date);
      if (scheduled.length === 0) return { taken: 0, total: 0, rate: null };
      const logs = takenMap[key] ?? [];
      const taken = scheduled.filter((d) =>
        logs.some((l) => l.medicationId === d.med.id && l.time === d.time)
      ).length;
      return {
        taken,
        total: scheduled.length,
        rate: Math.round((taken / scheduled.length) * 100),
      };
    },
    [medications, takenMap]
  );

  const getNextDose = useCallback(() => nextDose(medications, takenToday), [medications, takenToday]);

  const resetMedicationsToDefaults = useCallback(() => {
    setMedications(DEFAULT_MEDICATIONS);
    localStorage.removeItem(TAKEN_KEY);
    setTakenMap(createInitialTakenMap());
  }, []);

  const replaceMedicationState = useCallback((meds: Medication[], taken: TakenMap) => {
    setMedications(meds);
    setTakenMap(taken);
  }, []);

  const value: Ctx = {
    medications,
    takenMap,
    takenToday,
    adherenceRate,
    totalDosesToday,
    takenCountToday,
    streakDays,
    lowStockMedications,
    addMedication,
    updateMedication,
    refillMedication,
    removeMedication,
    markAsTaken,
    unmark,
    logAsNeededDose,
    isTaken,
    getTakenForDate,
    getAdherenceForDate,
    getNextDose,
    resetMedicationsToDefaults,
    replaceMedicationState,
  };

  return <MedicationContext.Provider value={value}>{children}</MedicationContext.Provider>;
};

export const useMedications = () => {
  const ctx = useContext(MedicationContext);
  if (!ctx) throw new Error("useMedications must be used within MedicationProvider");
  return ctx;
};

export { timeOfDay };
