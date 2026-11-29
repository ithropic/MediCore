import * as React from "react";
import { Capacitor } from "@capacitor/core";
import { useUser } from "@/store/UserStore";

const MOBILE_BREAKPOINT = 768;

export function useIsMobile() {
  const [isMobile, setIsMobile] = React.useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < MOBILE_BREAKPOINT : false
  );

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const onChange = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    mql.addEventListener("change", onChange);
    setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

/**
 * True when running on a narrow mobile viewport, inside Capacitor native Android,
 * or inside the desktop PhoneFrame preview (390px container).
 * Prevents desktop media-query breakpoints (sm:/md:/lg:) from squeezing multi-column
 * desktop grids inside the 390px PhoneFrame.
 */
export function useIsCompact() {
  const isMobile = useIsMobile();
  const { settings } = useUser();
  const isNative = Capacitor.isNativePlatform();
  return isMobile || isNative || settings.desktopFrameMode;
}
