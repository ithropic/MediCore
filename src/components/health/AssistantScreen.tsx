import { useEffect, useRef, useState } from "react";
import { Send, Mic, Sparkles } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import BottomNav from "./BottomNav";
import { useMedications } from "@/store/MedicationStore";
import { useUser } from "@/store/UserStore";
import { supabase } from "@/integrations/supabase/client";

type Message = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = [
  "When is my next dose?",
  "Explain my medications",
  "Show my progress",
  "Any side effects to watch for?",
];

const AssistantScreen = () => {
  const { takenCountToday, totalDosesToday, getNextDose, medications } = useMedications();
  const { user } = useUser();

  const greeting = (() => {
    const next = getNextDose();
    const medList = medications.length
      ? medications.map((m) => m.name).join(", ")
      : "no medications yet";
    const nameGreeting = user?.name ? `Hi ${user.name}! I'm **Pulse**` : `Hi! I'm **Pulse**`;
    return `${nameGreeting}, your medication assistant.\n\nYou've taken **${takenCountToday}/${totalDosesToday}** doses today.${
      next ? ` Your next dose is **${next.med.name}** at **${next.time}**.` : ""
    }\n\nCurrent meds: ${medList}.\n\nAsk me anything about your treatment.`;
  })();

  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, streamingText]);

  const streamReply = async (full: string) => {
    setStreamingText("");
    for (let i = 1; i <= full.length; i++) {
      setStreamingText(full.slice(0, i));
      // small delay; faster for long replies
      await new Promise((r) => setTimeout(r, full.length > 400 ? 6 : 14));
    }
    setMessages((prev) => [...prev, { role: "assistant", content: full }]);
    setStreamingText("");
  };

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const newUserMsg: Message = { role: "user", content: text };
    const history = messages; // current history (excluding new message)

    setInput("");
    setMessages((prev) => [...prev, newUserMsg]);
    setLoading(true);

    try {
      // 1. Changed "gemini-chat" to "ai-assistant"
      // 2. Changed "message" to "prompt" so the backend understands it
      const { data, error } = await supabase.functions.invoke("ai-assistant", {
        body: { prompt: text },
      });

      if (error) throw error;
      const reply: string = data?.reply ?? "I didn't catch that. Could you rephrase?";
      setLoading(false);
      await streamReply(reply);
    } catch (err) {
      console.error(err);
      setLoading(false);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't reach the AI service. Please try again." },
      ]);
      toast.error("Failed to get a response");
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
              boxShadow:
                "0 6px 16px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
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
          {streamingText && <Bubble msg={{ role: "assistant", content: streamingText }} />}
          {loading && <TypingBubble />}
        </div>

        {messages.length <= 1 && !loading && !streamingText && (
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
            disabled={loading}
            placeholder={loading ? "Pulse is typing…" : "Ask about your meds…"}
            className="flex-1 bg-transparent px-2 text-[14px] text-foreground placeholder:text-foreground/45 outline-none disabled:opacity-60"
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
            disabled={!input.trim() || loading}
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

const Bubble = ({ msg }: { msg: Message }) => {
  const isUser = msg.role === "user";
  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-1 duration-300`}
    >
      <div
        className={`max-w-[82%] px-3.5 py-2.5 text-[14px] leading-snug ${
          isUser ? "text-white" : "glass text-foreground"
        }`}
        style={{
          borderRadius: 22,
          ...(isUser
            ? {
                background: "linear-gradient(135deg, #5B9BD5 0%, #4A90E2 60%, #3A7BD5 100%)",
                boxShadow:
                  "0 8px 18px -6px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.35)",
                borderBottomRightRadius: 8,
              }
            : { borderBottomLeftRadius: 8 }),
        }}
      >
        {isUser ? (
          <span className="whitespace-pre-wrap">{msg.content}</span>
        ) : (
          <div className="prose prose-sm max-w-none prose-p:my-1 prose-strong:font-semibold prose-ul:my-1 prose-ol:my-1">
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
};

const TypingBubble = () => (
  <div className="flex justify-start">
    <div
      className="glass flex items-center gap-1.5 px-4 py-3"
      style={{ borderRadius: 22, borderBottomLeftRadius: 8 }}
    >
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

export default AssistantScreen;
