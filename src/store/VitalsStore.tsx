import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import { formatDateKey } from "@/lib/medications";
import { DailyWellness, VitalReading, VitalType, createSeedVitals, formatVitalValue } from "@/lib/vitals";

const VITALS_KEY = "medicore.vitals.v1";
const WELLNESS_KEY = "medicore.wellness.v1";

type WellnessMap = Record<string, DailyWellness>;

type VitalsCtx = {
  readings: VitalReading[];
  todayWellness: DailyWellness;
  logVital: (input: Omit<VitalReading, "id" | "recordedAt"> & { recordedAt?: string }) => VitalReading;
  deleteVital: (id: string) => void;
  updateWellness: (partial: Partial<Omit<DailyWellness, "dateKey">>, dateKey?: string) => void;
  getLatest: (type: VitalType) => VitalReading | undefined;
  getSeries: (type: VitalType, days?: number) => VitalReading[];
  buildVitalsSummary: () => string;
  resetVitalsToDefaults: () => void;
  replaceVitalsState: (readings: VitalReading[], wellness: WellnessMap) => void;
  wellnessMap: WellnessMap;
};

const VitalsContext = createContext<VitalsCtx | null>(null);

function loadVitals(): VitalReading[] {
  try {
    const raw = localStorage.getItem(VITALS_KEY);
    if (!raw) return createSeedVitals();
    return JSON.parse(raw) as VitalReading[];
  } catch {
    return createSeedVitals();
  }
}

function loadWellness(): WellnessMap {
  try {
    const raw = localStorage.getItem(WELLNESS_KEY);
    if (raw) return JSON.parse(raw) as WellnessMap;
  } catch {
    // ignore
  }
  const today = formatDateKey();
  return {
    [today]: {
      dateKey: today,
      steps: 6420,
      sleepHours: 7.4,
      waterGlasses: 5,
    },
  };
}

export const VitalsProvider = ({ children }: { children: ReactNode }) => {
  const [readings, setReadings] = useState<VitalReading[]>(() => loadVitals());
  const [wellnessMap, setWellnessMap] = useState<WellnessMap>(() => loadWellness());

  useEffect(() => {
    localStorage.setItem(VITALS_KEY, JSON.stringify(readings));
  }, [readings]);

  useEffect(() => {
    localStorage.setItem(WELLNESS_KEY, JSON.stringify(wellnessMap));
  }, [wellnessMap]);

  const todayKey = formatDateKey();
  const todayWellness = useMemo<DailyWellness>(
    () =>
      wellnessMap[todayKey] ?? {
        dateKey: todayKey,
        steps: 0,
        sleepHours: 0,
        waterGlasses: 0,
      },
    [wellnessMap, todayKey]
  );

  const logVital: VitalsCtx["logVital"] = useCallback((input) => {
    const reading: VitalReading = {
      id: `vital_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      recordedAt: input.recordedAt ?? new Date().toISOString(),
      ...input,
    };
    setReadings((prev) => [...prev, reading].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)));
    return reading;
  }, []);

  const deleteVital = useCallback((id: string) => {
    setReadings((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const updateWellness: VitalsCtx["updateWellness"] = useCallback(
    (partial, dateKey = formatDateKey()) => {
      setWellnessMap((prev) => {
        const current = prev[dateKey] ?? {
          dateKey,
          steps: 0,
          sleepHours: 0,
          waterGlasses: 0,
        };
        return {
          ...prev,
          [dateKey]: {
            ...current,
            ...partial,
            steps: Math.max(0, partial.steps ?? current.steps),
            sleepHours: Math.max(0, Math.min(24, partial.sleepHours ?? current.sleepHours)),
            waterGlasses: Math.max(0, partial.waterGlasses ?? current.waterGlasses),
          },
        };
      });
    },
    []
  );

  const getLatest = useCallback(
    (type: VitalType) => {
      const filtered = readings.filter((r) => r.type === type);
      return filtered.length > 0 ? filtered[filtered.length - 1] : undefined;
    },
    [readings]
  );

  const getSeries = useCallback(
    (type: VitalType, days: number = 14) => {
      const cutoff = Date.now() - days * 86400000;
      return readings.filter((r) => r.type === type && new Date(r.recordedAt).getTime() >= cutoff);
    },
    [readings]
  );

  const buildVitalsSummary = useCallback(() => {
    const types: VitalType[] = ["heart_rate", "blood_pressure", "glucose", "spo2", "weight"];
    const lines = types
      .map((t) => {
        const latest = getLatest(t);
        if (!latest) return null;
        return `- ${t.replace("_", " ")}: ${formatVitalValue(latest)}`;
      })
      .filter(Boolean);

    lines.push(
      `- Daily steps: ${todayWellness.steps.toLocaleString()}`,
      `- Sleep: ${todayWellness.sleepHours} hrs`,
      `- Water intake: ${todayWellness.waterGlasses} glasses`
    );

    return lines.join("\n");
  }, [getLatest, todayWellness]);

  const resetVitalsToDefaults = useCallback(() => {
    setReadings(createSeedVitals());
    localStorage.removeItem(WELLNESS_KEY);
    setWellnessMap(loadWellness());
  }, []);

  const replaceVitalsState = useCallback((nextReadings: VitalReading[], nextWellness: WellnessMap) => {
    setReadings(nextReadings);
    setWellnessMap(nextWellness);
  }, []);

  return (
    <VitalsContext.Provider
      value={{
        readings,
        todayWellness,
        logVital,
        deleteVital,
        updateWellness,
        getLatest,
        getSeries,
        buildVitalsSummary,
        resetVitalsToDefaults,
        replaceVitalsState,
        wellnessMap,
      }}
    >
      {children}
    </VitalsContext.Provider>
  );
};

export const useVitals = () => {
  const ctx = useContext(VitalsContext);
  if (!ctx) throw new Error("useVitals must be used within VitalsProvider");
  return ctx;
};
