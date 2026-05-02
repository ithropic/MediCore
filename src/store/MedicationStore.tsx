import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { DEFAULT_MEDICATIONS, DoseLog, Medication, nextDose, timeOfDay } from "@/lib/medications";

const MEDS_KEY = "pulse.medications.v1";
const TAKEN_KEY = "pulse.taken.v1"; // map of "YYYY-MM-DD" -> DoseLog[]

const todayKey = () => new Date().toISOString().slice(0, 10);

type TakenMap = Record<string, DoseLog[]>;

type Ctx = {
  medications: Medication[];
  takenToday: DoseLog[];
  adherenceRate: number;
  totalDosesToday: number;
  takenCountToday: number;
  addMedication: (input: Omit<Medication, "id" | "createdAt" | "remainingPills"> & { remainingPills?: number }) => Medication;
  removeMedication: (id: string) => void;
  markAsTaken: (medicationId: string, time: string) => void;
  unmark: (medicationId: string, time: string) => void;
  isTaken: (medicationId: string, time: string) => boolean;
  getNextDose: () => ReturnType<typeof nextDose>;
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

export const MedicationProvider = ({ children }: { children: ReactNode }) => {
  const [medications, setMedications] = useState<Medication[]>(() =>
    load<Medication[]>(MEDS_KEY, DEFAULT_MEDICATIONS)
  );
  const [takenMap, setTakenMap] = useState<TakenMap>(() => load<TakenMap>(TAKEN_KEY, {}));

  useEffect(() => {
    localStorage.setItem(MEDS_KEY, JSON.stringify(medications));
  }, [medications]);
  useEffect(() => {
    localStorage.setItem(TAKEN_KEY, JSON.stringify(takenMap));
  }, [takenMap]);

  const takenToday = takenMap[todayKey()] ?? [];

  const totalDosesToday = useMemo(
    () => medications.reduce((sum, m) => sum + m.schedule.length, 0),
    [medications]
  );
  const takenCountToday = takenToday.length;
  const adherenceRate = totalDosesToday === 0 ? 0 : Math.round((takenCountToday / totalDosesToday) * 100);

  const addMedication: Ctx["addMedication"] = useCallback((input) => {
    const med: Medication = {
      id: `med_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      remainingPills: input.remainingPills ?? 30,
      ...input,
    };
    setMedications((prev) => [...prev, med]);
    return med;
  }, []);

  const removeMedication = useCallback((id: string) => {
    setMedications((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const markAsTaken = useCallback((medicationId: string, time: string) => {
    const k = todayKey();
    setTakenMap((prev) => {
      const list = prev[k] ?? [];
      if (list.some((l) => l.medicationId === medicationId && l.time === time)) return prev;
      return { ...prev, [k]: [...list, { medicationId, time, takenAt: new Date().toISOString() }] };
    });
  }, []);

  const unmark = useCallback((medicationId: string, time: string) => {
    const k = todayKey();
    setTakenMap((prev) => {
      const list = prev[k] ?? [];
      return { ...prev, [k]: list.filter((l) => !(l.medicationId === medicationId && l.time === time)) };
    });
  }, []);

  const isTaken = useCallback(
    (medicationId: string, time: string) =>
      takenToday.some((l) => l.medicationId === medicationId && l.time === time),
    [takenToday]
  );

  const getNextDose = useCallback(() => nextDose(medications), [medications]);

  const value: Ctx = {
    medications,
    takenToday,
    adherenceRate,
    totalDosesToday,
    takenCountToday,
    addMedication,
    removeMedication,
    markAsTaken,
    unmark,
    isTaken,
    getNextDose,
  };

  return <MedicationContext.Provider value={value}>{children}</MedicationContext.Provider>;
};

export const useMedications = () => {
  const ctx = useContext(MedicationContext);
  if (!ctx) throw new Error("useMedications must be used within MedicationProvider");
  return ctx;
};

export { timeOfDay };
