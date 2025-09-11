import "antd/dist/reset.css";
import "@/styles/globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AudioProvider } from "@/contexts/AudioContext";
import AntdProvider from "./antd-provider";
import { AntdRegistry } from '@ant-design/nextjs-registry';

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
        <AntdRegistry>
          <AntdProvider>
            <AudioProvider>{children}</AudioProvider>
          </AntdProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
