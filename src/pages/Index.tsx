import { useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import PhoneFrame from "@/components/health/PhoneFrame";

const Index = () => {
  const location = useLocation();
  
  // useOutlet is the secret weapon here. It holds onto the old screen's 
  // data just long enough for the exit animation to finish.
  const element = useOutlet();

  return (
    <main className="min-h-screen w-full px-6 py-12 md:py-16">
      <header className="mx-auto max-w-3xl text-center mb-10">
        <p className="inline-block rounded-full glass-strong px-4 py-1.5 text-[12px] font-semibold tracking-wider uppercase text-foreground/70">
          Pulse · Health Assistant
        </p>
        <h1 className="mt-5 text-3xl md:text-5xl font-bold text-foreground tracking-tight leading-[1.05]">
          Calm, intelligent care
          <br />
          <span className="bg-gradient-to-r from-[#3A7BD5] via-[#4A90E2] to-[#5B9BD5] bg-clip-text text-transparent">
            in the palm of your hand.
          </span>
        </h1>
      </header>

      <section className="mx-auto flex justify-center">
        <PhoneFrame>
          {/* FIXED: Changed to wait so the old screen completely fades out BEFORE the new one starts loading, killing the double-render flash */}
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ 
                duration: 0.25,          /* Slightly longer to let the CSS catch up */
                ease: "circOut"          /* Starts fast, decelerates smoothly */
              }}
              className="h-full w-full page-transition-wrapper"
            >
              {element}
            </motion.div>
          </AnimatePresence>
        </PhoneFrame>
      </section>
    </main>
  );
};

export default Index;