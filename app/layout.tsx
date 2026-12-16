import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kima Finance — Gestão financeira simplificada",
  description: "Gestão financeira e contabilidade para empresas angolanas.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt">
      <body>{children}</body>
    </html>
  );
}
