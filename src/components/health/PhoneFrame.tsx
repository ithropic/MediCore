import { ReactNode, useEffect, useState } from "react";

interface PhoneFrameProps {
  children: ReactNode;
  overlay?: ReactNode;
  label?: string;
}

const PHONE_WIDTH = 390;
const PHONE_HEIGHT = 844;

function computeScale(): number {
  if (typeof window === "undefined") return 1;
  const availH = window.innerHeight - 104; // leave space for top bar + outer padding + bezel border
  const availW = window.innerWidth - 48;
  const s = Math.min(1, availH / PHONE_HEIGHT, availW / PHONE_WIDTH);
  return Math.max(0.55, Number(s.toFixed(3)));
}

const PhoneFrame = ({ children, overlay, label }: PhoneFrameProps) => {
  const [scale, setScale] = useState<number>(() => computeScale());

  useEffect(() => {
    const onResize = () => setScale(computeScale());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className="relative flex-shrink-0"
        style={{
          width: Math.round(PHONE_WIDTH * scale),
          height: Math.round(PHONE_HEIGHT * scale),
        }}
      >
        <div
          className="phone-frame relative overflow-hidden bg-background flex flex-col"
          style={{
            width: PHONE_WIDTH,
            height: PHONE_HEIGHT,
            borderRadius: 56,
            background: "var(--gradient-bg)",
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {/* Ambient lighting orbs */}
          <div
            className="pointer-events-none absolute -top-32 -left-20 h-80 w-80 rounded-full opacity-70"
            style={{
              background: "radial-gradient(circle, rgba(255,255,255,0.85) 0%, transparent 70%)",
              filter: "blur(20px)",
            }}
          />
          <div
            className="pointer-events-none absolute top-1/3 -right-24 h-72 w-72 rounded-full opacity-60"
            style={{
              background: "radial-gradient(circle, rgba(91,155,213,0.55) 0%, transparent 70%)",
              filter: "blur(30px)",
            }}
          />
          <div
            className="pointer-events-none absolute -bottom-20 left-10 h-72 w-72 rounded-full opacity-50"
            style={{
              background: "radial-gradient(circle, rgba(255,247,237,0.7) 0%, transparent 70%)",
              filter: "blur(30px)",
            }}
          />

          {/* Notch / Dynamic Island */}
          <div
            className="pointer-events-none absolute left-1/2 top-3 z-50 -translate-x-1/2 rounded-full bg-black"
            style={{ width: 120, height: 34 }}
          />

          {/* Status bar */}
          <div className="relative z-40 flex flex-shrink-0 items-center justify-between px-8 pt-4 pb-1 text-[13px] font-semibold text-foreground">
            <span>9:41</span>
            <span className="opacity-0">•</span>
            <div className="flex items-center gap-1.5">
              <svg width="17" height="11" viewBox="0 0 17 11" fill="none">
                <path d="M1 8h2v2H1zM5 6h2v4H5zM9 4h2v6H9zM13 1h2v9h-2z" fill="currentColor" />
              </svg>
              <svg width="16" height="11" viewBox="0 0 16 11" fill="none">
                <path
                  d="M8 2.5C10 2.5 11.8 3.3 13.2 4.6l1.4-1.4C13 1.5 10.6 0.5 8 0.5S3 1.5 1.4 3.2l1.4 1.4C4.2 3.3 6 2.5 8 2.5zM8 5.5c1.2 0 2.3 0.5 3.1 1.3l1.4-1.4C11.4 4.3 9.8 3.5 8 3.5S4.6 4.3 3.5 5.4l1.4 1.4C5.7 6 6.8 5.5 8 5.5zM8 8.5c0.6 0 1.1 0.2 1.5 0.6L8 10.7 6.5 9.1C6.9 8.7 7.4 8.5 8 8.5z"
                  fill="currentColor"
                />
              </svg>
              <div className="ml-1 flex h-[11px] w-[24px] items-center rounded-[3px] border border-foreground/70 px-[2px]">
                <div className="h-[6px] w-full rounded-[1px] bg-foreground" />
              </div>
            </div>
          </div>

          {/* Scrollable screen viewport */}
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar">
            {children}
          </div>

          {/* Fixed overlay slot (e.g. BottomNav) anchored to phone bezel bottom */}
          {overlay}
        </div>
      </div>
      {label && <p className="text-sm font-medium text-foreground/70">{label}</p>}
    </div>
  );
};

export default PhoneFrame;
