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

const LandingScreen = () => {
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

    setUser(profile);
    await new Promise((r) => setTimeout(r, 250));
    navigate("/", { replace: true });
  };

  return (
    <div className="relative min-h-full pb-8 pt-2">
      {/* Header — same pattern as DashboardScreen */}
      <div className="flex items-center justify-between px-6 pt-4">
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
            <p className="text-[13px] text-foreground/60">Welcome to</p>
            <p className="text-[17px] font-semibold text-foreground -mt-0.5">Pulse</p>
          </div>
        </div>
        <span className="glass flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold text-foreground/70">
          <Sparkles size={10} className="text-[#4A90E2]" strokeWidth={2.4} />
          Setup
        </span>
      </div>

      {/* Hero card — same glass-strong + borderRadius: 20 as AdherenceCalendar */}
      <div className="px-5 mt-5">
        <div className="glass-strong p-4" style={{ borderRadius: 20 }}>
          <p className="text-[9px] uppercase tracking-wider font-semibold text-foreground/50">Your health companion</p>
          <p className="text-[15px] font-bold text-foreground -mt-0.5 leading-snug">
            Calm, intelligent care
            <br />
            <span className="bg-gradient-to-r from-[#3A7BD5] via-[#4A90E2] to-[#5B9BD5] bg-clip-text text-transparent">
              in the palm of your hand.
            </span>
          </p>
        </div>
      </div>

      {/* Form — uses glass-strong card identical to dashboard widgets */}
      <form onSubmit={handleSubmit} className="px-5 mt-3">
        <div className="glass-strong p-4 space-y-4" style={{ borderRadius: 20 }}>
          <div className="flex items-center gap-2 -mt-0.5">
            <p className="text-[9px] uppercase tracking-wider font-semibold text-foreground/50">Quick setup</p>
          </div>

          {/* Name field */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-name" className="text-[12px] font-semibold text-foreground/70 pl-0.5 block">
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
              className={`w-full bg-white/40 border px-4 py-3 text-[14px] outline-none transition-all placeholder:text-foreground/40 ${
                errors.name
                  ? "border-red-400/60 ring-1 ring-red-400/40"
                  : "border-white/50 focus:border-[#4A90E2]/50 focus:ring-1 focus:ring-[#3A7BD5]/40"
              }`}
              style={{ borderRadius: 14 }}
              autoComplete="given-name"
              autoFocus
            />
            {errors.name && (
              <p className="text-[11px] text-red-500 font-medium pl-0.5 animate-slide-up opacity-0" style={{ animationDelay: "0ms" }}>
                {errors.name}
              </p>
            )}
          </div>

          {/* Email field */}
          <div className="space-y-1.5">
            <label htmlFor="onboard-email" className="text-[12px] font-semibold text-foreground/70 pl-0.5 block">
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
              className={`w-full bg-white/40 border px-4 py-3 text-[14px] outline-none transition-all placeholder:text-foreground/40 ${
                errors.email
                  ? "border-red-400/60 ring-1 ring-red-400/40"
                  : "border-white/50 focus:border-[#4A90E2]/50 focus:ring-1 focus:ring-[#3A7BD5]/40"
              }`}
              style={{ borderRadius: 14 }}
              autoComplete="email"
            />
            {errors.email && (
              <p className="text-[11px] text-red-500 font-medium pl-0.5 animate-slide-up opacity-0" style={{ animationDelay: "0ms" }}>
                {errors.email}
              </p>
            )}
          </div>
        </div>

        {/* Health condition chips — same px-5 spacing, glass chips like suggestion buttons */}
        <div className="mt-3">
          <div className="glass-strong p-4" style={{ borderRadius: 20 }}>
            <p className="text-[9px] uppercase tracking-wider font-semibold text-foreground/50 mb-2.5">
              Health focus <span className="normal-case tracking-normal text-foreground/35">(optional)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {CONDITIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCondition(condition === c ? "" : c)}
                  className={`px-3 py-2 text-[11px] font-semibold transition-all active:scale-95 ${
                    condition === c
                      ? "text-white"
                      : "glass text-foreground/70 hover:bg-white/40"
                  }`}
                  style={{
                    borderRadius: 14,
                    ...(condition === c
                      ? {
                          background: "linear-gradient(135deg, #5B9BD5 0%, #3A7BD5 100%)",
                          boxShadow: "0 2px 8px -2px rgba(74,144,226,0.5), inset 0 1px 1px rgba(255,255,255,0.4)",
                        }
                      : {}),
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Submit button */}
        <div className="mt-4 px-1">
          <button
            type="submit"
            disabled={!name.trim() || submitting}
            className="w-full text-white text-[14px] font-bold py-3.5 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100 flex items-center justify-center gap-2"
            style={{
              borderRadius: 16,
              background: "linear-gradient(135deg, #5B9BD5, #3A7BD5)",
              boxShadow: "0 8px 20px -4px rgba(74,144,226,0.55), inset 0 1px 1px rgba(255,255,255,0.35)",
            }}
          >
            {submitting ? (
              <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <>
                Get Started
                <ArrowRight size={16} strokeWidth={2.6} />
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-[10px] text-foreground/35 mt-3">
          Your data stays on your device. No sign-up required.
        </p>
      </form>
    </div>
  );
};

export default LandingScreen;
