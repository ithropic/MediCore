import { DoseLog, Medication, formatDateKey, isScheduledOnDate } from "./medications";
import { AppSettings } from "@/store/UserStore";

export type HealthAlert = {
  id: string;
  kind: "overdue" | "upcoming" | "low_stock";
  title: string;
  description: string;
  medicationId: string;
  time?: string;
  actionRoute: string;
};

export function canUseBrowserNotifications(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!canUseBrowserNotifications()) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (!canUseBrowserNotifications()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendLocalNotification(title: string, body: string, tag?: string): boolean {
  if (!canUseBrowserNotifications() || Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      tag,
      icon: "/favicon.ico",
    });
    return true;
  } catch {
    return false;
  }
}

export function getActiveAlerts(
  medications: Medication[],
  takenToday: DoseLog[],
  settings: AppSettings,
  now: Date = new Date()
): HealthAlert[] {
  const alerts: HealthAlert[] = [];
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const lead = settings.reminderLeadMinutes ?? 10;

  for (const med of medications) {
    if (isScheduledOnDate(med, now)) {
      for (const time of med.schedule) {
        const isDone = takenToday.some((l) => l.medicationId === med.id && l.time === time);
        if (isDone) continue;

        const [h, m] = time.split(":").map(Number);
        if (Number.isNaN(h) || Number.isNaN(m)) continue;
        const doseMins = h * 60 + m;
        const diff = doseMins - minutesNow;

        if (diff < -15) {
          alerts.push({
            id: `overdue_${med.id}_${time}_${formatDateKey(now)}`,
            kind: "overdue",
            title: `${med.name} dose overdue`,
            description: `${med.dosage} was scheduled for ${time}.`,
            medicationId: med.id,
            time,
            actionRoute: "/planner",
          });
        } else if (diff >= -15 && diff <= Math.max(30, lead)) {
          alerts.push({
            id: `upcoming_${med.id}_${time}_${formatDateKey(now)}`,
            kind: "upcoming",
            title: `${med.name} due ${diff <= 0 ? "now" : `in ${diff} min`}`,
            description: `${med.dosage} · ${time}${med.instructions ? ` — ${med.instructions}` : ""}`,
            medicationId: med.id,
            time,
            actionRoute: "/planner",
          });
        }
      }
    }

    const threshold = med.lowStockThreshold ?? settings.lowStockThreshold ?? 14;
    if (med.remainingPills <= threshold) {
      alerts.push({
        id: `stock_${med.id}`,
        kind: "low_stock",
        title: `Low supply: ${med.name}`,
        description:
          med.remainingPills === 0
            ? "Out of pills — refill needed."
            : `Only ${med.remainingPills} ${med.form}${med.remainingPills === 1 ? "" : "s"} remaining.`,
        medicationId: med.id,
        actionRoute: "/planner",
      });
    }
  }

  return alerts;
}
