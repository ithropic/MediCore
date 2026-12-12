import { GoogleGenerativeAI } from "@google/generative-ai";
import { supabase } from "@/integrations/supabase/client";
import { DoseLog, Medication, buildContextSummary, nextDose } from "./medications";
import { VitalReading, VITAL_META, formatVitalValue } from "./vitals";
import { DailyWellness } from "./vitals";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AIContextInput = {
  medications: Medication[];
  takenToday: DoseLog[];
  adherenceRate: number;
  takenCountToday: number;
  totalDosesToday: number;
  streakDays: number;
  userName?: string;
  condition?: string;
  allergies?: string;
  latestVitals: Partial<Record<keyof typeof VITAL_META, VitalReading>>;
  todayWellness: DailyWellness;
};

const KNOWN_MED_INFO: Record<string, { purpose: string; tips: string; watchFor: string }> = {
  metformin: {
    purpose: "Helps regulate blood sugar levels in Type 2 Diabetes by improving insulin sensitivity and lowering liver glucose production.",
    tips: "Take with or right after a meal to minimize stomach upset. Stay well hydrated.",
    watchFor: "Mild nausea or stomach discomfort early on; seek urgent care for unusual muscle pain, severe fatigue, or trouble breathing.",
  },
  "vitamin d3": {
    purpose: "Supports bone density, calcium absorption, muscle function, and immune health.",
    tips: "Fat-soluble vitamin — absorbs best when taken with your largest meal containing healthy fats.",
    watchFor: "Generally very well tolerated at standard doses; avoid exceeding recommended daily limits without lab testing.",
  },
  atorvastatin: {
    purpose: "A statin that lowers LDL cholesterol and triglycerides to protect long-term cardiovascular health.",
    tips: "Often taken in the evening; avoid large amounts of grapefruit or grapefruit juice.",
    watchFor: "Report unexplained muscle aches, tenderness, weakness, or dark urine to your clinician.",
  },
  lisinopril: {
    purpose: "An ACE inhibitor used to manage high blood pressure and protect heart and kidney function.",
    tips: "Take at the same time daily; rise slowly from sitting to avoid lightheadedness.",
    watchFor: "Persistent dry cough, dizziness, or swelling of lips/face (seek immediate care if swelling occurs).",
  },
  omeprazole: {
    purpose: "A proton pump inhibitor (PPI) that reduces stomach acid for reflux or ulcer healing.",
    tips: "Usually most effective 30–60 minutes before breakfast.",
    watchFor: "Headache or mild digestive changes; discuss long-term use with your doctor.",
  },
};

function buildVitalsText(ctx: AIContextInput): string {
  const parts: string[] = [];
  (Object.keys(VITAL_META) as Array<keyof typeof VITAL_META>).forEach((key) => {
    const r = ctx.latestVitals[key];
    if (r) {
      const evalRes = VITAL_META[key].evaluate(r.value, r.secondaryValue);
      parts.push(`- ${VITAL_META[key].label}: ${formatVitalValue(r)} (${evalRes.status})`);
    }
  });
  parts.push(
    `- Today's steps: ${ctx.todayWellness.steps.toLocaleString()}`,
    `- Sleep: ${ctx.todayWellness.sleepHours} hrs`,
    `- Hydration: ${ctx.todayWellness.waterGlasses} glasses`
  );
  return parts.join("\n");
}

