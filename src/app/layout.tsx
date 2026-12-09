import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { siteConfig } from "@/data/site";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { MotionSystem } from "@/components/motion/motion-system";
import "./globals.css";

// Polices auto-hébergées (SIL OFL, licences dans src/fonts/licences).
const funnelDisplay = localFont({
  src: "../fonts/funnel-display.woff2",
  variable: "--font-funnel-display",
  weight: "300 800",
  display: "swap",
});

const funnelSans = localFont({
  src: "../fonts/funnel-sans.woff2",
  variable: "--font-funnel-sans",
  weight: "300 800",
  display: "swap",
});

/**
 * Active les animations avant le premier affichage, uniquement si elles sont
 * souhaitées. Si l'application ne démarre pas, l'état masqué est levé.
 */
const motionBootstrap = `(function(){var r=document.documentElement;
if(!("IntersectionObserver" in window)||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
r.setAttribute("data-motion","on");
setTimeout(function(){if(!window.__motionReady)r.removeAttribute("data-motion")},4000)})()`;

export const viewport: Viewport = {
  themeColor: "#141414",
};

export const metadata: Metadata = {
  // Sans URL configurée, Next.js déduit lui-même la base (variables Vercel,
  // sinon localhost) pour les images de partage.
  ...(siteConfig.url ? { metadataBase: new URL(siteConfig.url) } : {}),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s — ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "création de site internet",
    "site internet sur mesure",
    "refonte de site internet",
    "studio web Istres",
    "création site internet Bouches-du-Rhône",
  ],
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
};

const professionalServiceJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: siteConfig.name,
  description: siteConfig.description,
  ...(siteConfig.url ? { url: siteConfig.url } : {}),
  areaServed: siteConfig.serviceArea,
  address: {
    "@type": "PostalAddress",
    addressLocality: siteConfig.address.city,
    addressRegion: siteConfig.address.region,
    addressCountry: "FR",
  },
  makesOffer: [
    { "@type": "Offer", itemOffered: { "@type": "Service", name: "Création de site internet sur mesure" } },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Variables de police posées sur <html> : les tokens `--font-*` sont
    // résolus à la racine et ne verraient pas des variables définies plus bas.
    <html lang="fr" className={`${funnelDisplay.variable} ${funnelSans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionBootstrap }} />
      </head>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(professionalServiceJsonLd) }}
        />
        <a href="#main-content" className="skip-link">
          Aller au contenu
        </a>
        <MotionSystem />
        <Header />
        <main id="main-content">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
