import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  DEFAULT_MEDICATIONS,
  buildContextSummary,
  calculateStreak,
  formatDateKey,
  getScheduledDosesForDate,
  isScheduledOnDate,
  nextDose,
} from "@/lib/medications";
import { VITAL_META, createSeedVitals, formatVitalValue } from "@/lib/vitals";
import { getActiveAlerts } from "@/lib/notifications";
import { DEFAULT_SETTINGS } from "@/store/UserStore";
import { generateHealthAssistantReply } from "@/lib/aiAssistant";
import App from "@/App";

describe("MediCore medication helpers", () => {
  it("formats local date keys consistently", () => {
    const d = new Date(2026, 4, 9, 23, 55); // May 9 2026 local
    expect(formatDateKey(d)).toBe("2026-05-09");
  });

  it("handles Daily, Weekly, and As needed schedules", () => {
    const monday = new Date(2026, 10, 30); // Monday
    const tuesday = new Date(2026, 11, 1); // Tuesday

    const weeklyMed = {
      ...DEFAULT_MEDICATIONS[0],
      frequency: "Weekly" as const,
      weeklyDays: [1], // Monday
    };
    const prnMed = {
      ...DEFAULT_MEDICATIONS[1],
      frequency: "As needed" as const,
      schedule: [],
    };

    expect(isScheduledOnDate(weeklyMed, monday)).toBe(true);
    expect(isScheduledOnDate(weeklyMed, tuesday)).toBe(false);
    expect(isScheduledOnDate(prnMed, monday)).toBe(false);
    expect(getScheduledDosesForDate([weeklyMed, prnMed], monday).length).toBe(2);
  });

  it("calculates nextDose skipping already taken doses today", () => {
    const now = new Date(2026, 10, 29, 7, 30);
    const first = nextDose(DEFAULT_MEDICATIONS, [], now);
    expect(first?.med.id).toBe("metformin");
    expect(first?.time).toBe("08:00");

    const afterTakingMorning = nextDose(
      DEFAULT_MEDICATIONS,
      [{ medicationId: "metformin", time: "08:00", takenAt: now.toISOString() }],
      now
    );
    expect(afterTakingMorning?.med.id).toBe("vitd3");
    expect(afterTakingMorning?.time).toBe("14:00");
  });

  it("computes real adherence streaks from dose history", () => {
    const today = new Date(2026, 10, 29);
    const y1 = new Date(2026, 10, 28);
    const y2 = new Date(2026, 10, 27);
    const takenMap = {
      [formatDateKey(today)]: [
        { medicationId: "metformin", time: "08:00", takenAt: "" },
        { medicationId: "vitd3", time: "14:00", takenAt: "" },
        { medicationId: "metformin", time: "20:00", takenAt: "" },
        { medicationId: "atorvastatin", time: "21:00", takenAt: "" },
      ],
      [formatDateKey(y1)]: [
        { medicationId: "metformin", time: "08:00", takenAt: "" },
        { medicationId: "vitd3", time: "14:00", takenAt: "" },
      ],
      [formatDateKey(y2)]: [
        { medicationId: "metformin", time: "08:00", takenAt: "" },
        { medicationId: "vitd3", time: "14:00", takenAt: "" },
      ],
    };

    expect(calculateStreak(DEFAULT_MEDICATIONS, takenMap, today)).toBe(3);
  });

  it("builds rich context summary including vitals", () => {
    const summary = buildContextSummary(DEFAULT_MEDICATIONS, [], new Date(2026, 10, 29, 10, 0), {
      userName: "Rayen",
      condition: "Type 2 Diabetes",
      vitalsSummary: "- Heart Rate: 72 bpm",
    });
    expect(summary).toContain("User: Rayen");
    expect(summary).toContain("Type 2 Diabetes");
    expect(summary).toContain("Heart Rate: 72 bpm");
  });
});

describe("MediCore vitals & alerts", () => {
  it("evaluates vitals and formats blood pressure", () => {
    expect(VITAL_META.heart_rate.evaluate(72).status).toBe("Optimal");
    expect(VITAL_META.blood_pressure.evaluate(138, 88).status).toBe("Elevated");
    expect(VITAL_META.glucose.evaluate(62).status).toBe("Low");
    expect(
      formatVitalValue({ type: "blood_pressure", value: 118, secondaryValue: 76, unit: "mmHg" })
    ).toBe("118/76 mmHg");
    expect(createSeedVitals().length).toBe(28);
  });

  it("detects overdue doses and low pill stock alerts", () => {
    const now = new Date(2026, 10, 29, 10, 0);
    const alerts = getActiveAlerts(DEFAULT_MEDICATIONS, [], DEFAULT_SETTINGS, now);
    expect(alerts.some((a) => a.kind === "overdue" && a.medicationId === "metformin")).toBe(true);
    expect(alerts.some((a) => a.kind === "low_stock" && a.medicationId === "atorvastatin")).toBe(true);
  });
});

describe("MediCore AI offline coach fallback", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { onLine: false });
  });

  it("answers next dose and refill queries offline using live context", async () => {
    const ctx = {
      medications: DEFAULT_MEDICATIONS,
      takenToday: [],
      adherenceRate: 50,
      takenCountToday: 2,
      totalDosesToday: 4,
      streakDays: 5,
      userName: "Rayen",
      latestVitals: {},
      todayWellness: { dateKey: "2026-11-29", steps: 6420, sleepHours: 7.4, waterGlasses: 5 },
    };

    const nextRes = await generateHealthAssistantReply("When is my next dose?", [], ctx);
    expect(nextRes.source).toBe("local");
    expect(nextRes.reply).toContain("next scheduled dose");

    const refillRes = await generateHealthAssistantReply("Do I need any refills?", [], ctx);
    expect(refillRes.reply).toContain("Atorvastatin");
  });
});

describe("MediCore App smoke test", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("renders onboarding when user is not onboarded", () => {
    render(<App />);
    expect(screen.getByText("MediCore")).toBeInTheDocument();
    expect(screen.getByText(/Get Started/i)).toBeInTheDocument();
  });

  it("renders dashboard when user is onboarded", () => {
    localStorage.setItem(
      "pulse.user.v1",
      JSON.stringify({
        name: "Rayen",
        email: "rayen@example.com",
        condition: "General Wellness",
        createdAt: new Date().toISOString(),
      })
    );
    render(<App />);
    expect(screen.getByText("Live Vitals")).toBeInTheDocument();
    expect(screen.getByText("Today's plan")).toBeInTheDocument();
  });

  it("renders compact single-column layout in mobile frame mode", () => {
    localStorage.setItem(
      "pulse.user.v1",
      JSON.stringify({
        name: "Rayen",
        email: "rayen@example.com",
        condition: "General Wellness",
        createdAt: new Date().toISOString(),
      })
    );
    localStorage.setItem(
      "medicore.settings.v1",
      JSON.stringify({ desktopFrameMode: true })
    );
    render(<App />);
    expect(screen.getByText(/Mobile Frame View/i)).toBeInTheDocument();
    expect(screen.getByText("14-Day Adherence")).toBeInTheDocument();
  });
});
