import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Mic, Sparkles } from "lucide-react";
import { toast } from "sonner";
import BottomNav from "./BottomNav";
import { useMedications, timeOfDay } from "@/store/MedicationStore";

type ChatMsg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "When is my next dose?",
  "What should I take?",
  "Show my progress",
  "List my medications",
];

const AssistantScreen = () => {
  const navigate = useNavigate();
  const { medications, takenCountToday, totalDosesToday, adherenceRate, isTaken, getNextDose } =
    useMedications();

  const greeting = (() => {
    const next = getNextDose();
    return `Hi! I'm Pulse, your medication assistant.\n\nYou've taken **${takenCountToday}/${totalDosesToday}** doses today.${
      next ? ` Your next dose is **${next.med.name}** at **${next.time}** (in ${next.minutesUntil} min).` : ""
    }\n\nTry asking me about your next dose, your progress, or what to take.`;
  })();

  const [messages, setMessages] = useState<ChatMsg[]>([{ role: "assistant", content: greeting }]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  const respond = (q: string): string => {
    const t = q.toLowerCase();

    if (/next.*(dose|med)|when.*take|when.*next/.test(t)) {
      const next = getNextDose();
      if (!next) return "You don't have any medications scheduled. Add one from the + button!";
      return `Your next dose is **${next.med.name}** (${next.med.dosage}) at **${next.time}** — in ${next.minutesUntil} minutes.`;
    }

    if (/progress|adherence|how am i doing|stats?/.test(t)) {
      return `You're at **${adherenceRate}%** adherence today (${takenCountToday}/${totalDosesToday} doses).${
        adherenceRate >= 80 ? " 🎉 Great job staying on track!" : " Keep going — every dose counts."
      }`;
    }

    if (/what.*(should|do).*take|pending|remaining|left/.test(t)) {
      const pending = medications
        .flatMap((m) => m.schedule.map((time) => ({ med: m, time })))
        .filter(({ med, time }) => !isTaken(med.id, time))
        .sort((a, b) => a.time.localeCompare(b.time));
      if (pending.length === 0) return "You're all caught up for today! 🌟";
      const lines = pending.slice(0, 5).map((p) => `• **${p.med.name}** ${p.med.dosage} at ${p.time}`).join("\n");
      return `You still have **${pending.length}** dose${pending.length === 1 ? "" : "s"} to take:\n\n${lines}`;
    }

    if (/list|all.*med|what.*meds?|my meds?/.test(t)) {
      if (medications.length === 0) return "You have no medications saved. Tap + to add one.";
      const lines = medications
        .map((m) => `• **${m.name}** ${m.dosage} (${m.form}) — ${m.schedule.join(", ") || "as needed"}`)
        .join("\n");
      return `You have **${medications.length}** medication${medications.length === 1 ? "" : "s"}:\n\n${lines}`;
    }

    if (/morning|breakfast/.test(t)) {
      const morning = medications.flatMap((m) => m.schedule.filter((s) => timeOfDay(s) === "morning").map((time) => ({ med: m, time })));
      if (morning.length === 0) return "No morning medications scheduled.";
      return `Morning meds:\n\n${morning.map((p) => `• **${p.med.name}** at ${p.time}`).join("\n")}`;
    }

    if (/add|new med/.test(t)) {
      setTimeout(() => navigate("/add"), 600);
      return "Opening the Add Medication screen…";
    }

    if (/help|what can you/.test(t)) {
      return "I can help with:\n• **Next dose** — when to take what\n• **Progress** — your adherence today\n• **What should I take** — pending doses\n• **List my medications**\n• **Add a medication**";
    }

    return "I'm not sure I caught that. Try asking about your **next dose**, **progress**, or **what you should take**.";
  };

  const send = (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || thinking) return;
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: text }]);
    setThinking(true);
    setTimeout(() => {
      const reply = respond(text);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      setThinking(false);
    }, 500);
  };

  return (
    <div className="relative flex h-full flex-col pt-2">
      <div className="flex items-center justify-between px-5 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{
              background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
              boxShadow: "0 6px 16px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
            }}
          >
            <Sparkles size={20} className="text-white" strokeWidth={2.2} />
          </div>
          <div>
            <p className="text-[17px] font-bold text-foreground leading-none">Pulse Assistant</p>
            <p className="text-[12px] text-foreground/55 mt-1">AI · medication coach</p>
          </div>
        </div>
        <span className="glass flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold text-foreground/70">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
        </span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto no-scrollbar px-4 pb-2">
        <div className="space-y-3 pb-2">
          {messages.map((m, i) => (
            <Bubble key={i} msg={m} />
          ))}
          {thinking && <TypingBubble />}
        </div>

        {messages.length <= 1 && !thinking && (
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="glass rounded-full px-3 py-2 text-[12px] font-medium text-foreground/80 hover:bg-white/40 active:scale-95 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 pb-28 pt-2">
        <div className="glass-strong flex items-center gap-2 px-3 py-2" style={{ borderRadius: 28 }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask about your meds…"
            className="flex-1 bg-transparent px-2 text-[14px] text-foreground placeholder:text-foreground/45 outline-none"
            aria-label="Message"
          />
          <button
            type="button"
            aria-label="Voice input"
            className="glass-soft flex h-9 w-9 items-center justify-center rounded-full text-foreground/70 active:scale-90 transition"
            onClick={() => toast("Voice input coming soon")}
          >
            <Mic size={16} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            aria-label="Send"
            disabled={!input.trim() || thinking}
            onClick={() => send()}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white disabled:opacity-50 active:scale-90 transition"
            style={{
              background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
              boxShadow: "0 6px 14px -4px rgba(74,144,226,0.55)",
            }}
          >
            <Send size={15} strokeWidth={2.4} />
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

const Bubble = ({ msg }: { msg: ChatMsg }) => {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-1 duration-300`}>
      <div
        className={`max-w-[82%] px-3.5 py-2.5 text-[14px] leading-snug whitespace-pre-wrap ${isUser ? "text-white" : "glass text-foreground"}`}
        style={{
          borderRadius: 22,
          ...(isUser
            ? {
                background: "linear-gradient(135deg, #5B9BD5 0%, #4A90E2 60%, #3A7BD5 100%)",
                boxShadow: "0 8px 18px -6px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.35)",
                borderBottomRightRadius: 8,
              }
            : { borderBottomLeftRadius: 8 }),
        }}
      >
        {renderMarkdownLite(msg.content)}
      </div>
    </div>
  );
};

const TypingBubble = () => (
  <div className="flex justify-start">
    <div className="glass flex items-center gap-1.5 px-4 py-3" style={{ borderRadius: 22, borderBottomLeftRadius: 8 }}>
      <Dot delay="0ms" />
      <Dot delay="150ms" />
      <Dot delay="300ms" />
    </div>
  </div>
);

const Dot = ({ delay }: { delay: string }) => (
  <span
    className="h-1.5 w-1.5 rounded-full bg-foreground/50 animate-bounce"
    style={{ animationDelay: delay, animationDuration: "1s" }}
  />
);

function renderMarkdownLite(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold">
          {p.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{p}</span>;
  });
}

export default AssistantScreen;
