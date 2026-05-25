======================================================================
                            MediCore
                 Your Personal Health Companion
======================================================================

A modern mobile health assistant designed to help users track vitals, 
plan medications, and receive personalized AI-driven medical insights. 
Built with a premium glassmorphism UI for a seamless cross-platform 
experience.

LIVE DEMO: https://medi-core-beta.vercel.app/

----------------------------------------------------------------------
 FEATURES
----------------------------------------------------------------------
* Vitals Tracking: Monitor your heartbeat, steps, sleep, and overall 
  health metrics in real-time.
* Medication Planner: Schedule and track your daily medical routines.
* AI Health Insights: Receive personalized medical insights based on 
  your data.
* Cross-Platform: Fully responsive web application that compiles into a 
  native Android application.
* Modern UI/UX: Features a sleek, futuristic glassmorphism aesthetic 
  with a smooth user experience.

----------------------------------------------------------------------
 TECH STACK
----------------------------------------------------------------------
* Frontend: React.js, Vite
* Mobile Bridge: Capacitor (Android)
* Build Tools: Gradle (AGP 8.2.1+)
* Hosting/Deployment: Vercel

----------------------------------------------------------------------
 PREREQUISITES
----------------------------------------------------------------------
To run this project locally, you will need:
* Node.js (v18 or higher)
* npm or yarn
* Android Studio (for mobile compilation)
* Java JDK 17 or 21 (for Android Gradle Sync)

----------------------------------------------------------------------
 QUICK START (WEB)
----------------------------------------------------------------------
1. Clone the repository and navigate to the project directory:
   cd MediCore

2. Install the necessary dependencies:
   npm install

3. Start the development server:
   npm run dev

4. Open your browser and navigate to the local URL provided by Vite 
   (usually http://localhost:5173).

----------------------------------------------------------------------
 RUNNING ON ANDROID (EMULATOR/PHYSICAL DEVICE)
----------------------------------------------------------------------
1. Build the web project:
   npm run build

2. Sync the web assets with the Capacitor Android project:
   npx cap sync android

3. Open the project in Android Studio:
   * Open Android Studio
   * Select File > Open...
   * Navigate to the MediCore/android folder and click OK.

4. Allow Gradle to sync. Ensure your Gradle JDK is set to Version 17 
   or 21 (File > Settings > Build Tools > Gradle).

5. Select your target device (e.g., Pixel 8 API 34) from the top 
   toolbar and click the Green Play Button (Shift + F10).

----------------------------------------------------------------------
 BRANDING & METADATA
----------------------------------------------------------------------
The project is configured with custom branding:
* Browser Tab Icon: Located at /public/favicon.ico
* Link Preview Image (Open Graph): Located at /public/og-image.png

To update these, simply replace the files in the `public` directory 
before deploying or building the app.

======================================================================
