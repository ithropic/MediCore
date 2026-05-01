import PhoneFrame from "@/components/health/PhoneFrame";
import DashboardScreen from "@/components/health/DashboardScreen";
import PlannerScreen from "@/components/health/PlannerScreen";
import AddMedicationScreen from "@/components/health/AddMedicationScreen";

const Index = () => {
  return (
    <main className="min-h-screen w-full px-6 py-12 md:py-20">
      <header className="mx-auto max-w-6xl text-center mb-12 md:mb-20">
        <p className="inline-block rounded-full glass-strong px-4 py-1.5 text-[12px] font-semibold tracking-wider uppercase text-foreground/70">
          Pulse · Health Assistant
        </p>
        <h1 className="mt-5 text-4xl md:text-6xl font-bold text-foreground tracking-tight leading-[1.05]">
          Calm, intelligent care
          <br />
          <span className="bg-gradient-to-r from-[#3A7BD5] via-[#4A90E2] to-[#5B9BD5] bg-clip-text text-transparent">
            in the palm of your hand.
          </span>
        </h1>
        <p className="mt-5 max-w-xl mx-auto text-base md:text-lg text-foreground/65">
          A medication planner, vitals tracker and AI companion — wrapped in soft glass and quiet light.
        </p>
      </header>

      <section className="mx-auto max-w-7xl flex flex-wrap items-start justify-center gap-10 md:gap-14">
        <PhoneFrame label="Dashboard">
          <DashboardScreen />
        </PhoneFrame>
        <PhoneFrame label="Planner">
          <PlannerScreen />
        </PhoneFrame>
        <PhoneFrame label="Add medication">
          <AddMedicationScreen />
        </PhoneFrame>
      </section>
    </main>
  );
};

export default Index;
