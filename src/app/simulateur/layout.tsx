import { Fraunces, Space_Grotesk } from "next/font/google";

// Polices de l'aperçu : chargées uniquement sur cette route (et seulement les
// graisses utiles), auto-hébergées par Next.js au build.
const serif = Fraunces({ subsets: ["latin"], variable: "--sim-font-serif", display: "swap", axes: ["opsz"] });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--sim-font-grotesk", display: "swap" });

export default function SimulatorLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${serif.variable} ${grotesk.variable}`}>{children}</div>;
}
