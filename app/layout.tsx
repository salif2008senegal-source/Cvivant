import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import "./globals.css";

// Titres : Fraunces (serif expressive). Texte : Instrument Sans (très lisible).
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
  display: "swap",
});

// Adresse du site (pour les liens Open Graph). Valeur de secours si la variable est absente ou invalide.
function getSiteUrl(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "CVivant, ta page web qui complète ton CV",
    template: "%s | CVivant",
  },
  description:
    "Remplis un court formulaire et obtiens en quelques minutes une belle page web personnelle à partager avec ton CV.",
  applicationName: "CVivant",
  openGraph: {
    siteName: "CVivant",
    locale: "fr_FR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#fbf7f0",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={`${fraunces.variable} ${instrumentSans.variable}`}>
      <body>
        {/* Sans JavaScript, les éléments à apparition douce restent visibles */}
        <noscript>
          <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}