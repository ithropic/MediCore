import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, ArrowRight, CalendarDays, HeartPulse, ShieldCheck, Sparkles } from "lucide-react";
import { useUser, UserProfile, DEFAULT_GOALS } from "@/store/UserStore";
import { useIsCompact } from "@/hooks/use-mobile";

const CONDITIONS = [
  "Type 2 Diabetes",
  "Hypertension",
  "Asthma",
  "Heart Disease",
  "General Wellness",
  "Other",
];

const HIGHLIGHTS = [
  {
    icon: Activity,
    title: "Live Vitals",
    description: "Track heart rate, blood pressure, glucose, SpO2, sleep, and daily steps.",
  },
  {
    icon: CalendarDays,
    title: "Smart Planner",
    description: "Stay on schedule with daily & weekly reminders and low-supply alerts.",
  },
  {
    icon: Sparkles,
    title: "MediCore AI",
    description: "Ask personalized questions about your medications and wellness trends.",
  },
];

const LandingScreen = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [condition, setCondition] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useUser();
  const isCompact = useIsCompact();

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Name is required";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      e.email = "Enter a valid email";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);

    const profile: UserProfile = {
      name: name.trim(),
      email: email.trim(),
      condition,
      goals: DEFAULT_GOALS,
      createdAt: new Date().toISOString(),
    };

    setUser(profile);
    await new Promise((r) => setTimeout(r, 200));
    navigate("/", { replace: true });
  };

  const headerBlock = (
    <div className="flex items-center justify-between pt-2">
      <div className="flex items-center gap-3">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{
            background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
            boxShadow: "0 6px 16px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.4)",
          }}
        >
          <HeartPulse size={22} className="text-white" strokeWidth={2.2} />
        </div>
        <div className="text-left">
          <p className="text-[12px] text-foreground/60">Welcome to</p>
          <p className="text-[19px] font-bold text-foreground -mt-0.5">MediCore</p>
        </div>
      </div>
      <span className="glass flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-foreground/75">
        <Sparkles size={11} className="text-[#4A90E2]" strokeWidth={2.4} />
        Setup
      </span>
    </div>
  );

  const heroBlock = (
    <div className={`glass-strong ${isCompact ? "mt-5 p-5" : "p-7"}`} style={{ borderRadius: 24 }}>
      <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground/50">
        Your Personal Health Companion
      </p>
      <h1 className="text-[22px] md:text-[34px] font-bold text-foreground mt-1.5 leading-snug">
        Calm, intelligent care
        <br />
        <span className="bg-gradient-to-r from-[#3A7BD5] via-[#4A90E2] to-[#5B9BD5] bg-clip-text text-transparent">
          across web & mobile.
        </span>
      </h1>
      <p className="text-[12.5px] md:text-[14.5px] text-foreground/65 mt-2.5 leading-relaxed">
        Track daily vitals, stay on top of medication schedules, and get personalized AI insights.
      </p>
    </div>
  );

  const formBlock = (
    <form onSubmit={handleSubmit} className={isCompact ? "mt-4 space-y-3.5" : "space-y-4"}>
      <div className="glass-strong p-5 space-y-4" style={{ borderRadius: 24 }}>
        <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground/50">
          Quick Profile
        </p>

        <div className="space-y-1.5">
          <label htmlFor="onboard-name" className="text-[12.5px] font-semibold text-foreground/75 pl-0.5 block">
            What should we call you?
          </label>
          <input
            id="onboard-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
            }}
            placeholder="Your name"
            className={`w-full bg-white/50 border px-4 py-3 text-[14px] outline-none transition-all placeholder:text-foreground/40 ${
              errors.name
                ? "border-red-400/60 ring-1 ring-red-400/40"
                : "border-white/60 focus:border-[#4A90E2]/60 focus:ring-2 focus:ring-[#3A7BD5]/30"
            }`}
            style={{ borderRadius: 14 }}
            autoComplete="given-name"
            autoFocus
          />
          {errors.name && <p className="text-[11px] text-red-500 font-medium pl-0.5">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="onboard-email" className="text-[12.5px] font-semibold text-foreground/75 pl-0.5 block">
            Email <span className="text-foreground/40 font-normal">(optional)</span>
          </label>
          <input
            id="onboard-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
            }}
            placeholder="you@example.com"
            className={`w-full bg-white/50 border px-4 py-3 text-[14px] outline-none transition-all placeholder:text-foreground/40 ${
              errors.email
                ? "border-red-400/60 ring-1 ring-red-400/40"
                : "border-white/60 focus:border-[#4A90E2]/60 focus:ring-2 focus:ring-[#3A7BD5]/30"
            }`}
            style={{ borderRadius: 14 }}
            autoComplete="email"
          />
          {errors.email && <p className="text-[11px] text-red-500 font-medium pl-0.5">{errors.email}</p>}
        </div>
      </div>

      {/* Health condition chips */}
      <div className="glass-strong p-5" style={{ borderRadius: 24 }}>
        <p className="text-[10px] uppercase tracking-wider font-semibold text-foreground/50 mb-3">
          Health focus <span className="normal-case tracking-normal text-foreground/40">(optional)</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {CONDITIONS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCondition(condition === c ? "" : c)}
              className={`px-3.5 py-2 text-[12px] font-semibold transition-all active:scale-95 ${
                condition === c ? "text-white" : "glass text-foreground/75 hover:bg-white/50"
              }`}
              style={{
                borderRadius: 14,
                ...(condition === c
                  ? {
                      background: "linear-gradient(135deg, #5B9BD5 0%, #3A7BD5 100%)",
                      boxShadow: "0 4px 12px -2px rgba(74,144,226,0.5), inset 0 1px 1px rgba(255,255,255,0.4)",
                    }
                  : {}),
              }}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        disabled={!name.trim() || submitting}
        className="w-full text-white text-[15px] font-bold py-4 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
        style={{
          borderRadius: 18,
          background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
          boxShadow: "0 10px 24px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.35)",
        }}
      >
        {submitting ? (
          <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
        ) : (
          <>
            Get Started
            <ArrowRight size={17} strokeWidth={2.6} />
          </>
        )}
      </button>

      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-foreground/55 pt-1">
        <ShieldCheck size={13} className="text-[#3A7BD5]" />
        Private by design — your health data stays on your device.
      </p>
    </form>
  );

  if (isCompact) {
    return (
      <div className="relative min-h-full pb-10 pt-4 px-5 max-w-lg mx-auto">
        {headerBlock}
        {heroBlock}
        {formBlock}
      </div>
    );
  }

  return (
    <div className="relative w-full grid grid-cols-12 gap-8 items-center">
      <div className="col-span-7 space-y-5">
        {headerBlock}
        {heroBlock}
        <div className="grid grid-cols-3 gap-3.5">
          {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <div key={title} className="glass p-4 space-y-2" style={{ borderRadius: 22 }}>
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                style={{
                  background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                  boxShadow: "0 4px 12px -2px rgba(74,144,226,0.45)",
                }}
              >
                <Icon size={17} strokeWidth={2.2} />
              </div>
              <p className="text-[13.5px] font-bold text-foreground">{title}</p>
              <p className="text-[11.5px] text-foreground/65 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="col-span-5">{formBlock}</div>
    </div>
  );
};

export default LandingScreen;
