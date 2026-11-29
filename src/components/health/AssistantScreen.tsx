import { useEffect, useMemo, useRef, useState } from "react";
import { Mic, MicOff, RotateCcw, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { useMedications } from "@/store/MedicationStore";
import { useUser } from "@/store/UserStore";
import { useVitals } from "@/store/VitalsStore";
import { useIsCompact, useIsMobile } from "@/hooks/use-mobile";
import { ChatMessage, generateHealthAssistantReply } from "@/lib/aiAssistant";
import { VITAL_META, VitalType } from "@/lib/vitals";

const CHAT_KEY = "medicore.chat.v1";

const SUGGESTIONS = [
  "When is my next dose?",
  "Explain my medications",
  "How are my vitals?",
  "Do I need any refills?",
];

const AssistantScreen = () => {
  const isCompact = useIsCompact();
  const isMobile = useIsMobile();
  const { settings } = useUser();
  const inPhoneFrame = !isMobile && settings.desktopFrameMode;

  const {
    takenToday,
    takenCountToday,
    totalDosesToday,
    adherenceRate,
    streakDays,
    getNextDose,
    medications,
  } = useMedications();
  const { user } = useUser();
  const { getLatest, todayWellness } = useVitals();

  const buildGreeting = () => {
    const next = getNextDose();
    const medList = medications.length ? medications.map((m) => m.name).join(", ") : "no medications yet";
    const nameGreeting = user?.name ? `Hi ${user.name}! I'm **MediCore AI**` : `Hi! I'm **MediCore AI**`;
    return `${nameGreeting}, your personal health & medication coach.\n\nYou've taken **${takenCountToday}/${totalDosesToday}** doses today (${adherenceRate}%).${
      next ? ` Your next dose is **${next.med.name}** at **${next.time}**.` : ""
    }\n\nActive medications: ${medList}.\n\nAsk me about your schedule, medications, refills, or vitals.`;
  };

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [{ role: "assistant", content: buildGreeting() }];
  });

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [listening, setListening] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-40)));
  }, [messages]);

  useEffect(() => {
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading, streamingText]);

  const latestVitals = useMemo(() => {
    const map: Partial<Record<VitalType, ReturnType<typeof getLatest>>> = {};
    (Object.keys(VITAL_META) as VitalType[]).forEach((t) => {
      const val = getLatest(t);
      if (val) map[t] = val;
    });
    return map;
  }, [getLatest]);

  const streamReply = async (full: string) => {
    setStreamingText("");
    const step = full.length > 450 ? 6 : 3;
    for (let i = step; i <= full.length + step; i += step) {
      setStreamingText(full.slice(0, i));
      await new Promise((r) => setTimeout(r, 12));
    }
    setMessages((prev) => [...prev, { role: "assistant", content: full }]);
    setStreamingText("");
  };

  const send = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const newUserMsg: ChatMessage = { role: "user", content: text };
    const history = messages;

    setInput("");
    setMessages((prev) => [...prev, newUserMsg]);
    setLoading(true);

    try {
      const { reply } = await generateHealthAssistantReply(text, history, {
        medications,
        takenToday,
        adherenceRate,
        takenCountToday,
        totalDosesToday,
        streakDays,
        userName: user?.name,
        condition: user?.condition,
        allergies: user?.allergies,
        latestVitals,
        todayWellness,
      });
      setLoading(false);
      await streamReply(reply);
    } catch (err) {
      console.error(err);
      setLoading(false);
      toast.error("Couldn't generate a response");
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;

    if (!SpeechRec || typeof SpeechRec !== "function") {
      toast("Voice dictation is not supported in this browser");
      return;
    }

    if (listening) return;

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const recognition = new (SpeechRec as any)();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      setListening(true);
      recognition.onresult = (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => {
        const transcript = event.results?.[0]?.[0]?.transcript;
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setListening(false);
      };
      recognition.onerror = () => {
        setListening(false);
        toast.error("Could not capture voice input");
      };
      recognition.onend = () => setListening(false);
      recognition.start();
    } catch {
      setListening(false);
      toast.error("Voice input unavailable");
    }
  };

  const handleResetChat = () => {
    const fresh: ChatMessage[] = [{ role: "assistant", content: buildGreeting() }];
    setMessages(fresh);
    localStorage.setItem(CHAT_KEY, JSON.stringify(fresh));
    toast.success("Started a fresh conversation");
  };

  const containerHeightClass = inPhoneFrame
    ? "h-full"
    : isCompact
    ? "h-[100dvh]"
    : "h-[calc(100dvh-3rem)] max-w-4xl mx-auto";

  return (
    <div className={`relative flex flex-col pt-2 ${containerHeightClass}`}>
      {/* Header */}
      <div className={`flex items-center justify-between pt-2 pb-2.5 ${isCompact ? "px-4" : "px-2"}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
              boxShadow:
                "0 6px 16px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
            }}
          >
            <Sparkles size={18} className="text-white" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <p className="text-[16px] font-bold text-foreground leading-none truncate">MediCore AI</p>
            <p className="text-[11px] text-foreground/55 mt-1 truncate">
              Medication & vitals coach
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="glass flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold text-foreground/75">
            <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? "bg-emerald-500" : "bg-amber-500"}`} />
            {isOnline ? "Online" : "Offline"}
          </span>
          <button
            onClick={handleResetChat}
            title="New conversation"
            aria-label="Reset chat"
            className="glass flex h-8 w-8 items-center justify-center rounded-full text-foreground/70 hover:bg-white/50 active:scale-95 transition"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className={`flex-1 min-h-0 overflow-y-auto no-scrollbar pb-2 ${isCompact ? "px-4" : "px-2"}`}>
        <div className="space-y-3 pb-2">
          {messages.map((m, i) => (
            <Bubble key={i} msg={m} isCompact={isCompact} />
          ))}
          {streamingText && <Bubble msg={{ role: "assistant", content: streamingText }} isCompact={isCompact} />}
          {loading && <TypingBubble />}
        </div>

        {messages.length <= 1 && !loading && !streamingText && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                className="glass rounded-full px-3 py-1.5 text-[11.5px] font-medium text-foreground/80 hover:bg-white/50 active:scale-95 transition"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className={`pt-2 ${isCompact ? "px-4 pb-20" : "px-2 pb-2"}`}>
        <div className="glass-strong flex items-center gap-1.5 px-3 py-1.5" style={{ borderRadius: 28 }}>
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
            placeholder={
              listening
                ? "Listening…"
                : loading
                ? "Thinking…"
                : "Ask about meds or vitals…"
            }
            className="flex-1 min-w-0 bg-transparent px-1.5 text-[13.5px] text-foreground placeholder:text-foreground/45 outline-none disabled:opacity-60"
            aria-label="Message"
          />
          <button
            type="button"
            aria-label="Voice input"
            onClick={handleVoiceInput}
            className={`flex h-8 w-8 items-center justify-center rounded-full active:scale-90 transition flex-shrink-0 ${
              listening
                ? "bg-rose-500 text-white animate-pulse"
                : "glass-soft text-foreground/70 hover:bg-white/40"
            }`}
          >
            {listening ? <MicOff size={15} strokeWidth={2.2} /> : <Mic size={15} strokeWidth={2.2} />}
          </button>
          <button
            type="button"
            aria-label="Send"
            disabled={!input.trim() || loading}
            onClick={() => send()}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white disabled:opacity-50 active:scale-90 transition flex-shrink-0"
            style={{
              background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
              boxShadow: "0 6px 14px -4px rgba(74,144,226,0.55)",
            }}
          >
            <Send size={14} strokeWidth={2.4} />
          </button>
        </div>
        {!isCompact && (
          <p className="text-center text-[10.5px] text-foreground/45 mt-1.5">
            For informational guidance only — always consult a healthcare professional for medical decisions.
          </p>
        )}
      </div>
    </div>
  );
};

const Bubble = ({ msg, isCompact }: { msg: ChatMessage; isCompact: boolean }) => {
  const isUser = msg.role === "user";
  return (
    <div
      className={`flex ${isUser ? "justify-end" : "justify-start"} animate-in fade-in slide-in-from-bottom-1 duration-200`}
    >
      <div
        className={`${isCompact ? "max-w-[86%]" : "max-w-[75%]"} px-3.5 py-2.5 text-[13.5px] leading-snug ${
          isUser ? "text-white" : "glass text-foreground"
        }`}
        style={{
          borderRadius: 20,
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
          <div className="prose prose-sm max-w-none prose-p:my-1 prose-strong:font-semibold prose-ul:my-1 prose-ol:my-1 prose-headings:my-1.5">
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
      style={{ borderRadius: 20, borderBottomLeftRadius: 8 }}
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
