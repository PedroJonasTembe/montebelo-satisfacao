import type { Metadata, Viewport } from "next";
import "@fontsource-variable/montserrat";
import "@fontsource-variable/fraunces";
import "./globals.css";

export const metadata: Metadata = {
  title: "Montebelo Indy · Avaliação",
  description: "Avalie a sua experiência no Montebelo Indy Maputo Congress Hotel",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#3e3934", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt">
      <body className="font-sans antialiased min-h-dvh">{children}</body>
    </html>
  );
}
