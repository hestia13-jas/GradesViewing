import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grade Viewing System",
  description: "Secure Grade Viewing System with Automated Account Generation and Email Notification",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
