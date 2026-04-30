import type { Metadata } from "next";
import "./styles.css";

export const metadata: Metadata = {
  title: "N.E.S.A. Boardroom",
  description: "Human oversight dashboard for Networked Entropy-controlled Symbolic Agents"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
