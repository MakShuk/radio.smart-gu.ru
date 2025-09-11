import "@/styles/globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AudioProvider } from "@/contexts/AudioContext";

export const metadata: Metadata = {
  title: "App",
  description: "",
  icons: {
    icon: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="ru">
      <body>
        <AudioProvider>{children}</AudioProvider>
      </body>
    </html>
  );
}
