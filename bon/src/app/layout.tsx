import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "BON · Business Operating Network",
  description: "A shared operating workspace for your business.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
