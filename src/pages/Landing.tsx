import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { HeartPulse, ArrowRight, Sparkles } from "lucide-react";
import { useUser, UserProfile } from "@/store/UserStore";

const CONDITIONS = [
  "Type 2 Diabetes",
  "Hypertension",
  "Asthma",
  "Heart Disease",
  "Other",
  "Prefer not to say",
];

const Landing = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [condition, setCondition] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useUser();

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
      createdAt: new Date().toISOString(),
    };

    // Save to reactive context (also persists to localStorage automatically)
    setUser(profile);

    // Small delay so the user sees the button state change, feels more intentional
    await new Promise((r) => setTimeout(r, 300));

    navigate("/", { replace: true });
  };

  return (
    <main className="min-h-screen w-full flex flex-col justify-center items-center px-5 py-10 md:py-16 relative overflow-hidden">
      {/* Decorative floating orbs */}
      <div
        className="pointer-events-none absolute -top-32 -right-32 h-80 w-80 rounded-full opacity-30 blur-3xl"
        style={{ background: "radial-gradient(circle, #4A90E2 0%, transparent 70%)" }}
      />
      <div
        className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full opacity-20 blur-3xl"
        style={{ background: "radial-gradient(circle, #5B9BD5 0%, transparent 70%)" }}
      />

      <div className="w-full max-w-md animate-slide-up opacity-0" style={{ animationDelay: "80ms" }}>
        {/* Logo / brand mark */}
        <div className="flex justify-center mb-8">
          <div
            className="flex h-16 w-16 items-center justify-center rounded-[1.25rem] animate-slide-up opacity-0"
            style={{
              animationDelay: "0ms",
              background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
              boxShadow: "0 12px 32px -6px rgba(74,144,226,0.6), inset 0 1px 1px rgba(255,255,255,0.4)",
            }}
          >
            <HeartPulse size={28} className="text-white" strokeWidth={2.2} />
          </div>
        </div>

        {/* Hero text */}
        <div className="text-center mb-10 animate-slide-up opacity-0" style={{ animationDelay: "120ms" }}>
          <h1 className="text-4xl md:text-5xl font-extrabold text-foreground tracking-tight leading-[1.1] mb-4">
            Pulse
            <span className="bg-gradient-to-r from-[#3A7BD5] via-[#4A90E2] to-[#5B9BD5] bg-clip-text text-transparent">
              .
            </span>
          </h1>
          <p className="text-[15px] md:text-[17px] text-foreground/65 font-medium leading-relaxed max-w-xs mx-auto">
            Your personal health companion — calm, intelligent care in the palm of your hand.
          </p>
        </div>

        {/* Onboarding card */}
        <form
          onSubmit={handleSubmit}
          className="glass-strong rounded-[1.75rem] p-6 md:p-8 space-y-5 animate-slide-up opacity-0 relative"
          style={{ animationDelay: "200ms" }}
        >
          {/* Subtle glow behind the card */}
          <div className="absolute inset-0 -z-10 rounded-[1.75rem] opacity-40 blur-2xl bg-gradient-to-b from-[#4A90E2]/20 to-transparent pointer-events-none" />

          {/* Section label */}
          <div className="flex items-center gap-2 mb-1">
            <Sparkles size={14} className="text-[#4A90E2]" strokeWidth={2.4} />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground/50">
              Quick Setup
            </span>
          </div>

          {/* Name field */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-name" className="text-[13px] font-semibold text-foreground/75 pl-1 block">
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
              placeholder="Your first name"
              className={`w-full glass-soft px-4 py-3.5 rounded-xl text-[15px] outline-none transition-all placeholder:text-foreground/40 ${
                errors.name
                  ? "ring-2 ring-red-400/60"
                  : "focus:ring-2 focus:ring-[#3A7BD5]/50"
              }`}
              autoComplete="given-name"
              autoFocus
            />
            {errors.name && (
              <p className="text-[11px] text-red-500 font-medium pl-1 animate-slide-up opacity-0" style={{ animationDelay: "0ms" }}>
                {errors.name}
              </p>
            )}
          </div>

          {/* Email field (optional) */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-email" className="text-[13px] font-semibold text-foreground/75 pl-1 block">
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
              className={`w-full glass-soft px-4 py-3.5 rounded-xl text-[15px] outline-none transition-all placeholder:text-foreground/40 ${
                errors.email
                  ? "ring-2 ring-red-400/60"
                  : "focus:ring-2 focus:ring-[#3A7BD5]/50"
              }`}
              autoComplete="email"
            />
            {errors.email && (
              <p className="text-[11px] text-red-500 font-medium pl-1 animate-slide-up opacity-0" style={{ animationDelay: "0ms" }}>
                {errors.email}
              </p>
            )}
          </div>

          {/* Health condition selector (optional) */}
          <div className="space-y-2">
            <label className="text-[13px] font-semibold text-foreground/75 pl-1 block">
              Health focus <span className="text-foreground/40 font-normal">(optional)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCondition(condition === c ? "" : c)}
                  className={`px-3 py-2 rounded-full text-[12px] font-semibold transition-all active:scale-95 ${
                    condition === c
                      ? "text-white shadow-md"
                      : "glass text-foreground/70 hover:bg-white/40"
                  }`}
                  style={
                    condition === c
                      ? {
                          background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
                          boxShadow: "0 4px 14px -3px rgba(74,144,226,0.5)",
                        }
                      : {}
                  }
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={!name.trim() || submitting}
            className="w-full gradient-blue text-white text-[15px] font-bold py-4 rounded-xl active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2.5 hover:brightness-105"
            style={{
              boxShadow: "0 8px 24px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.3)",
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
        </form>

        {/* Footer note */}
        <p className="text-center text-[11px] text-foreground/40 mt-6 animate-slide-up opacity-0" style={{ animationDelay: "350ms" }}>
          Your data stays on your device. No sign-up required.
        </p>
      </div>
    </main>
  );
};

export default Landing;
