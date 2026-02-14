import type { Metadata } from "next";
import { Nunito, Press_Start_2P } from "next/font/google";
import "./globals.css";

const pixelFont = Press_Start_2P({
  variable: "--font-pixel",
  weight: "400",
  subsets: ["latin"],
});

const bodyFont = Nunito({
  variable: "--font-soft",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ahana's Little Corner of affirmations",
  description:
    "A cute pink pixel corner that delivers a loving affirmation every hour.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${pixelFont.variable} ${bodyFont.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
