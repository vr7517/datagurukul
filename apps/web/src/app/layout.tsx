import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DataGurukul — Virtual Workplace Simulation & Career Intelligence",
  description: "Your next job starts here. Learn by working. Grow by solving.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F7F4] text-[#202124] antialiased">{children}</body>
    </html>
  );
}
