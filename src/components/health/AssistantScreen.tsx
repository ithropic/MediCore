import { useEffect, useMemo, useRef, useState } from "react";
import { Activity, Mic, MicOff, Pill, RotateCcw, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { useMedications } from "@/store/MedicationStore";
import { useUser } from "@/store/UserStore";
import { useVitals } from "@/store/VitalsStore";
import { useIsCompact, useIsMobile } from "@/hooks/use-mobile";
import { ChatMessage, generateHealthAssistantReply } from "@/lib/aiAssistant";
import { VITAL_META, VitalType, formatVitalValue } from "@/lib/vitals";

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
    : "h-[calc(100dvh-3rem)] w-full";

  const nextDose = getNextDose();

  const headerBar = (
    <div
      className={`flex items-center justify-between ${
        isCompact ? "pt-2 pb-2.5 px-4" : "p-5 border-b border-white/45"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`flex ${isCompact ? "h-10 w-10" : "h-11 w-11"} items-center justify-center rounded-2xl flex-shrink-0`}
          style={{
            background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
            boxShadow:
              "0 6px 16px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
          }}
        >
          <Sparkles size={isCompact ? 18 : 20} className="text-white" strokeWidth={2.2} />
        </div>
        <div className="min-w-0">
          <p className={`${isCompact ? "text-[16px]" : "text-[18px]"} font-bold text-foreground leading-none truncate`}>
            MediCore AI
          </p>
          <p className={`${isCompact ? "text-[11px]" : "text-[12.5px]"} text-foreground/60 mt-1 truncate`}>
            Medication & vitals coach
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span
          className={`glass flex items-center gap-1.5 rounded-full ${
            isCompact ? "px-2.5 py-1 text-[10.5px]" : "px-3 py-1.5 text-[12px]"
          } font-semibold text-foreground/80`}
        >
          <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-emerald-500" : "bg-amber-500"}`} />
          {isOnline ? "Online" : "Offline"}
        </span>
        <button
          onClick={handleResetChat}
          title="New conversation"
          aria-label="Reset chat"
          className={`glass flex ${
            isCompact ? "h-8 w-8" : "h-9 w-9"
          } items-center justify-center rounded-full text-foreground/75 hover:bg-white/60 active:scale-95 transition`}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );

  const messagesArea = (
    <div
      ref={scrollRef}
      className={`flex-1 min-h-0 overflow-y-auto no-scrollbar ${isCompact ? "px-4 pb-2" : "p-5"}`}
    >
      <div className="space-y-3.5 pb-2">
        {messages.map((m, i) => (
          <Bubble key={i} msg={m} isCompact={isCompact} />
        ))}
        {streamingText && <Bubble msg={{ role: "assistant", content: streamingText }} isCompact={isCompact} />}
        {loading && <TypingBubble />}
      </div>

      {messages.length <= 1 && !loading && !streamingText && isCompact && (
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
  );

  const inputArea = (
    <div className={isCompact ? "pt-2 px-4 pb-20" : "p-4 border-t border-white/45 bg-white/15"}>
      <div
        className={`${isCompact ? "glass-strong px-3 py-1.5" : "bg-white/75 border border-white/80 px-4 py-2"} flex items-center gap-2`}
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
          disabled={loading}
          placeholder={
            listening
              ? "Listening…"
              : loading
              ? "Thinking…"
              : "Ask about your medications, schedule, or vitals…"
          }
          className={`flex-1 min-w-0 bg-transparent px-1.5 ${
            isCompact ? "text-[13.5px]" : "text-[14.5px]"
          } text-foreground placeholder:text-foreground/45 outline-none disabled:opacity-60`}
          aria-label="Message"
        />
        <button
          type="button"
          aria-label="Voice input"
          onClick={handleVoiceInput}
          className={`flex ${
            isCompact ? "h-8 w-8" : "h-10 w-10"
          } items-center justify-center rounded-full active:scale-90 transition flex-shrink-0 ${
            listening
              ? "bg-rose-500 text-white animate-pulse"
              : "glass-soft text-foreground/75 hover:bg-white/60"
          }`}
        >
          {listening ? <MicOff size={16} strokeWidth={2.2} /> : <Mic size={16} strokeWidth={2.2} />}
        </button>
        <button
          type="button"
          aria-label="Send"
          disabled={!input.trim() || loading}
          onClick={() => send()}
          className={`flex ${
            isCompact ? "h-8 w-8" : "h-10 w-10"
          } items-center justify-center rounded-full text-white disabled:opacity-55 active:scale-90 transition flex-shrink-0`}
          style={{
            background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
            boxShadow: "0 6px 14px -4px rgba(74,144,226,0.55)",
          }}
        >
          <Send size={15} strokeWidth={2.4} />
        </button>
      </div>
      {!isCompact && (
        <p className="text-center text-[11.5px] text-foreground/55 mt-2">
          For informational guidance only — always consult a healthcare professional for medical decisions.
        </p>
      )}
    </div>
  );

  if (isCompact) {
    return (
      <div className={`relative flex flex-col pt-2 ${containerHeightClass}`}>
        {headerBar}
        {messagesArea}
        {inputArea}
      </div>
    );
  }

  return (
    <div className={`relative w-full grid grid-cols-12 gap-5 lg:gap-6 ${containerHeightClass}`}>
      <div className="col-span-8 glass-strong flex flex-col overflow-hidden h-full" style={{ borderRadius: 26 }}>
        {headerBar}
        {messagesArea}
        {inputArea}
      </div>

      <div className="col-span-4 flex flex-col gap-4 h-full overflow-y-auto no-scrollbar">
        <div className="glass-strong p-5 space-y-3.5" style={{ borderRadius: 24 }}>
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-[#3A7BD5]" />
            <p className="text-[12px] uppercase tracking-wider font-semibold text-foreground/60">
              Live Health Context
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="glass p-3 rounded-2xl">
              <p className="text-[11px] text-foreground/60 font-medium">Today's adherence</p>
              <p className="text-[20px] font-bold text-foreground mt-0.5">{adherenceRate}%</p>
              <p className="text-[11px] text-foreground/55">
                {takenCountToday}/{totalDosesToday} doses
              </p>
            </div>
            <div className="glass p-3 rounded-2xl">
              <p className="text-[11px] text-foreground/60 font-medium">Next dose</p>
              <p className="text-[15px] font-bold text-foreground mt-1 truncate">
                {nextDose ? nextDose.med.name : "None"}
              </p>
              <p className="text-[11px] text-foreground/55">
                {nextDose ? `${nextDose.time}${nextDose.tomorrow ? " tomorrow" : ""}` : "All clear"}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11.5px] font-semibold text-foreground/65">Latest Vitals</p>
            <div className="grid grid-cols-2 gap-2">
              {(["heart_rate", "blood_pressure", "glucose", "spo2"] as VitalType[]).map((t) => {
                const reading = latestVitals[t];
                return (
                  <div key={t} className="glass px-3 py-2 rounded-xl">
                    <p className="text-[10.5px] text-foreground/55">{VITAL_META[t].shortLabel}</p>
                    <p className="text-[13.5px] font-bold text-foreground">
                      {reading ? formatVitalValue(reading) : "—"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11.5px] font-semibold text-foreground/65 flex items-center gap-1.5">
              <Pill size={13} className="text-[#3A7BD5]" /> Active Medications ({medications.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {medications.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => send(`Tell me about ${m.name}`)}
                  className="glass rounded-full px-3 py-1 text-[12px] font-semibold text-foreground/80 hover:bg-white/60 transition"
                >
                  {m.name} · {m.dosage}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-strong p-5 space-y-2.5 flex-1" style={{ borderRadius: 24 }}>
          <p className="text-[12px] uppercase tracking-wider font-semibold text-foreground/60">
            Suggested Prompts
          </p>
          <div className="space-y-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                disabled={loading}
                className="w-full text-left glass rounded-2xl px-4 py-3 text-[13.5px] font-semibold text-foreground/85 hover:bg-white/60 active:scale-[0.99] transition disabled:opacity-50"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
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
        className={`${isCompact ? "max-w-[86%] px-3.5 py-2.5 text-[13.5px]" : "max-w-[78%] px-4 py-3 text-[14.5px]"} leading-relaxed ${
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