function buildLocalHealthReply(query: string, ctx: AIContextInput): string {
  const q = query.toLowerCase();
  const next = nextDose(ctx.medications, ctx.takenToday);

  // Check if user asks about a specific medication in their list
  const matchedMed = ctx.medications.find((m) => q.includes(m.name.toLowerCase()));
  if (matchedMed) {
    const info = KNOWN_MED_INFO[matchedMed.name.toLowerCase()];
    const lines = [
      `### ${matchedMed.name} (${matchedMed.dosage} · ${matchedMed.form})`,
      `- **Schedule:** ${matchedMed.schedule.length ? matchedMed.schedule.join(", ") : "As needed"} (${matchedMed.frequency ?? "Daily"})`,
      `- **Supply left:** ${matchedMed.remainingPills} ${matchedMed.form}${matchedMed.remainingPills === 1 ? "" : "s"}`,
      matchedMed.instructions ? `- **Instructions:** ${matchedMed.instructions}` : null,
      info ? `\n**What it does:** ${info.purpose}` : null,
      info ? `**Tips:** ${info.tips}` : null,
      info ? `**Watch for:** ${info.watchFor}` : null,
      `\n_Always confirm medication changes or symptoms with your healthcare provider._`,
    ].filter(Boolean);
    return lines.join("\n");
  }

  if (q.includes("next") || q.includes("when") || q.includes("upcoming") || q.includes("schedule")) {
    if (!next) {
      return "You don't have any scheduled daily doses right now. You can add a schedule in **Planner** or **Add Medication**.";
    }
    const hrs = Math.floor(next.minutesUntil / 60);
    const mins = next.minutesUntil % 60;
    const waitStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins} min`;
    return `Your next scheduled dose is **${next.med.name}** (${next.med.dosage}) at **${next.time}**${
      next.tomorrow ? " tomorrow" : ""
    } — in about **${waitStr}**.\n\n${
      next.med.instructions ? `**Reminder:** ${next.med.instructions}` : ""
    }`;
  }

  if (q.includes("progress") || q.includes("adherence") || q.includes("streak") || q.includes("today")) {
    const remaining = Math.max(0, ctx.totalDosesToday - ctx.takenCountToday);
    return [
      `Here's your **MediCore** progress for today:`,
      `- **Today's adherence:** **${ctx.adherenceRate}%** (${ctx.takenCountToday}/${ctx.totalDosesToday} doses taken)`,
      `- **Current streak:** **${ctx.streakDays} day${ctx.streakDays === 1 ? "" : "s"}**`,
      remaining > 0
        ? `- **Remaining today:** ${remaining} dose${remaining === 1 ? "" : "s"}`
        : `- **Status:** All scheduled doses for today are complete!`,
      next ? `- **Next up:** ${next.med.name} at ${next.time}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  }

  if (q.includes("vital") || q.includes("heart") || q.includes("pressure") || q.includes("glucose") || q.includes("sugar") || q.includes("sleep") || q.includes("step")) {
    return [
      `Here are your latest recorded **Vitals & Wellness** metrics:`,
      buildVitalsText(ctx),
      `\nYou can log fresh readings anytime from the **Vitals** dashboard. If a reading falls outside your target range consistently, share your exported MediCore report with your clinician.`,
    ].join("\n\n");
  }

  if (q.includes("refill") || q.includes("supply") || q.includes("low") || q.includes("pill")) {
    const low = ctx.medications.filter((m) => m.remainingPills <= (m.lowStockThreshold ?? 14));
    if (low.length === 0) {
      return "All of your medications currently have healthy pill counts above their refill thresholds.";
    }
    return [
      `These medications are running low and may need a refill soon:`,
      ...low.map((m) => `- **${m.name}** (${m.dosage}): **${m.remainingPills}** remaining`),
      `\nOpen **Planner → Manage Medications** to update your stock after refilling.`,
    ].join("\n");
  }

  if (q.includes("explain") || q.includes("medication") || q.includes("meds") || q.includes("side effect")) {
    if (ctx.medications.length === 0) {
      return "You don't have any medications saved yet. Tap **Add** to build your schedule, and I'll help track and explain them.";
    }
    const items = ctx.medications.map((m) => {
      const known = KNOWN_MED_INFO[m.name.toLowerCase()];
      return `- **${m.name}** (${m.dosage}, ${m.schedule.join(", ") || "as needed"}): ${
        known ? `${known.purpose} _Watch for:_ ${known.watchFor}` : m.instructions || "Follow your prescriber's label directions."
      }`;
    });
    return [
      `Here is a plain-language overview of your active medications:`,
      ...items,
      `\n_Note: For unexpected side effects or interactions, consult your doctor or pharmacist._`,
    ].join("\n");
  }

  // Default helpful summary
  return [
    `I'm **MediCore AI**, your personal health & medication coach.`,
    `- **Today's doses:** ${ctx.takenCountToday}/${ctx.totalDosesToday} taken (**${ctx.adherenceRate}%**)`,
    next ? `- **Next dose:** ${next.med.name} at **${next.time}**` : null,
    `- **Active medications:** ${ctx.medications.map((m) => m.name).join(", ") || "None"}`,
    `\nTry asking me:\n- *"When is my next dose?"*\n- *"Explain my medications"*\n- *"How are my vitals?"*\n- *"Do I need any refills?"*`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateHealthAssistantReply(
  userMessage: string,
  history: ChatMessage[],
  ctx: AIContextInput
): Promise<{ reply: string; source: "edge" | "gemini" | "local" }> {
  const vitalsSummary = buildVitalsText(ctx);
  const contextBlock = buildContextSummary(ctx.medications, ctx.takenToday, new Date(), {
    userName: ctx.userName,
    condition: ctx.condition,
    allergies: ctx.allergies,
    vitalsSummary,
  });

  const contextualPrompt = `You are MediCore AI, a warm, concise, evidence-informed personal health & medication assistant.
Use the live patient context below to personalize your answer. Be clear and structured with short markdown lists when helpful, and include a brief reminder to consult a clinician for medical decisions.

LIVE PATIENT CONTEXT:
${contextBlock}

USER QUESTION:
${userMessage}`;

  // Tier 1: Supabase Edge Function (gemini-chat supports system/history, fallback to ai-assistant)
  if (navigator.onLine) {
    if (supabase) {
      try {
        const { data, error } = await supabase.functions.invoke("gemini-chat", {
          body: {
            message: contextualPrompt,
            history: history.slice(-8),
          },
        });
        if (!error && data?.reply) {
          return { reply: data.reply as string, source: "edge" };
        }
      } catch {
        // fall through to Tier 2
      }

      try {
        const { data, error } = await supabase.functions.invoke("ai-assistant", {
          body: { prompt: contextualPrompt },
        });
        if (!error && data?.reply) {
          return { reply: data.reply as string, source: "edge" };
        }
      } catch {
        // fall through to Tier 2
      }
    }

    // Tier 2: Direct Gemini SDK fallback if VITE_GEMINI_API_KEY is available
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
    if (apiKey && apiKey.trim()) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const result = await model.generateContent(contextualPrompt);
        const text = result.response.text();
        if (text && text.trim()) {
          return { reply: text.trim(), source: "gemini" };
        }
      } catch {
        // fall through to Tier 3 local coach
      }
    }
  }

  // Tier 3: Offline / fallback deterministic health coach using live app state
  return {
    reply: buildLocalHealthReply(userMessage, ctx),
    source: "local",
  };
}
