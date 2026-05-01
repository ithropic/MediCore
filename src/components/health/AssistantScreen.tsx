import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Send, Mic, Sparkles, Plus, Bell, Check } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import BottomNav from "./BottomNav";
import { MEDICATIONS, TODAYS_TAKEN, buildContextSummary, nextDose } from "@/lib/medications";

type ChatMsg = {
  role: "user" | "assistant";
  content: string;
  actions?: SmartAction[];
};

type SmartAction =
  | { type: "mark_as_taken"; medication_name: string; time?: string }
  | { type: "schedule_reminder"; medication_name: string; minutes_from_now: number }
  | { type: "open_add_medication"; medication_name?: string };

const SUGGESTIONS = [
  "When is my next dose?",
  "Did I take my morning meds?",
  "Explain my medications",
  "Can I take Omega-3 with Atorvastatin?",
];

const greeting = (() => {
  const next = nextDose();
  const taken = TODAYS_TAKEN.length;
  return `Hi Rayen! I'm Pulse, your medication assistant.\n\nYou've taken **${taken}** dose${taken === 1 ? "" : "s"} today.${
    next ? ` Your next dose is **${next.med.name}** at **${next.time}** (in ${next.minutesUntil} min).` : ""
  }\n\nAsk me anything about your meds.`;
})();

const AssistantScreen = () => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "assistant", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isStreaming]);

  const runAction = (a: SmartAction) => {
    if (a.type === "mark_as_taken") {
      toast({
        title: "Marked as taken",
        description: `${a.medication_name}${a.time ? ` (${a.time})` : ""} ✓`,
      });
    } else if (a.type === "schedule_reminder") {
      toast({
        title: "Reminder set",
        description: `We'll remind you about ${a.medication_name} in ${a.minutes_from_now} min.`,
      });
    } else if (a.type === "open_add_medication") {
      navigate("/add");
    }
  };

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || isStreaming) return;
    setInput("");
    const userMsg: ChatMsg = { role: "user", content: text };
    const history = [...messages, userMsg];
    setMessages(history);
    setIsStreaming(true);

    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    let acc = "";
    const collectedActions: SmartAction[] = [];
    const toolBufs: Record<number, { name: string; args: string }> = {};

    const updateLast = (patch: Partial<ChatMsg>) =>
      setMessages((prev) => {
        const copy = [...prev];
        copy[copy.length - 1] = { ...copy[copy.length - 1], ...patch };
        return copy;
      });

    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`;
      const resp = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
          context: buildContextSummary(),
        }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          toast({ title: "Slow down", description: "Too many requests. Please wait a moment." });
        } else if (resp.status === 402) {
          toast({ title: "Out of credits", description: "Please add AI credits to keep chatting." });
        } else {
          toast({ title: "Assistant error", description: "Something went wrong." });
        }
        updateLast({ content: "Sorry, I couldn't reach the assistant just now." });
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let done = false;

      while (!done) {
        const { value, done: d } = await reader.read();
        if (d) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const json = line.slice(6).trim();
          if (json === "[DONE]") {
            done = true;
            break;
          }
          try {
            const parsed = JSON.parse(json);
            const delta = parsed.choices?.[0]?.delta;
            if (!delta) continue;
            if (delta.content) {
              acc += delta.content;
              updateLast({ content: acc });
            }
            if (delta.tool_calls) {
              for (const tc of delta.tool_calls) {
                const idx = tc.index ?? 0;
                if (!toolBufs[idx]) toolBufs[idx] = { name: "", args: "" };
                if (tc.function?.name) toolBufs[idx].name = tc.function.name;
                if (tc.function?.arguments) toolBufs[idx].args += tc.function.arguments;
              }
            }
          } catch {
            buffer = line + "\n" + buffer;
            break;
          }
        }
      }

      Object.values(toolBufs).forEach((tb) => {
        try {
          const args = tb.args ? JSON.parse(tb.args) : {};
          if (tb.name === "mark_as_taken" && args.medication_name) {
            collectedActions.push({ type: "mark_as_taken", medication_name: args.medication_name, time: args.time });
          } else if (tb.name === "schedule_reminder" && args.medication_name && args.minutes_from_now) {
            collectedActions.push({
              type: "schedule_reminder",
              medication_name: args.medication_name,
              minutes_from_now: Number(args.minutes_from_now),
            });
          } else if (tb.name === "open_add_medication") {
            collectedActions.push({ type: "open_add_medication", medication_name: args.medication_name });
          }
        } catch (e) {
          console.error("tool args parse failed", tb, e);
        }
      });

      if (!acc && collectedActions.length === 0) {
        updateLast({ content: "I'm not sure how to help with that — could you rephrase?" });
      } else if (!acc && collectedActions.length > 0) {
        updateLast({ content: "Done." });
      }
      if (collectedActions.length) updateLast({ actions: collectedActions });
    } catch (e) {
      console.error(e);
      updateLast({ content: "Sorry, I had trouble responding. Please try again." });
    } finally {
      setIsStreaming(false);
    }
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
            <Bubble key={i} msg={m} onAction={runAction} />
          ))}
          {isStreaming && messages[messages.length - 1]?.content === "" && <TypingBubble />}
        </div>

        {messages.length <= 1 && !isStreaming && (
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="glass rounded-full px-3 py-2 text-[12px] font-medium text-foreground/80 hover:bg-white/40 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="px-4 pb-28 pt-2">
        <div
          className="glass-strong flex items-center gap-2 px-3 py-2"
          style={{ borderRadius: 28 }}
        >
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
            className="glass-soft flex h-9 w-9 items-center justify-center rounded-full text-foreground/70"
            onClick={() => toast({ title: "Voice input", description: "Coming soon." })}
          >
            <Mic size={16} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            aria-label="Send"
            disabled={!input.trim() || isStreaming}
            onClick={() => send()}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white disabled:opacity-50"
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

const Bubble = ({ msg, onAction }: { msg: ChatMsg; onAction: (a: SmartAction) => void }) => {
  const isUser = msg.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-1 duration-300`}>
      <div className={`max-w-[82%] ${isUser ? "items-end" : "items-start"} flex flex-col gap-2`}>
        <div
          className={`px-3.5 py-2.5 text-[14px] leading-snug whitespace-pre-wrap ${isUser ? "text-white" : "glass text-foreground"}`}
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
        {msg.actions?.map((a, idx) => (
          <ActionChip key={idx} action={a} onClick={() => onAction(a)} />
        ))}
      </div>
    </div>
  );
};

const ActionChip = ({ action, onClick }: { action: SmartAction; onClick: () => void }) => {
  let label = "Run action";
  let Icon = Sparkles;
  if (action.type === "mark_as_taken") {
    label = `Mark ${action.medication_name} as taken`;
    Icon = Check;
  } else if (action.type === "schedule_reminder") {
    label = `Remind me in ${action.minutes_from_now} min`;
    Icon = Bell;
  } else if (action.type === "open_add_medication") {
    label = `Add ${action.medication_name ?? "medication"}`;
    Icon = Plus;
  }
  return (
    <button
      onClick={onClick}
      className="glass-strong flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-white/55 transition"
    >
      <span
        className="flex h-5 w-5 items-center justify-center rounded-full text-white"
        style={{ background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)" }}
      >
        <Icon size={12} strokeWidth={2.6} />
      </span>
      {label}
    </button>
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
